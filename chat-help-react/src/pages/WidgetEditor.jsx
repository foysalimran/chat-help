import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Save, Check, Eye, PanelLeft } from "lucide-react";
import { idSegment, isRecordId } from "@/lib/restPath";

import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import FieldRenderer from "@/components/fields/FieldRenderer";
import LiveWidgetPreviewFrame from "@/components/preview/LiveWidgetPreviewFrame";
import LivePreviewToggle from "@/components/preview/LivePreviewToggle";
import StickyColumn from "@/components/StickyColumn";
import SectionSidebar from "@/components/settings/SectionSidebar";
import ErrorBoundary from "@/components/ErrorBoundary";
import { useSaveShortcut } from "@/hooks/useSaveShortcut";
import { useResponsiveCollapse } from "@/hooks/useResponsiveCollapse";
import { useLivePreviewVisible } from "@/hooks/useLivePreviewVisible";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { __ } from "@/lib/i18n";
import { isVisible } from "@/lib/dependency";
import { sectionTabIcon } from "@/lib/sectionTabIcon";

const cfg = window.chatHelpAdmin || {};
const PAGE_TITLE = () => __("Custom Chat", "chat-help");
const ACTIVE_SECTION_KEY = "chp_widget_active_section";

/* The Assignment tab is not part of the chat's own schema: it edits this
   chat's rows inside the shared `assign_widget` option, so it gets an id that
   cannot collide with a real panel's. */
const ASSIGN_ID = "__assign";
const ASSIGN_OPTION = "assign_widget";
const ASSIGN_GROUP = "assign_widget_data";

/** Find the repeater field that holds the assignment rules in a settings tree. */
function findAssignGroup(tree) {
  const walk = (fields) => {
    for (const f of fields || []) {
      if (f?.id === ASSIGN_GROUP) return f;
      const nested = walk(f?.fields) || walk(f?.tabs);
      if (nested) return nested;
    }
    return null;
  };
  return walk(tree) || walk((tree || []).flatMap((t) => t.fields || []));
}

/** Post statuses this editor can set. Trash is not among them: a chat is
 *  trashed from the list's row actions, not by relabelling it mid-edit. */
const STATUS_OPTIONS = [
  { value: "publish", label: __("Published", "chat-help") },
  { value: "draft", label: __("Draft", "chat-help") },
  { value: "pending", label: __("Pending", "chat-help") },
  { value: "private", label: __("Private", "chat-help") },
];

/**
 * Flatten the schema tree into ordered panels and a rail model — mirrors
 * SettingsPage.jsx's buildModel exactly (including unwrapping a section_tab
 * that's a tab's sole field, e.g. the shared "FLOATING CHAT" section's
 * General/Header & Footer/Button/Style tabs), so this editor gets
 * byte-for-byte the same rail + header layout as the Settings/Global Chat
 * pages instead of a page-specific implementation.
 */
function buildModel(schema) {
  const panels = [];
  const rail = [];
  (schema || []).forEach((tab) => {
    const soleField =
      tab.fields && tab.fields.length === 1 ? tab.fields[0] : null;
    if (soleField?.type === "section_tab" && Array.isArray(soleField.tabs)) {
      soleField.tabs.forEach((sub) => {
        rail.push({
          type: "item",
          id: sub.id,
          title: sub.title,
          icon: sub.icon,
          dependency: sub.dependency,
        });
        panels.push({
          id: sub.id,
          title: sub.title,
          fields: sub.fields,
          dependency: sub.dependency,
        });
      });
      return;
    }
    if (tab.subs && tab.subs.length) {
      tab.subs.forEach((sub) => {
        rail.push({ type: "item", id: sub.id, title: sub.title, icon: sub.icon });
        panels.push({ id: sub.id, title: sub.title, fields: sub.fields });
      });
    } else {
      rail.push({ type: "item", id: tab.id, title: tab.title, icon: tab.icon });
      panels.push({ id: tab.id, title: tab.title, fields: tab.fields });
    }
  });
  return { panels, rail };
}

export default function WidgetEditor() {
  const { id } = useParams();
  const isNew = !id;
  const navigate = useNavigate();
  const { toast } = useToast();
  // `id` is read from the URL hash, which an attacker can craft. Anything that
  // is not a positive integer is never sent to the REST API — bounce to the list.
  const invalidId = !isNew && !isRecordId(id);
  useEffect(() => {
    if (invalidId) navigate("/widgets", { replace: true });
  }, [invalidId, navigate]);
  // Handed over by the Add Chat dialog: what it asked for before the chat
  // existed. Nothing was written there, so this is the only place those
  // answers live until Save.
  const location = useLocation();
  const prefill = location.state?.prefill;
  // The chats list links straight to a chat's placement rules ("Assign" in the
  // Assignment column), so the editor can be asked to open on that tab.
  const openAssignment = location.state?.section === ASSIGN_ID;

  const [schema, setSchema] = useState([]);
  const [title, setTitle] = useState("");
  const [status, setStatus] = useState("publish");
  const [values, setValues] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  // Assignment: the rules that point at THIS chat, lifted out of the shared
  // `assign_widget` option so they can be edited here instead of on a separate
  // screen. `assignField` is that option's own repeater schema with its
  // "Select Chat" control removed — on this screen the chat is implied.
  const [assignField, setAssignField] = useState(null);
  const [assignRows, setAssignRows] = useState([]);

  useEffect(() => {
    if (invalidId) return undefined;
    let cancelled = false;
    setLoading(true);
    const url = isNew
      ? `${cfg.restUrl}/widgets/schema`
      : `${cfg.restUrl}/widgets/${idSegment(id)}`;
    fetch(url, { headers: { "X-WP-Nonce": cfg.nonce } })
      .then((r) => {
        if (!r.ok) throw new Error();
        return r.json();
      })
      .then((d) => {
        if (cancelled) return;
        setSchema(d.schema || []);
        if (isNew) {
          setTitle(prefill?.title || "");
          setStatus("publish");
          setValues({ ...(d.defaults || {}), ...(prefill?.values || {}) });
        } else {
          setTitle(d.post?.title || "");
          setStatus(d.post?.status === "trash" ? "draft" : d.post?.status || "publish");
          setValues(d.values || {});
        }
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        toast({
          title: __("Error", "chat-help"),
          description: __("Failed to load the chat.", "chat-help"),
          variant: "destructive",
        });
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id, isNew, invalidId, toast, prefill]);

  useEffect(() => {
    let cancelled = false;
    fetch(`${cfg.restUrl}/settings/${ASSIGN_OPTION}`, {
      headers: { "X-WP-Nonce": cfg.nonce },
    })
      .then((r) => {
        if (!r.ok) throw new Error();
        return r.json();
      })
      .then((d) => {
        if (cancelled) return;
        const group = findAssignGroup(d.schema || []);
        if (!group) return;
        setAssignField({
          ...group,
          // The row's chat picker goes: every row edited here belongs to the
          // chat being edited, and it is filled in on save.
          fields: (group.fields || []).filter((f) => f.id !== "select_widget"),
        });
        const rows = Array.isArray(d.values?.[ASSIGN_GROUP])
          ? d.values[ASSIGN_GROUP]
          : [];
        setAssignRows(
          isNew ? [] : rows.filter((r) => String(r?.select_widget) === String(id)),
        );
      })
      .catch(() => {
        /* Assignment is an extra here, not the point of the screen: if the
           option cannot be read the tab simply does not appear, and the chat
           stays editable. */
      });
    return () => {
      cancelled = true;
    };
  }, [id, isNew]);

  const { panels: allPanels, rail: allRail } = useMemo(
    () => buildModel(schema),
    [schema],
  );
  // A whole unwrapped tab may hide conditionally (e.g. every tab but General
  // hides while "Disable Chat" is selected) — mirrors SectionTabField's own
  // `tabs.filter(isVisible)`, now applied at the top level since these tabs
  // are unwrapped into real panels/rail items instead of staying nested.
  const panels = useMemo(
    () => allPanels.filter((p) => isVisible(p.dependency, values)),
    [allPanels, values],
  );
  // The sections as the same left rail the Global Chat / Settings pages use —
  // one shared component, so the two screens cannot drift apart. Assignment is
  // appended as a rail item of its own: it is not part of the chat's schema,
  // but from the reader's side it is another section of this chat.
  const assignTitle = __("Assignment", "chat-help");
  const rail = useMemo(
    () => allRail.filter((r) => isVisible(r.dependency, values)),
    [allRail, values],
  );
  const railNodes = useMemo(
    () => [
      ...rail.map((node) => ({
        ...node,
        icon: sectionTabIcon(node.title),
        iconClass: node.icon,
      })),
      ...(assignField
        ? [
            {
              type: "item",
              id: ASSIGN_ID,
              title: assignTitle,
              icon: sectionTabIcon("visibility"),
            },
          ]
        : []),
    ],
    [rail, assignField, assignTitle],
  );
  // Only meaningful with more than one section — mirrors SettingsPage.jsx.
  const showRail = railNodes.length > 1;

  const [collapsed, toggleCollapsed] = useResponsiveCollapse(
    "chp_widget_sidebar_collapsed",
  );
  const [mobileOpen, setMobileOpen] = useState(false);
  const [previewVisible, togglePreviewVisible] = useLivePreviewVisible();
  // Below this width the inline preview column has nowhere to sit beside the
  // fields, so the control opens the same preview as a full-screen overlay
  // instead — the arrangement the settings pages use.
  const isCompact = useMediaQuery("(max-width: 1200px)");
  const [previewModalOpen, setPreviewModalOpen] = useState(false);

  // The active tab — same URL-less, localStorage-persisted resolution as
  // SettingsPage.jsx's `active` state (this editor has no query-string
  // routing of its own to sync with).
  const [active, setActive] = useState(null);
  useEffect(() => {
    if (!panels.length) return;
    setActive((cur) => {
      if (openAssignment) return ASSIGN_ID;
      if (cur === ASSIGN_ID) return cur;
      if (cur && panels.some((p) => p.id === cur)) return cur;
      let stored = null;
      try {
        stored = localStorage.getItem(ACTIVE_SECTION_KEY);
      } catch {
        stored = null;
      }
      return stored && (stored === ASSIGN_ID || panels.some((p) => p.id === stored))
        ? stored
        : panels[0].id;
    });
  }, [panels, openAssignment]);
  const selectSection = (sectionId) => {
    setActive(sectionId);
    try {
      localStorage.setItem(ACTIVE_SECTION_KEY, sectionId);
    } catch {
      /* ignore storage failures (private mode, etc.) */
    }
  };
  const activePanel = panels.find((p) => p.id === active);
  const onAssignTab = active === ASSIGN_ID && !!assignField;

  const setField = (fid, val) => {
    setValues((prev) => ({ ...prev, [fid]: val }));
    setSaved(false);
  };

  /**
   * Write this chat's rules back into the shared `assign_widget` option.
   *
   * The option holds every chat's rules in one array, so it is re-read
   * immediately before writing and only the rows belonging to THIS chat are
   * replaced — a rule added on the Assign Chats screen (or for another chat)
   * while this editor was open survives. Two people saving assignments for
   * different chats in the same instant can still lose one set; the window is
   * the round trip below.
   */
  const saveAssignments = (chatId) => {
    if (!assignField || !chatId) return Promise.resolve();
    return fetch(`${cfg.restUrl}/settings/${ASSIGN_OPTION}`, {
      headers: { "X-WP-Nonce": cfg.nonce },
    })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error())))
      .then((d) => {
        const current = Array.isArray(d.values?.[ASSIGN_GROUP])
          ? d.values[ASSIGN_GROUP]
          : [];
        const others = current.filter(
          (r) => String(r?.select_widget) !== String(chatId),
        );
        const mine = assignRows.map((r) => ({
          ...r,
          select_widget: String(chatId),
        }));
        return fetch(`${cfg.restUrl}/settings/${ASSIGN_OPTION}`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-WP-Nonce": cfg.nonce,
          },
          body: JSON.stringify({
            values: { [ASSIGN_GROUP]: [...others, ...mine] },
          }),
        });
      })
      .then((r) => {
        if (!r.ok) throw new Error();
      });
  };

  const saveValues = (vals) => {
    if (invalidId) return;
    setSaving(true);
    const payload = { title, status, values: vals };
    const url = isNew ? `${cfg.restUrl}/widgets` : `${cfg.restUrl}/widgets/${idSegment(id)}`;
    fetch(url, {
      method: isNew ? "POST" : "PUT",
      headers: { "Content-Type": "application/json", "X-WP-Nonce": cfg.nonce },
      body: JSON.stringify(payload),
    })
      .then((r) => {
        if (!r.ok) throw new Error();
        return r.json();
      })
      .then((d) => {
        // A brand-new chat has no id until it comes back here, which is what
        // the rules are keyed by — so they are written after the chat, not
        // beside it.
        const chatId = isNew ? d.id : id;
        return saveAssignments(chatId)
          .catch(() =>
            toast({
              title: __("Error", "chat-help"),
              description: __(
                "The chat was saved, but its assignment rules were not.",
                "chat-help",
              ),
              variant: "destructive",
            }),
          )
          .then(() => {
            setSaved(true);
            setTimeout(() => setSaved(false), 3000);
            toast({
              title: __("Success", "chat-help"),
              description: isNew
                ? __("Chat created.", "chat-help")
                : __("Chat updated.", "chat-help"),
            });
            if (isNew && d.id) navigate(`/widgets/${d.id}`, { replace: true });
          });
      })
      .catch(() =>
        toast({
          title: __("Error", "chat-help"),
          description: __("Failed to save the chat.", "chat-help"),
          variant: "destructive",
        }),
      )
      .finally(() => setSaving(false));
  };

  const save = () => saveValues(values);

  useSaveShortcut(save, saving);

  // Content-column header, paired with the rail's own header box to its left
  // — same two-box pattern as the Settings/Global Chat pages, minus the
  // actions: the record-level Save lives in the editor's toolbar, and there is
  // no "Reset section" here on purpose. On a settings page defaults ARE the
  // baseline, so restoring them is a repair; a chat is a post, and blanking a
  // section of a saved record back to defaults (and writing it immediately, as
  // the settings version does) is an edit with nothing to undo it. The way to
  // discard a chat is to trash it from the list.

  // Content-column header, paired with the rail's own header box to its left —
  // the same two-box pattern as the Global Chat / Settings pages. The record's
  // identity and actions live here (the chat's name is a field, not a
  // heading), so the editor needs no bar of its own above the card.
  const toolbar = (
    <div className="ch-below-header flex min-h-15.25 flex-wrap items-center justify-between gap-3 border-b bg-card px-4 py-2">
      <div className="flex min-w-0 flex-1 items-center gap-2">
        {showRail && (
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            className="flex cursor-pointer items-center text-muted-foreground transition-colors hover:text-foreground md:hidden"
            aria-expanded={mobileOpen}
            aria-label={
              mobileOpen
                ? __("Close sections", "chat-help")
                : __("Open sections", "chat-help")
            }
          >
            <PanelLeft className="size-5" />
          </button>
        )}
        <Button
          variant="outline"
          size="icon"
          className="shrink-0"
          onClick={() => navigate("/widgets")}
          title={__("Back", "chat-help")}
          aria-label={__("Back", "chat-help")}
        >
          <ArrowLeft />
        </Button>
        <Input
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            setSaved(false);
          }}
          placeholder={__("Chat title", "chat-help")}
          aria-label={__("Chat title", "chat-help")}
          className="h-9 w-full min-w-0 flex-1 text-base font-semibold sm:max-w-56"
        />
      </div>

      <div className="flex shrink-0 items-center justify-end gap-2 max-sm:w-full">
        <Select
          value={status}
          onValueChange={(v) => {
            setStatus(v);
            setSaved(false);
          }}
        >
          <SelectTrigger className="w-36 shrink-0" aria-label={__("Status", "chat-help")}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {STATUS_OPTIONS.map((o) => (
              <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        {/* Never hidden: on a narrow screen it opens the preview as a popup
            rather than disappearing — the settings pages' own arrangement. */}
        {isCompact ? (
          <Button
            type="button"
            variant="outline"
            onClick={() => setPreviewModalOpen(true)}
            title={__("Live Preview", "chat-help")}
            aria-label={__("Live Preview", "chat-help")}
          >
            <Eye />
            <span className="hidden sm:inline">
              {__("Live Preview", "chat-help")}
            </span>
          </Button>
        ) : (
          <LivePreviewToggle
            visible={previewVisible}
            onToggle={togglePreviewVisible}
            variant="outline"
          />
        )}
        <Button
          type="button"
          onClick={save}
          disabled={saving}
          className="min-w-[100px] justify-center"
        >
          {saved ? <Check /> : <Save />}
          {saving
            ? __("Saving…", "chat-help")
            : saved
              ? __("Saved", "chat-help")
              : isNew
                ? __("Publish", "chat-help")
                : __("Save", "chat-help")}
        </Button>
      </div>
    </div>
  );

  if (loading) {
    return (
      <Card className="relative overflow-clip rounded-none p-0">
        <div className="grid md:min-h-[calc(100vh-var(--ch-chrome,96px))] md:grid-cols-[230px_1fr]">
          <div className="border-b bg-card p-3 md:border-b-0 md:border-r">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-center gap-2 px-3 py-2.5">
                <Skeleton className="size-4 rounded" />
                <Skeleton className="h-3 w-28" />
              </div>
            ))}
          </div>
          <div className="min-w-0">
            <div className="flex min-h-15.25 items-center justify-between gap-3 border-b bg-card px-4 py-2">
              <div className="flex items-center gap-2">
                <Skeleton className="size-9 rounded-md" />
                <Skeleton className="h-9 w-56 rounded-md" />
              </div>
              <div className="flex items-center gap-2">
                <Skeleton className="h-9 w-36 rounded-md" />
                <Skeleton className="h-9 w-32 rounded-md" />
                <Skeleton className="h-9 w-25 rounded-md" />
              </div>
            </div>
            {/* Field cards on the grey ground, beside the preview column —
                what the panel below actually renders. */}
            <div className="flex items-start gap-0 bg-muted px-0 pt-5 pb-10 dark:bg-background">
              <div className="min-w-0 flex-1 px-5">
                <div className="mx-auto flex w-full max-w-200 flex-col gap-5">
                  {Array.from({ length: 2 }).map((_, i) => (
                    <div
                      key={i}
                      className="flex flex-col gap-2 rounded-xl border border-border bg-card px-5 py-5"
                    >
                      <Skeleton className="h-4 w-44" />
                      <Skeleton className="h-3 w-64" />
                      <Skeleton className="mt-1 h-9 w-full max-w-md rounded-md" />
                    </div>
                  ))}
                </div>
              </div>
              {/* Only where the preview is actually coming: hidden by the
                  toggle, or below the width that shows an inline column at
                  all, the editor loads without one — so a placeholder for it
                  promised a panel that never arrived.

                  The preview's own frame, not one grey slab: a titled header
                  with its device controls, the stage, and the caption below.
                  A block that large reads as a broken panel rather than as
                  something loading. */}
              {previewVisible && !isCompact && (
              <div className="hidden shrink-0 pr-5 lg:block lg:w-[420px] xl:w-[460px] 2xl:w-[520px]">
                <div className="overflow-hidden rounded-xl border border-border bg-card">
                  <div className="flex items-center justify-between gap-3 border-b px-4 py-3">
                    <Skeleton className="h-3 w-28" />
                    <div className="flex items-center gap-1.5">
                      <Skeleton className="size-6 rounded-md" />
                      <Skeleton className="size-6 rounded-md" />
                      <Skeleton className="size-6 rounded-md" />
                    </div>
                  </div>
                  <div className="bg-muted/40 p-4">
                    <Skeleton className="h-64 w-full rounded-lg" />
                  </div>
                  <div className="border-t px-4 py-3">
                    <Skeleton className="h-2.5 w-full" />
                    <Skeleton className="mt-1.5 h-2.5 w-2/3" />
                  </div>
                </div>
              </div>
              )}
            </div>
          </div>
        </div>
      </Card>
    );
  }

  return (
    // The Global Chat / Settings shell, to the class: one full-bleed
    // `rounded-none` card holding the section rail and the content region,
    // flush against the WP admin chrome. `overflow-clip`, not `-hidden`:
    // hidden makes it a scroll container, which would anchor the sticky
    // rail/toolbar to the card instead of the viewport.
    <Card className="relative overflow-clip rounded-none p-0">
      <div className="ch-settings-row flex items-start bg-muted dark:bg-background">
        {showRail && (
          <SectionSidebar
            title={PAGE_TITLE()}
            rail={railNodes}
            active={active}
            onSelect={selectSection}
            collapsed={collapsed}
            onToggleCollapsed={toggleCollapsed}
            mobileOpen={mobileOpen}
            setMobileOpen={setMobileOpen}
            sticky
          />
        )}

        {/* Content column. The grey ground lives on the ROW above, not here:
            `items-start` lets this column be only as tall as its own fields. */}
        <div className="min-w-0 flex-1">
          {toolbar}

          {(activePanel || onAssignTab) && (
            <div className="relative flex flex-col items-start pt-5 lg:flex-row">
              <div className="w-full min-w-0 flex-1">
                <ErrorBoundary resetKey={active}>
                  <div className="mx-auto w-full max-w-200 px-5 pb-10">
                    {onAssignTab ? (
                      <>
                        <p className="mt-0 mb-4 text-sm text-muted-foreground">
                          {__(
                            "Choose where this chat appears. Rules saved here show up on the Assign Chats screen alongside the rules for your other chats.",
                            "chat-help",
                          )}
                        </p>
                        <FieldRenderer
                          fields={[assignField]}
                          values={{ [ASSIGN_GROUP]: assignRows }}
                          onChange={(fid, val) => {
                            if (fid !== ASSIGN_GROUP) return;
                            setAssignRows(Array.isArray(val) ? val : []);
                            setSaved(false);
                          }}
                          variant="row"
                          card
                        />
                      </>
                    ) : (
                      <FieldRenderer
                        fields={activePanel.fields || []}
                        values={values}
                        onChange={setField}
                        variant="row"
                        card
                      />
                    )}
                  </div>
                </ErrorBoundary>
              </div>

              {!isCompact && (
                <StickyColumn
                  /* 32 (admin bar) + 64 (app header) + 61 (toolbar) + the
                     row's own 20 of `pt-5` — the settings pages' own 177. */
                  topOffset={177}
                  className={cn(
                    "shrink-0 w-full overflow-hidden opacity-100 transition-[width,opacity] duration-300 ease-in-out",
                    previewVisible
                      ? "lg:w-[420px] xl:w-[460px] 2xl:w-[520px]"
                      : "lg:w-0 lg:opacity-0",
                  )}
                >
                  {/* Top padding comes from the row above, shared with the
                      fields column, so both start on the same line. */}
                  <div className="pb-5 pr-5">
                    <LiveWidgetPreviewFrame
                      mode="widget"
                      widgetId={isNew ? "new" : id}
                      values={values}
                    />
                  </div>
                </StickyColumn>
              )}

              {/* Compact: the same preview, mounted straight into its own
                  full-screen overlay instead of an inline column. */}
              {isCompact && previewModalOpen && (
                <LiveWidgetPreviewFrame
                  mode="widget"
                  widgetId={isNew ? "new" : id}
                  values={values}
                  autoExpand
                  onExpandedChange={(open) => {
                    if (!open) setPreviewModalOpen(false);
                  }}
                />
              )}
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}
