import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Loader2 } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import FieldRenderer from "@/components/fields/FieldRenderer";
import { useToast } from "@/hooks/use-toast";
import { restUrl } from "@/lib/utils";
import { __ } from "@/lib/i18n";

const cfg = window.chatHelpAdmin || {};

/* The handful of settings worth asking for before a chat exists. They are
   pulled out of the chat's OWN schema rather than re-declared here, so the
   presets, labels, help text and the number/group dependency are the same
   objects the editor renders — a new preset or a renamed label reaches this
   dialog with no change on this side. */
const ASK_FOR = ["chat_layout", "type_of_whatsapp", "opt-number", "opt-group"];

/** Depth-first lookup of fields by id across the schema's tabs/sections. */
function pickFields(schema, ids) {
  const found = new Map();
  const walk = (fields) => {
    (fields || []).forEach((f) => {
      if (f?.id && ids.includes(f.id) && !found.has(f.id)) found.set(f.id, f);
      walk(f?.fields);
      (f?.tabs || []).forEach((t) => walk(t.fields));
    });
  };
  (schema || []).forEach((tab) => {
    walk(tab.fields);
    (tab.tabs || []).forEach((t) => walk(t.fields));
  });
  return ids.map((id) => found.get(id)).filter(Boolean);
}

/**
 * "Add Chat" → ask for the few things every chat needs, create the chat, and
 * open it in the editor. Create publishes: the answers here are enough for a
 * working chat, so making the editor's Publish button a second, mandatory step
 * only invited half-made chats that were never actually live.
 */
export default function AddChatDialog({ open, onOpenChange }) {
  const navigate = useNavigate();
  const [fields, setFields] = useState(null);
  const [title, setTitle] = useState("");
  const [values, setValues] = useState({});
  const [errors, setErrors] = useState({});
  const [creating, setCreating] = useState(false);
  // The guard below runs inside a closure that still sees `creating === true`
  // when the successful create closes the dialog itself, so the flag it reads
  // has to be one that the success path can clear synchronously.
  const closingAfterCreate = useRef(false);
  const { toast } = useToast();

  // Fetched on first open, not on mount: the list screen should not pay for a
  // schema request that most visits never need.
  useEffect(() => {
    if (!open || fields) return;
    fetch(restUrl(cfg.restUrl, "/widgets/schema"), { headers: { "X-WP-Nonce": cfg.nonce } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error())))
      .then((d) => {
        const picked = pickFields(d.schema || [], ASK_FOR).map((f) =>
          // Every layout on one row: the dialog is wide enough for them, and
          // wrapping split six equal choices into a 4 + 2 that read as groups.
          f.id === "chat_layout"
            ? { ...f, preset_columns: Object.keys(f.options || {}).length }
            : f,
        );
        // Seed from each field's OWN default as well as the schema's defaults
        // map: without this the preset grid opened with nothing selected, so
        // "Form Chat" was the value in force but nothing said so.
        const seeded = {};
        picked.forEach((f) => {
          if (f.default !== undefined) seeded[f.id] = f.default;
        });
        setFields(picked);
        setValues((v) => {
          const next = { ...(d.defaults || {}), ...v };
          // Applied last, and only where nothing real is set: the defaults map
          // can carry an empty string for a field (never-saved option), which
          // as a plain spread beat the field's own default and left the preset
          // grid and the Number/Group radio with no selection.
          Object.entries(seeded).forEach(([k, val]) => {
            if (next[k] === undefined || next[k] === "") next[k] = val;
          });
          return next;
        });
      })
      .catch(() => setFields([]));
  }, [open, fields]);

  const setField = (id, val) => {
    setValues((v) => ({ ...v, [id]: val }));
    setErrors((e) => (e[id] ? { ...e, [id]: undefined } : e));
  };

  const layout = values.chat_layout || "form";
  // Multi-agent chats carry their numbers on the agents themselves, so there is
  // no single number to ask for here — the schema hides those fields for the
  // same reason.
  const isMultiAgent = layout === "multi" || layout === "multi_agent_form";
  const wantsGroup = values.type_of_whatsapp === "group";

  const validate = () => {
    const next = {};
    if (!title.trim()) next.title = __("Chat title is required.", "chat-help");
    if (!isMultiAgent) {
      if (wantsGroup && !String(values["opt-group"] || "").trim()) {
        next["opt-group"] = __("Add your WhatsApp group invite link.", "chat-help");
      }
      if (!wantsGroup && !String(values["opt-number"] || "").trim()) {
        next["opt-number"] = __("Add your WhatsApp number.", "chat-help");
      }
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const close = (next) => {
    // Ignore a dismiss (Esc, backdrop, Cancel) while the create is in flight —
    // but never the programmatic close that follows a successful one.
    if (creating && !next && !closingAfterCreate.current) return;
    onOpenChange(next);
    if (!next) {
      // Reset once the close animation has played.
      setTimeout(() => {
        setTitle("");
        setValues({});
        setErrors({});
      }, 200);
    }
  };

  const submit = () => {
    if (!validate() || creating) return;
    setCreating(true);
    // `values` already carries the schema's own defaults (fetched with the
    // field list), so the chat is created complete rather than as a shell that
    // only has the four answers given here.
    fetch(restUrl(cfg.restUrl, "/widgets"), {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-WP-Nonce": cfg.nonce },
      body: JSON.stringify({ title: title.trim(), status: "publish", values }),
    })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error())))
      .then((d) => {
        toast({
          title: __("Success", "chat-help"),
          description: __("Chat created.", "chat-help"),
        });
        closingAfterCreate.current = true;
        close(false);
        // Deferred: navigating immediately unmounts this dialog's host page and
        // the popup would vanish instead of fading out. 200ms matches
        // DialogContent's own duration.
        setTimeout(() => {
          if (d.id) navigate(`/widgets/${d.id}`);
          else navigate("/widgets");
        }, 200);
      })
      .catch(() =>
        toast({
          title: __("Error", "chat-help"),
          description: __("Failed to create the chat.", "chat-help"),
          variant: "destructive",
        }),
      )
      .finally(() => {
        setCreating(false);
        closingAfterCreate.current = false;
      });
  };

  // Enter anywhere in the dialog creates the chat, the way it does in a small
  // form. Skipped for textareas (where Enter is a newline) and for buttons and
  // links (where it activates them) — including the preset tiles, so tabbing
  // to a layout and pressing Enter picks it rather than submitting.
  const onKeyDown = (e) => {
    if (e.key !== "Enter" || e.shiftKey || e.defaultPrevented) return;
    const el = e.target;
    const tag = el?.tagName;
    if (tag === "TEXTAREA" || tag === "BUTTON" || tag === "A") return;
    if (el?.getAttribute?.("role") === "combobox" || el?.isContentEditable) return;
    e.preventDefault();
    submit();
  };

  const errorFor = (id) =>
    errors[id] ? (
      <p className="mt-1 mb-0 text-sm text-destructive">{errors[id]}</p>
    ) : null;

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent
        onKeyDown={onKeyDown}
        className="chp-add-chat max-h-[85vh] gap-0 overflow-y-auto bg-card p-0 sm:max-w-3xl"
      >
        <DialogHeader className="border-b border-border/50 px-4 py-4 lg:px-5">
          <DialogTitle>{__("Add Chat", "chat-help")}</DialogTitle>
          <DialogDescription>
            {__(
              "Set the essentials and the editor opens with them filled in. Everything else can be changed there.",
              "chat-help",
            )}
          </DialogDescription>
        </DialogHeader>

        {/* One white surface, one column: the header, every field row and the
            footer share the same left edge. A grey inset panel here indented
            the fields past the dialog's own heading and read as a page inside
            a dialog. `divide-y` alone separates the rows. */}
        <div className="divide-y divide-border/50">
            <div className="px-4 py-4 lg:px-5 lg:py-5">
              <Label htmlFor="chp-new-title" className="mb-2 block">
                {__("Chat Title", "chat-help")}
              </Label>
              <Input
                id="chp-new-title"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setErrors((er) => (er.title ? { ...er, title: undefined } : er));
                }}
                placeholder={__("e.g. Support Chat", "chat-help")}
                aria-invalid={!!errors.title}
                autoFocus
              />
              {errorFor("title")}
            </div>

            {fields === null ? (
              <>
                <div className="space-y-3 px-4 py-4 lg:px-5 lg:py-5">
                  <Skeleton className="h-4 w-52" />
                  <Skeleton className="h-3 w-64" />
                  <div className="grid grid-cols-6 gap-2.5 pt-1">
                    {Array.from({ length: 6 }).map((_, i) => (
                      <Skeleton key={i} className="h-28 rounded-xl" />
                    ))}
                  </div>
                </div>
                <div className="space-y-3 border-t border-border/50 px-4 py-4 lg:px-5 lg:py-5">
                  <Skeleton className="h-4 w-36" />
                  <Skeleton className="h-3 w-80" />
                  <Skeleton className="h-4 w-40" />
                </div>
                <div className="space-y-3 border-t border-border/50 px-4 py-4 lg:px-5 lg:py-5">
                  <Skeleton className="h-4 w-44" />
                  <Skeleton className="h-3 w-72" />
                  <Skeleton className="h-9 w-full rounded-md" />
                </div>
              </>
            ) : (
              <FieldRenderer
                fields={fields}
                values={values}
                onChange={setField}
                variant="row"
                errors={errors}
              />
            )}
        </div>

        <DialogFooter className="border-t border-border/50 px-4 py-4 lg:px-5">
          <Button variant="outline" disabled={creating} onClick={() => close(false)}>
            {__("Cancel", "chat-help")}
          </Button>
          <Button onClick={submit} disabled={fields === null || creating}>
            {fields === null || creating ? (
              <Loader2 className="animate-spin" />
            ) : (
              <Plus />
            )}
            {creating
              ? __("Creating…", "chat-help")
              : __("Create Chat", "chat-help")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
