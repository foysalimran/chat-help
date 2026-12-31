import { useState, useRef, useEffect, useContext, forwardRef } from "react";
import {
  ExternalLink,
  Info,
  RotateCcw,
  ImagePlus,
  X,
  Check,
  Plus,
  GripVertical,
  Copy,
  Trash2,
  ChevronDown,
  Link as LinkIcon,
  Pencil,
  ArrowUp,
  ArrowRight,
  ArrowDown,
  ArrowLeft,
  Move,
  Monitor,
  Laptop,
  Tablet,
  TabletSmartphone,
  Smartphone,
  Eye,
  EyeOff,
  KeyRound,
  Download,
  UploadCloud,
  FileJson,
  Loader2,
  CheckCircle2,
  AlertCircle,
  CalendarIcon,
} from "lucide-react";
import { format, parse, isValid } from "date-fns";
import { usePhoneInput, defaultCountries, parseCountry } from "react-international-phone";

import { Input } from "@/components/ui/input";
import {
  ColorPicker,
  ColorPickerSelection,
  ColorPickerHue,
  ColorPickerAlpha,
  ColorPickerSwatches,
  ColorPickerEyeDropper,
  ColorPickerOutput,
  ColorPickerFormat,
} from "@/components/ui/color-picker";
import { isValidColor } from "@/lib/color";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import SectionSidebar from "@/components/settings/SectionSidebar";
import AvailabilityField from "@/components/fields/AvailabilityField";
import IconField from "@/components/fields/IconField";
import { isValidIcofontIcon } from "@/data/icofontIcons";
import { sectionTabIcon } from "@/lib/sectionTabIcon";
import ErrorBoundary from "@/components/ErrorBoundary";
import { Calendar } from "@/components/ui/calendar";
import CodeEditor from "@/components/CodeEditor";
import RichTextEditor from "@/components/RichTextEditor";
import { isVisible, isTruthy } from "@/lib/dependency";
import {
  GOOGLE_FONTS,
  SAFE_WEB_FONTS,
  GOOGLE_FONTS_VARIANTS,
} from "@/lib/googleFonts";
import { Switch } from "@/components/ui/switch";
import { cn, restUrl as buildRestUrl } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { __, sprintf } from "@/lib/i18n";
import ImportExportField from "@/components/settings/ImportExportField";
import { SectionTabCollapseContext } from "@/lib/sectionTabCollapseContext";
import { ProBadge, LockedControl } from "@/components/pro/ProLock";
import { isProOption, noopChange } from "@/lib/proLock";

const dfs = window.chatHelpAdmin || {};

/* ── Chat Help specific field types ──────────────────────────────────────────
 * These extend the shared FieldRenderer with the field types this plugin's
 * Codestar config uses that the reference renderer didn't cover:
 * icon (icofont picker), date/time/datetime, accordion, tabbed (→ section_tab),
 * and backup (settings export/import). Function declarations hoist, so they can
 * be referenced from Control/Field defined further down.
 * ───────────────────────────────────────────────────────────────────────── */


/** Date / time / datetime field. Uses native inputs so the stored string format
 *  stays stable and locale-safe. */
const DATE_FMT = "yyyy-MM-dd";

/** Parse the stored value ("yyyy-MM-dd" or "yyyy-MM-dd HH:mm") into a Date. */
function parseStoredDate(value) {
  if (!value || typeof value !== "string") return undefined;
  const datePart = value.trim().split(/[ T]/)[0];
  const d = parse(datePart, DATE_FMT, new Date());
  return isValid(d) ? d : undefined;
}

/** Extract the "HH:mm" portion of a stored datetime value (default 00:00). */
function storedTime(value) {
  const m = typeof value === "string" ? value.match(/(\d{2}:\d{2})/) : null;
  return m ? m[1] : "";
}

/**
 * Date / datetime field — the official shadcn Date Picker (Popover + Calendar),
 * matching the rest of the admin. `datetime` adds a companion time input.
 * Plain `time` keeps a native time input (no calendar needed). Values persist
 * as "yyyy-MM-dd" (date) / "yyyy-MM-dd HH:mm" (datetime), which the existing
 * saved strings already use.
 */
function DateTimeField({ field, value, onChange }) {
  const [open, setOpen] = useState(false);

  if (field.type === "time") {
    return (
      <Input
        type="time"
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
        className="max-w-xs"
      />
    );
  }

  const withTime = field.type === "datetime";
  const selected = parseStoredDate(value);
  const time = storedTime(value) || "00:00";

  const commit = (date, t) => {
    if (!date) {
      onChange("");
      return;
    }
    const base = format(date, DATE_FMT);
    onChange(withTime ? `${base} ${t || "00:00"}` : base);
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            className={cn(
              "w-[220px] justify-start gap-2 font-normal",
              !selected && "text-muted-foreground",
            )}
          >
            <CalendarIcon className="size-4" />
            {selected
              ? format(selected, "PPP")
              : field.placeholder || __("Pick a date", "chat-help")}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            mode="single"
            selected={selected}
            onSelect={(d) => {
              commit(d, time);
              if (!withTime) setOpen(false);
            }}
            autoFocus
          />
        </PopoverContent>
      </Popover>
      {withTime && (
        <Input
          type="time"
          value={time}
          onChange={(e) => commit(selected || new Date(), e.target.value)}
          className="w-32"
        />
      )}
    </div>
  );
}

/**
 * Content-visibility rule body (matches better-chat-support-pro): an
 * Include/Exclude toggle, an "Apply to all X" checkbox, and — unless "all" is
 * checked — a multi-select of specific items. Driven entirely by the schema's
 * three inner fields ({id}_target, {id}_all, {id}) so option keys and saved
 * data are unchanged; the specific list reuses the shared MultiSelectField.
 */
function VisibilityRuleBody({ group, values, onChange }) {
  const fields = group.fields || [];
  const target = fields.find((f) => /_target$/.test(f.id || ""));
  const allField = fields.find((f) => /_all$/.test(f.id || ""));
  const list = fields.find((f) => f !== target && f !== allField);
  const label = group.title || "";

  const targetVal = target ? (values[target.id] ?? "include") : "include";
  const isAll = allField ? isTruthy(values[allField.id]) : false;

  // Friendly, self-describing button labels (fall back to the schema label).
  const targetLabel = (val, fallback) =>
    val === "include"
      ? __("Include (show on selected)", "chat-help")
      : val === "exclude"
        ? __("Exclude (hide on selected)", "chat-help")
        : fallback;

  return (
    <div className="space-y-4 border-t border-border bg-muted/30 px-5 pt-4 pb-5">
      {target && (
        <div className="flex flex-wrap gap-2">
          {optionEntries(target.options).map(([val, lbl]) => {
            const active = String(targetVal) === String(val);
            return (
              <button
                key={val}
                type="button"
                onClick={() => onChange(target.id, val)}
                className={cn(
                  "rounded border px-3 py-1.5 text-sm font-medium transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
                  active
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card text-muted-foreground hover:border-primary hover:text-primary",
                )}
              >
                {targetLabel(String(val), String(lbl))}
              </button>
            );
          })}
        </div>
      )}

      {allField && (
        <label className="flex cursor-pointer select-none items-center gap-2.5 text-sm">
          <Checkbox
            checked={isAll}
            onCheckedChange={(c) => onChange(allField.id, c ? "1" : "0")}
          />
          <span className="text-muted-foreground">
            {__("Apply to all", "chat-help")}{" "}
            <span className="font-medium text-foreground">{label}</span>
          </span>
        </label>
      )}

      {list && !isAll && (
        <MultiSelectField
          field={{
            ...list,
            title: "",
            placeholder:
              list.placeholder || `${__("Choose", "chat-help")} ${label}…`,
          }}
          value={values[list.id]}
          onChange={(v) => onChange(list.id, v)}
        />
      )}
    </div>
  );
}

/** Accordion container (Codestar `accordion`): a list of collapsible groups.
 *  Content-visibility rules (a `{id}_target` field present) render the dedicated
 *  BCS-style body; any other accordion falls back to a nested field list. Groups
 *  start collapsed and use a coloured left-bar / blue-when-open header. */
function AccordionField({ field, values, onChange }) {
  const groups = field.accordions || field.fields || [];
  const [open, setOpen] = useState(() => new Set());
  const toggle = (i) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });

  return (
    <div className="flex flex-col gap-2.5 px-4 py-3 lg:px-5">
      {groups.map((group, i) => {
        const isOpen = open.has(i);
        const isRule = (group.fields || []).some((f) => /_target$/.test(f.id || ""));
        return (
          <div
            key={group.id || i}
            className="overflow-hidden rounded border border-border"
          >
            <button
              type="button"
              onClick={() => toggle(i)}
              className={cn(
                "flex w-full items-center justify-between gap-2 px-5 py-3.5 text-left transition-colors",
                isOpen ? "bg-accent" : "bg-muted/60 hover:bg-muted",
              )}
            >
              <span className="flex items-center gap-3">
                <span
                  className={cn(
                    "h-4 w-1 shrink-0 rounded-full transition-colors",
                    isOpen ? "bg-primary" : "bg-border",
                  )}
                />
                <span
                  className={cn(
                    "text-sm font-medium transition-colors",
                    isOpen ? "text-primary" : "text-foreground",
                  )}
                >
                  {group.icon && isValidIcofontIcon(group.icon) && (
                    <i className={cn(group.icon, "mr-2")} />
                  )}
                  {group.title || `${__("Item", "chat-help")} ${i + 1}`}
                </span>
              </span>
              <ChevronDown
                className={cn(
                  "size-4 shrink-0 transition-transform duration-200",
                  isOpen
                    ? "rotate-180 text-primary"
                    : "text-muted-foreground",
                )}
              />
            </button>
            {isOpen &&
              (isRule ? (
                <VisibilityRuleBody
                  group={group}
                  values={values}
                  onChange={onChange}
                />
              ) : (
                <div className="border-t border-border">
                  <FieldRenderer
                    fields={group.fields || []}
                    values={values}
                    onChange={onChange}
                    variant="row"
                  />
                </div>
              ))}
          </div>
        );
      })}
    </div>
  );
}

/** A tinted section band ("EXPORT" / "IMPORT") that heads a backup row, styled
 *  like the schema's `subheading` bands so it blends with the rest of the admin. */
function BackupBand({ children }) {
  return (
    <div className="border-b border-border/60 bg-muted/40 px-4 py-2.5 lg:px-5">
      <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {children}
      </span>
    </div>
  );
}

/** Left-column label for a backup row, mirroring FieldLabel — title with its
 *  help text below — so these rows line up with every other settings row. */
function BackupRowLabel({ title, help }) {
  return (
    <div className="grid gap-1">
      <span className="text-sm font-medium leading-none text-foreground">
        {title}
      </span>
      {help && (
        <span className="text-xs leading-relaxed text-muted-foreground">
          {help}
        </span>
      )}
    </div>
  );
}

/** Two-column backup row: label on the left, control on the right — same grid the
 *  standard row fields use, so spacing/alignment stay consistent. */
function BackupRow({ title, help, children }) {
  return (
    <div className="grid gap-2 px-4 py-4 min-[1400px]:grid-cols-[200px_1fr] min-[1400px]:gap-6 lg:px-5 lg:py-5">
      <div className="min-[1400px]:pt-1.5">
        <BackupRowLabel title={title} help={help} />
      </div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

/**
 * shadcn-style drag-and-drop upload area for the settings import.
 * Supports drag & drop and click-to-browse, validates the file is JSON before
 * handing it off, and reflects the parent's import status (idle/loading/success/
 * error) with an icon, title, helper text and — once chosen — the file name.
 */
function Dropzone({ onFile, status, fileName, error, accept = ".json,application/json" }) {
  const inputRef = useRef(null);
  const [dragOver, setDragOver] = useState(false);
  const busy = status === "loading";

  const pick = (file) => {
    if (file) onFile(file);
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    if (busy) return;
    pick(e.dataTransfer.files?.[0]);
  };

  const onSelect = (e) => {
    pick(e.target.files?.[0]);
    // Reset so re-selecting the same file fires onChange again.
    e.target.value = "";
  };

  return (
    <div className="max-w-xl">
      <div
        role="button"
        tabIndex={0}
        aria-disabled={busy}
        onClick={() => !busy && inputRef.current?.click()}
        onKeyDown={(e) => {
          if ((e.key === "Enter" || e.key === " ") && !busy) {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          if (!busy) setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
        className={cn(
          "flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed px-6 py-8 text-center outline-none transition-colors",
          "focus-visible:border-primary focus-visible:ring-[3px] focus-visible:ring-ring/40",
          busy ? "cursor-wait" : "cursor-pointer",
          error
            ? "border-destructive/50 bg-destructive/5"
            : dragOver
              ? "border-primary bg-primary/5"
              : "border-border bg-muted/30 hover:border-primary/60 hover:bg-muted/50",
        )}
      >
        <span
          className={cn(
            "inline-flex size-11 items-center justify-center rounded-full",
            error
              ? "bg-destructive/10 text-destructive"
              : "bg-primary/10 text-primary",
          )}
        >
          {busy ? (
            <Loader2 className="size-5 animate-spin" />
          ) : error ? (
            <AlertCircle className="size-5" />
          ) : (
            <UploadCloud className="size-5" />
          )}
        </span>
        <div className="space-y-0.5">
          <p className="m-0 text-sm font-medium text-foreground">
            {busy
              ? __("Importing…", "chat-help")
              : __("Drag & drop your backup file", "chat-help")}
          </p>
          <p className="m-0 text-xs text-muted-foreground">
            {busy ? (
              __("Reading file, please wait", "chat-help")
            ) : (
              <>
                {__("or ", "chat-help")}
                <span className="font-medium text-primary">
                  {__("click to browse", "chat-help")}
                </span>{" "}
                — {__("JSON files only", "chat-help")}
              </>
            )}
          </p>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          onChange={onSelect}
          className="hidden"
        />
      </div>

      {fileName && !error && (
        <div className="mt-3 flex items-center gap-2 rounded-md border border-border bg-card px-3 py-2 text-sm">
          {status === "success" ? (
            <CheckCircle2 className="size-4 shrink-0 text-emerald-500" />
          ) : (
            <FileJson className="size-4 shrink-0 text-muted-foreground" />
          )}
          <span className="min-w-0 flex-1 truncate text-foreground" title={fileName}>
            {fileName}
          </span>
        </div>
      )}
      {error && (
        <p className="mt-2 flex items-center gap-1.5 text-xs text-destructive">
          <AlertCircle className="size-3.5 shrink-0" />
          {error}
        </p>
      )}
    </div>
  );
}

/** Settings backup: export the current option values to a JSON file, or import
 *  them from one (values are staged into the form; the user then clicks Save). */
function BackupField({ values, onChange }) {
  const { toast } = useToast();
  const [exporting, setExporting] = useState(false);
  // Import UI state: idle | loading | success | error, plus the chosen file name.
  const [importStatus, setImportStatus] = useState("idle");
  const [importName, setImportName] = useState("");
  const [importError, setImportError] = useState("");

  const exportJson = () => {
    setExporting(true);
    try {
      const blob = new Blob([JSON.stringify(values ?? {}, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "chat-help-settings.json";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast({
        title: __("Backup downloaded", "chat-help"),
        description: __(
          "Your settings have been exported to a JSON file.",
          "chat-help",
        ),
      });
    } finally {
      setExporting(false);
    }
  };

  const importJson = (file) => {
    const isJson =
      file.type === "application/json" || /\.json$/i.test(file.name || "");
    if (!isJson) {
      const msg = __(
        "Unsupported file type. Please choose a .json backup file.",
        "chat-help",
      );
      setImportStatus("error");
      setImportName(file.name || "");
      setImportError(msg);
      toast({
        title: __("Import failed", "chat-help"),
        description: msg,
        variant: "destructive",
      });
      return;
    }

    setImportStatus("loading");
    setImportName(file.name || "");
    setImportError("");

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result));
        if (!data || typeof data !== "object" || Array.isArray(data)) {
          throw new Error("bad shape");
        }
        Object.entries(data).forEach(([k, v]) => onChange(k, v));
        setImportStatus("success");
        toast({
          title: __("Imported", "chat-help"),
          description: __(
            "Settings loaded from file. Review and click Save to apply.",
            "chat-help",
          ),
        });
      } catch {
        const msg = __(
          "The selected file is not a valid settings backup.",
          "chat-help",
        );
        setImportStatus("error");
        setImportError(msg);
        toast({
          title: __("Import failed", "chat-help"),
          description: msg,
          variant: "destructive",
        });
      }
    };
    reader.onerror = () => {
      const msg = __("Could not read the selected file.", "chat-help");
      setImportStatus("error");
      setImportError(msg);
      toast({
        title: __("Import failed", "chat-help"),
        description: msg,
        variant: "destructive",
      });
    };
    reader.readAsText(file);
  };

  return (
    <div className="flex flex-col divide-y divide-border/60 test">
      <BackupBand>{__("Export", "chat-help")}</BackupBand>
      <BackupRow
        title={__("Export Settings", "chat-help")}
        help={__(
          "Download all current plugin settings as a JSON file for backup or migration.",
          "chat-help",
        )}
      >
        <Button type="button" onClick={exportJson} disabled={exporting} className="gap-2">
          {exporting ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Download className="size-4" />
          )}
          {__("Download Backup", "chat-help")}
        </Button>
      </BackupRow>

      <BackupBand>{__("Import", "chat-help")}</BackupBand>
      <BackupRow
        title={__("Import Settings", "chat-help")}
        help={__(
          "Upload a previously exported JSON file to restore your settings.",
          "chat-help",
        )}
      >
        <Dropzone
          onFile={importJson}
          status={importStatus}
          fileName={importName}
          error={importStatus === "error" ? importError : ""}
        />
        {importStatus === "success" && (
          <div className="mt-3 flex max-w-xl items-start gap-2 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
            <Info className="mt-0.5 size-4 shrink-0" />
            <span>
              {__("After importing, click", "chat-help")}{" "}
              <strong>{__("Save", "chat-help")}</strong>{" "}
              {__("to apply.", "chat-help")}
            </span>
          </div>
        )}
      </BackupRow>
    </div>
  );
}

/** Render trusted plugin HTML (titles/help/desc come from PHP config). */
function Html({ html, className }) {
  if (!html) return null;
  return (
    <div className={className} dangerouslySetInnerHTML={{ __html: html }} />
  );
}

function optionEntries(options) {
  if (!options) return [];
  if (Array.isArray(options)) return options.map((o) => [o, o]);
  return Object.entries(options);
}

/**
 * Render an option's label, which may be a plain string OR a Codestar option
 * object: { option_name?: html, text?: string, image?: url }. `option_name`
 * (used by icon/image button-sets) can contain trusted plugin HTML — e.g. an
 * `<i class="icofont-…">` glyph — so it's rendered as markup. Rendering such an
 * object directly as a React child is what previously crashed whole sections.
 */
function OptionLabel({ label, fallback = null }) {
  if (label === null || label === undefined) return fallback;
  if (typeof label !== "object") return String(label);
  if (label.option_name !== undefined) {
    return (
      <span
        className="inline-flex items-center gap-1 [&_i]:text-base [&_i]:leading-none"
        dangerouslySetInnerHTML={{ __html: String(label.option_name) }}
      />
    );
  }
  if (label.text !== undefined) return String(label.text);
  if (label.image) {
    return <img src={label.image} alt="" className="h-6 w-auto object-contain" />;
  }
  return fallback;
}

/** Whether a button-set option is an icon/image (renders as a compact square)
 *  rather than text — i.e. its option_name is an `<i>` glyph, or it has an
 *  image. Used to size icon buttons like the reference (w-10 × h-9). */
function isIconOption(label) {
  if (!label || typeof label !== "object") return false;
  if (label.image) return true;
  return (
    typeof label.option_name === "string" && /<i[\s/>]/i.test(label.option_name)
  );
}

/** Open the WordPress media modal and resolve to the chosen attachment. */
function pickMedia(onPick) {
  const wp = window.wp;
  if (!wp || !wp.media) {
    alert(
      __(
        "WordPress media library is unavailable on this screen.",
        "chat-help",
      ),
    );
    return;
  }
  const frame = wp.media({
    title: __("Select image", "chat-help"),
    multiple: false,
  });
  frame.on("select", () => {
    const a = frame.state().get("selection").first().toJSON();
    onPick({ id: a.id, url: a.url, alt: a.alt, title: a.title });
  });
  frame.open();
}

// ─── Composite field components ────────────────────────────────────────────────

/**
 * Container field that groups several sub-sections behind a left-hand vertical
 * nav (e.g. Page Options → Content / Style / Typography). Purely a layout
 * wrapper: each tab's fields keep their own top-level ids and write straight
 * back to the shared `values` map via the same `onChange(id, val)` contract, so
 * dependencies and saving behave exactly as if the fields were rendered flat.
 */
function SectionTabField({ field, values, onChange }) {
  const allTabs = Array.isArray(field.tabs) ? field.tabs : [];
  // A tab may carry its own `dependency` so it can hide as a whole unit (e.g.
  // every tab except General hides while "Disable Chat" is selected, keeping
  // the layout-experience picker in General always reachable).
  const tabs = allTabs.filter((tab) => isVisible(tab.dependency, values));
  const tabKey = (tab, i) => tab.id ?? String(i);

  // Persist the collapsed state per section_tab (keyed by field id) so it
  // survives reloads — mirroring the domain-for-sale-pro settings sidebar.
  // Only used as a fallback when no host page provides
  // SectionTabCollapseContext (see below).
  const collapseKey = `chp_sectiontab_collapsed_${field.id || "section_tab"}`;
  const [localCollapsed, setLocalCollapsed] = useState(() => {
    try {
      return localStorage.getItem(collapseKey) === "1";
    } catch {
      return false;
    }
  });
  const toggleLocalCollapsed = () =>
    setLocalCollapsed((p) => {
      try {
        localStorage.setItem(collapseKey, p ? "0" : "1");
      } catch {
        /* ignore */
      }
      return !p;
    });

  // The host page's own header renders this toggle instead (to the left of
  // the page title) when it provides the context — then this component's own
  // toggle bar is hidden so it isn't shown twice.
  const collapseCtx = useContext(SectionTabCollapseContext);
  const collapsed = collapseCtx ? collapseCtx.collapsed : localCollapsed;
  const toggleCollapsed = collapseCtx ? collapseCtx.toggle : toggleLocalCollapsed;

  // Mirrors collapsed/toggleCollapsed above: the host page's own header owns
  // the mobile-open state (so its hamburger button can drive this rail's
  // drawer) when it provides one via context; otherwise this field manages
  // it locally.
  const [localMobileOpen, setLocalMobileOpen] = useState(false);
  const mobileOpen = collapseCtx ? collapseCtx.mobileOpen : localMobileOpen;
  const setMobileOpen = collapseCtx
    ? collapseCtx.setMobileOpen
    : setLocalMobileOpen;

  // Persist the active inner tab (General/Header & Footer/Button/Style/…) so
  // it survives a page reload — mirrors `collapseKey` above. Falls back to
  // the first tab when nothing's stored yet, or when the stored id no longer
  // matches a currently-visible tab (e.g. it was hidden by a dependency).
  const activeStorageKey = `chp_sectiontab_active_${field.id || "section_tab"}`;
  const [active, setActiveState] = useState(() => {
    try {
      const stored = localStorage.getItem(activeStorageKey);
      if (stored && tabs.some((t, i) => tabKey(t, i) === stored)) return stored;
    } catch {
      /* ignore storage failures (private mode, etc.) */
    }
    return tabs[0] ? tabKey(tabs[0], 0) : "";
  });
  const setActive = (id) => {
    setActiveState(id);
    try {
      localStorage.setItem(activeStorageKey, id);
    } catch {
      /* ignore */
    }
  };

  const currentIndex = tabs.findIndex((tab, i) => tabKey(tab, i) === active);
  // Falls back to the first still-visible tab when the previously active one
  // just got hidden by its dependency (e.g. switching to "Disable Chat").
  const current = tabs.length
    ? currentIndex === -1
      ? tabs[0]
      : tabs[currentIndex]
    : null;
  const resolvedActive = current
    ? tabKey(current, currentIndex === -1 ? 0 : currentIndex)
    : "";

  // Report the active tab's raw fields up to the host page (if it wants
  // them) so a page-level "Reset Section" button can reset only the fields
  // actually visible in the currently selected tab — this field's own
  // top-level schema entry has no `id` (just `type: "section_tab"` +
  // `tabs`), so a naive reset of "this field's siblings" would silently do
  // nothing, which is what happened before this was added.
  useEffect(() => {
    collapseCtx?.onActiveFieldsChange?.(current?.fields || []);
  }, [collapseCtx, current]);

  // Report the active tab's own title up to the host page so it can build a
  // "Page Title / Active Tab" header (e.g. "Global Chat / General") on
  // single-panel section-tab pages — mirrors onActiveFieldsChange above.
  useEffect(() => {
    collapseCtx?.onActiveTitleChange?.(current?.title || "");
  }, [collapseCtx, current]);

  if (!tabs.length) return null;

  // Rail model for the shared SectionSidebar. Each tab is a flat item that
  // prefers its schema icofont icon, falling back to a lucide icon by title.
  const rail = tabs.map((tab, i) => ({
    type: "item",
    id: tabKey(tab, i),
    title: tab.title,
    icon: sectionTabIcon(tab.title),
    iconClass:
      typeof tab.icon === "string" && tab.icon.trim() ? tab.icon : undefined,
    pro: tab.pro,
  }));

  return (
    <div className="relative overflow-hidden bg-card">
      <div className="flex">
        <SectionSidebar
          // Mirrors the top-level SectionSidebar's own header exactly (same
          // component, same "always visible" rail title) — the host page
          // supplies its title via context so this rail reads e.g. "Global
          // Chat" / "Single Chat Layout", matching the Settings page's
          // "Settings" rail header one-for-one.
          title={collapseCtx?.pageTitle || field.title}
          rail={rail}
          active={resolvedActive}
          onSelect={setActive}
          collapsed={collapsed}
          onToggleCollapsed={toggleCollapsed}
          mobileOpen={mobileOpen}
          setMobileOpen={setMobileOpen}
        />

        {/* Right content area for the active sub-tab */}
        <div className="min-w-0 flex-1">
          <ErrorBoundary resetKey={resolvedActive}>
            <FieldRenderer
              fields={current.fields || []}
              values={values}
              onChange={onChange}
              variant="row"
            />
          </ErrorBoundary>
        </div>
      </div>
    </div>
  );
}

/**
 * Masked secret/API-key input (type: "api_key"). Renders a leading key glyph
 * and a trailing show/hide toggle so the value stays hidden by default but can
 * be revealed for verification — the shadcn-style API key pattern.
 */
function ApiKeyField({ field, value, onChange }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative max-w-xl">
      <KeyRound className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        type={show ? "text" : "password"}
        value={value ?? ""}
        placeholder={field.placeholder || ""}
        onChange={(e) => onChange(e.target.value)}
        className="pl-9 pr-10 font-mono"
        autoComplete="off"
        spellCheck={false}
        data-1p-ignore
      />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        tabIndex={-1}
        aria-label={show ? __("Hide API key", "chat-help") : __("Show API key", "chat-help")}
        className="absolute right-0 top-0 flex h-full w-10 items-center justify-center text-muted-foreground transition-colors hover:text-foreground cursor-pointer"
      >
        {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  );
}

function MediaField({ value, onChange }) {
  const url = value && typeof value === "object" ? value.url : value;
  return (
    <div className="flex items-center gap-3">
      {url ? (
        <div className="relative">
          <img
            src={url}
            alt=""
            className="h-16 w-24 rounded border object-contain"
          />
          <button
            type="button"
            onClick={() => onChange(null)}
            className="absolute -right-2 -top-2 flex size-5 items-center justify-center rounded-full bg-destructive text-destructive-foreground"
          >
            <X className="size-3" />
          </button>
        </div>
      ) : (
        <div className="flex h-16 w-16 items-center justify-center rounded-md border border-dashed text-muted-foreground">
          <ImagePlus className="size-5" />
        </div>
      )}
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() =>
          pickMedia((m) =>
            onChange(
              typeof value === "object" && value ? { ...value, ...m } : m,
            ),
          )
        }
      >
        {url
          ? __("Change image", "chat-help")
          : __("Select image", "chat-help")}
      </Button>
    </div>
  );
}

/**
 * Parse a colour string into a base 6-digit hex + alpha (0..1). Accepts
 * #RGB, #RGBA, #RRGGBB, #RRGGBBAA, rgb() and rgba(). Falls back to opaque black.
 */
function parseColor(v) {
  if (typeof v !== "string" || !v.trim()) return { hex: "#000000", alpha: 1 };
  const s = v.trim();
  let m = s.match(/^#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i);
  if (m) {
    let h = m[1];
    if (h.length === 3 || h.length === 4) {
      h = h.split("").map((c) => c + c).join(""); // #RGB(A) → #RRGGBB(AA)
    }
    const hex = "#" + h.slice(0, 6).toLowerCase();
    const alpha = h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1;
    return { hex, alpha };
  }
  m = s.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+)\s*)?\)$/i);
  if (m) {
    const hex =
      "#" +
      [m[1], m[2], m[3]]
        .map((n) => Math.min(255, Number(n)).toString(16).padStart(2, "0"))
        .join("");
    return { hex, alpha: m[4] !== undefined ? Math.max(0, Math.min(1, Number(m[4]))) : 1 };
  }
  return { hex: "#000000", alpha: 1 };
}


/**
 * The one color field every "color"/"color_group" field (and every inline
 * normal/hover pair — border, icon, button colors, …) renders through, so
 * every color control in the admin looks and behaves identically. The swatch
 * opens the shared `ColorPicker` (gradient area + hue/alpha sliders +
 * eyedropper + hex/percent fields), and a Clear action resets the field.
 */
function ColorField({ value, onChange, defaultValue = "", fullWidth = false }) {
  const v = typeof value === "string" ? value : "";
  const { hex } = parseColor(v);
  // No colour stored and none declared: the field inherits whatever the
  // frontend falls back to (often a brand colour), so the swatch must not
  // assert a colour. `parseColor("")` yields #000000, which read as "black is
  // selected" on every untouched field.
  const unset = v === "";
  // Shown only once the value actually differs from the field's own default —
  // resetting an already-default colour would be a no-op affordance.
  const canReset = v !== (defaultValue || "");

  // The text field accepts HEX / RGB(A) / HSL(A). It commits on blur/Enter so
  // an invalid, half-typed value never reaches storage; a valid value is
  // stored verbatim (CSS accepts all three formats, so the frontend applies it
  // unchanged). The picker still commits live as the user drags.
  const [draft, setDraft] = useState(v);
  const [invalid, setInvalid] = useState(false);

  useEffect(() => {
    setDraft(v);
    setInvalid(false);
  }, [v]);

  const commit = (raw) => {
    const trimmed = raw.trim();
    if (trimmed === "") {
      setInvalid(false);
      onChange("");
      return;
    }
    if (!isValidColor(trimmed)) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    onChange(trimmed);
  };

  return (
    <div className="flex flex-col gap-1">
      {/* One bordered pill holding the swatch, the hex text and the reset
          button, rather than a separate swatch button beside a separate
          bordered input — the border/focus ring live on this shared container,
          so the text is a plain borderless `<input>` (fighting the shared
          `Input` component's own baked-in border/padding/focus classes here
          would be more fragile than just not using it). */}
      <div
        className={cn(
          // A fixed width by default: standalone, this sits inside a flex
          // column whose own width is ambiguous (sized to its content, which
          // includes this very element), so a percentage width doesn't reliably
          // resolve against it. `fullWidth` is for callers that DO establish a
          // width — the colour-group grid — where filling the track is what
          // lets four swatches share one row.
          "flex h-9 items-center gap-2 rounded-md border border-input bg-transparent px-2 transition-[color,box-shadow] focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50",
          fullWidth ? "w-full min-w-0" : "w-44",
          invalid && "border-destructive focus-within:ring-destructive/20",
        )}
      >
        <Popover>
          <PopoverTrigger asChild>
            <button
              type="button"
              aria-label={__("Pick a color", "chat-help")}
              // The inset ring is a colour-agnostic hairline: `ring-foreground`
              // is near-black in light mode and near-white in dark, at low
              // alpha, so a swatch whose fill matches the surface still reads as
              // a distinct control.
              className="size-6 shrink-0 cursor-pointer rounded ring-1 ring-inset ring-foreground/20 transition-colors hover:ring-ring"
              style={
                unset
                  ? {
                      // Checkerboard: reads as "nothing set" rather than as a
                      // deliberate colour choice.
                      backgroundImage:
                        "linear-gradient(45deg,var(--muted-foreground) 25%,transparent 25%,transparent 75%,var(--muted-foreground) 75%),linear-gradient(45deg,var(--muted-foreground) 25%,transparent 25%,transparent 75%,var(--muted-foreground) 75%)",
                      backgroundSize: "8px 8px",
                      backgroundPosition: "0 0, 4px 4px",
                      opacity: 0.35,
                    }
                  : { backgroundColor: hex }
              }
            />
          </PopoverTrigger>
          <PopoverContent className="w-72 space-y-3 p-3" align="start">
            <ColorPicker value={v} onChange={onChange}>
              <ColorPickerSelection />
              <ColorPickerHue />
              <ColorPickerAlpha />
              <ColorPickerSwatches />
              <div className="flex items-start gap-2">
                <ColorPickerEyeDropper />
                <ColorPickerOutput />
                <ColorPickerFormat className="flex-1" />
              </div>
            </ColorPicker>
          </PopoverContent>
        </Popover>
        <input
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            if (invalid) setInvalid(false);
          }}
          onBlur={(e) => commit(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") commit(e.currentTarget.value);
          }}
          placeholder="#000000"
          aria-invalid={invalid}
          className="min-w-0 flex-1 bg-transparent font-mono text-xs text-foreground outline-none placeholder:text-muted-foreground"
        />
        {canReset && (
          <button
            type="button"
            onClick={() => onChange(defaultValue)}
            aria-label={__("Reset to default", "chat-help")}
            title={__("Reset to default", "chat-help")}
            className="shrink-0 cursor-pointer text-muted-foreground transition-colors hover:text-foreground"
          >
            <RotateCcw className="size-3.5" />
          </button>
        )}
      </div>
      {invalid && (
        <p className="text-[11px] leading-tight text-destructive">
          {__("Enter a valid HEX, RGB(A) or HSL(A) color.", "chat-help")}
        </p>
      )}
    </div>
  );
}

/**
 * Stands in for a select that has nothing to choose from.
 *
 * An empty dropdown is indistinguishable from a broken one — it opens onto
 * nothing and says nothing about why. The schema's `empty_message` is the
 * field's own explanation, and usually links to wherever the missing thing is
 * created ("No chat layout is created. Please create a layout first."), so it
 * is rendered as HTML rather than escaped text.
 */
function EmptyOptionsNotice({ field }) {
  return (
    <div className="flex max-w-xl items-start gap-2 rounded-md border border-dashed border-border bg-muted/40 px-3 py-2 text-sm text-muted-foreground">
      <Info className="mt-0.5 size-4 shrink-0" />
      {field.empty_message ? (
        <Html
          html={field.empty_message}
          className="[&_a]:font-medium [&_a]:text-primary [&_a]:underline [&_p]:m-0"
        />
      ) : (
        <span>{__("No options available yet.", "chat-help")}</span>
      )}
    </div>
  );
}

function ColorGroupField({ field, value, onChange }) {
  const obj = value && typeof value === "object" ? value : {};
  // Each colour is a labelled column (label above the swatch + hex), laid out
  // side-by-side (e.g. Normal / Hover) — matching the reference design.
  //
  // A grid, not a wrapping flex row: with fixed-width pills a four-colour group
  // (Send Button: colour, hover, background, hover background) overflowed the
  // settings column and wrapped 3 + 1. `auto-fill` keeps the track width near
  // the old fixed size, so a two-colour group still reads as two compact
  // controls instead of stretching each one across half the row.
  return (
    <div
      className="grid gap-x-4 gap-y-4"
      style={{ gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))" }}
    >
      {optionEntries(field.options).map(([key, label]) => (
        <div key={key} className="flex min-w-0 flex-col gap-1.5">
          <span className="text-xs font-medium text-muted-foreground">
            <OptionLabel label={label} fallback={String(key)} />
          </span>
          <ColorField
            fullWidth
            // Fall back to the schema default for DISPLAY when nothing is
            // stored, so the swatch shows the colour that actually renders.
            // Nothing is written until the user changes it.
            value={obj[key] ?? (field.default || {})[key]}
            onChange={(c) => onChange({ ...obj, [key]: c })}
            defaultValue={(field.default || {})[key]}
          />
        </div>
      ))}
    </div>
  );
}

function SliderField({ field, value, onChange }) {
  const min = field.min ?? 0;
  const max = field.max ?? 100;
  const step = field.step ?? 1;
  const num = value === "" || value === undefined ? min : Number(value);
  return (
    <div className="flex items-center gap-3">
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={num}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-2 w-56 cursor-pointer accent-[var(--primary)]"
      />
      <Input
        type="number"
        min={min}
        max={max}
        step={step}
        value={num}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-24"
      />
      {field.unit && (
        <span className="text-sm text-muted-foreground">{field.unit}</span>
      )}
    </div>
  );
}

/**
 * Option-key pairs that mean on/off. Order matters — the FIRST key is the "on"
 * side. Matched case-insensitively against a two-option `button_set`.
 */
const HORIZONTAL_KEYS = ["left", "right"];
const VERTICAL_KEYS = ["top", "bottom", "middle", "center"];

/**
 * A `button_set` whose options are screen corners — `right_bottom`,
 * `left_middle` and friends. Returns each option's parsed axes so the field can
 * render Darkify's corner tiles (a mini-screen with a dot where the widget will
 * sit) instead of a row of text segments, which makes you read four labels to
 * answer a question that is fundamentally spatial.
 *
 * Token ORDER is not assumed: this plugin's keys are horizontal-first
 * (`right_bottom`) while Darkify's are vertical-first (`bottom_right`). Both
 * parse. Any option that isn't corner-shaped disqualifies the whole field, so
 * an unrelated two-token key can never be mistaken for a position.
 */
function positionButtonSet(field) {
  if (!field || field.type !== "button_set" || field.multiple) return null;
  const opts = optionEntries(field.options);
  if (opts.length < 2) return null;

  const parsed = [];
  for (const [key, label] of opts) {
    const parts = String(key).toLowerCase().split(/[_-]/);
    const h = parts.find((p) => HORIZONTAL_KEYS.includes(p));
    const v = parts.find((p) => VERTICAL_KEYS.includes(p));
    if (!h || !v || parts.length !== 2) return null;
    parsed.push({ key, label, isRight: h === "right", vertical: v });
  }
  return parsed;
}

const BOOLEAN_OPTION_PAIRS = [
  ["yes", "no"],
  ["on", "off"],
  ["true", "false"],
  ["1", "0"],
  ["show", "hide"],
  ["enable", "disable"],
  ["enabled", "disabled"],
];

/**
 * A `button_set` that is really a boolean, e.g. "Show Close Icon"
 * (`yes` => Show / `no` => Hide). Returns the on/off keys and their labels so
 * the row can render a switch instead of a two-segment control — a switch
 * states the setting in one glance where a segmented pair makes you read both
 * halves to work out which is active.
 *
 * Matched on the option KEYS, not the option count: `API` / `Web` and
 * `Left` / `Center` are two named alternatives, not an on/off, and they keep
 * the segmented control. The stored value stays the option key either way, so
 * nothing on the PHP side or in saved settings has to change.
 */
function booleanButtonSet(field) {
  if (!field || field.type !== "button_set" || field.multiple) return null;
  const opts = optionEntries(field.options);
  if (opts.length !== 2) return null;

  const keys = opts.map(([k]) => String(k).toLowerCase());
  for (const [onKey, offKey] of BOOLEAN_OPTION_PAIRS) {
    const onIdx = keys.indexOf(onKey);
    const offIdx = keys.indexOf(offKey);
    if (onIdx === -1 || offIdx === -1) continue;
    const [onValue, onLabel] = opts[onIdx];
    const [offValue, offLabel] = opts[offIdx];
    // A label that isn't plain text (an icon markup option) has nothing to put
    // beside the switch, so those stay segmented.
    if (isIconOption(onLabel) || isIconOption(offLabel)) return null;
    return {
      onValue: String(onValue),
      offValue: String(offValue),
      onLabel: String(onLabel || onValue),
      offLabel: String(offLabel || offValue),
    };
  }
  return null;
}

/**
 * The shared shadcn switch — the same control Domain For Sale and Darkify use.
 *
 * Replaces the old Codestar pill (a green/red block with the word ON or HIDE
 * inside it). A red "off" reads as an error rather than a state, and baking the
 * label into the control meant every row carried a differently-sized element in
 * its value column; the row below states On/Off in text beside a uniform switch
 * instead. `text_on` / `text_off` from the schema still override that wording.
 */
function SwitcherField({ field, value, onChange, id }) {
  const on = isTruthy(value);
  const label = on
    ? field.text_on || __("On", "chat-help")
    : field.text_off || __("Off", "chat-help");

  // Pro-locked preview: the same switch, forced off and disabled, with the PRO
  // chip supplied by the row around it.
  if (field.pro) {
    return (
      <Switch
        id={id}
        checked={false}
        disabled
        aria-label={__("Pro feature", "chat-help")}
      />
    );
  }

  return (
    <Switch
      id={id}
      checked={on}
      onCheckedChange={(c) => onChange(c ? "1" : "0")}
      aria-label={label}
    />
  );
}

function SelectedCheck() {
  return (
    <span className="absolute right-1.5 top-1.5 flex size-4 items-center justify-center rounded-full bg-primary text-primary-foreground shadow">
      <Check className="size-3" />
    </span>
  );
}

/**
 * Pre-defined color scheme picker. Renders each scheme as a pure-CSS two-tone
 * swatch (left = primary, right = secondary) instead of a bundled PNG, matching
 * the old previews. Selection/hover/active/selected states and the saved value
 * (the option key) are identical to the image-based control it replaces.
 */
function ColorSchemeSelectField({ field, value, onChange }) {
  // Same selectable-card shape as `layout_preset` above: a swatch block on a
  // padded card with its name inside and a corner check when selected.
  return (
    <div className="grid gap-3 [grid-template-columns:repeat(auto-fill,minmax(150px,1fr))]">
      {optionEntries(field.options).map(([key, colors]) => {
        const selected = String(value) === String(key);
        const primary = colors?.primary || "#ccc";
        const secondary = colors?.secondary || "#999";
        const name = colors?.name || key;
        return (
          <div
            key={key}
            className={cn(
              "relative flex flex-col rounded-xl border-2 bg-card transition-colors",
              selected
                ? "border-primary"
                : "border-border hover:border-ring",
            )}
          >
            <button
              type="button"
              onClick={() => onChange(key)}
              aria-pressed={selected}
              aria-label={`${__("Color scheme", "chat-help")} ${name}`}
              className="flex w-full cursor-pointer flex-col gap-2.5 p-3 text-center"
            >
              {/* The inset hairline is colour-agnostic, so a near-white or
                  near-black scheme still reads as bounded in either theme. */}
              <span
                className="flex h-16 w-full overflow-hidden rounded-lg ring-1 ring-inset ring-foreground/10"
                style={{
                  background: `linear-gradient(to right, ${primary} 0 50%, ${secondary} 50% 100%)`,
                }}
              />
              <span className="truncate text-sm font-semibold text-foreground">
                {name}
              </span>
            </button>
            {selected && (
              <span className="absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-primary text-primary-foreground ring-2 ring-card">
                <Check className="size-3" />
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}

function ImageSelectField({ field, value, onChange }) {
  return (
    <div className="flex flex-wrap gap-3">
      {optionEntries(field.options).map(([key, img]) => {
        const locked = isProOption(field, key);
        const selected = !locked && String(value) === String(key);
        return (
          <button
            key={key}
            type="button"
            disabled={locked}
            aria-disabled={locked || undefined}
            onClick={locked ? undefined : () => onChange(key)}
            className={cn(
              "relative overflow-hidden rounded-md border-2 p-0.5 transition",
              locked
                ? "cursor-not-allowed border-input opacity-60"
                : cn(
                    "cursor-pointer",
                    selected
                      ? "border-primary ring-2 ring-primary/30"
                      : "border-input hover:border-primary/50",
                  ),
            )}
          >
            <img
              src={img}
              alt={key}
              className="h-16 w-24 rounded-md bg-muted object-cover"
              onError={(e) => {
                e.currentTarget.style.visibility = "hidden";
              }}
            />
            {selected && <SelectedCheck />}
            {locked && <ProBadge floating />}
          </button>
        );
      })}
    </div>
  );
}

function LayoutPresetOption({ optKey, opt, selected, onChange, locked = false }) {
  // Keep the demo icon visible while its tooltip is open, even though the
  // tooltip panel is portaled outside this option's hover group.
  const [tooltipOpen, setTooltipOpen] = useState(false);
  const label = opt.text || optKey;

  // One bordered tile per preset: the artwork sits directly on the card with the
  // name beneath it, and a check badge overhangs the corner when selected —
  // the selectable-card convention Darkify's palette picker uses.
  //
  // The artwork gets NO frame of its own. These previews are ~120x80 line
  // drawings on a white ground; boxing them in a second tinted panel inside the
  // card read as a double border and left a wide dead margin either side, since
  // `object-contain` centred them at their native size. Filling the tile width
  // is what makes the row read as a set of previews rather than a set of boxes.
  return (
    <div
      className={cn(
        "group relative flex flex-col rounded-xl border-2 bg-card p-1.5 transition-colors",
        locked
          ? "border-border"
          : selected
            ? "border-primary"
            : "border-border hover:border-ring",
      )}
    >
      <button
        type="button"
        disabled={locked}
        aria-disabled={locked || undefined}
        onClick={locked ? undefined : () => onChange(optKey)}
        aria-pressed={!locked && selected}
        title={label}
        className={cn(
          "block w-full",
          // The fade is on the artwork alone, not the whole card: dimming the
          // card took the PRO chip and the label down with it, to the point the
          // locked presets were hard to read at all.
          locked ? "cursor-not-allowed opacity-55" : "cursor-pointer",
        )}
      >
        {opt.image && (
          <img
            src={opt.image}
            alt=""
            // `max-h-16` with object-contain: the drawing is 3:2, so a
            // full-width image made tile height track tile width. Capping the
            // height decouples them — the art centres in the tile and the row
            // gets ~40px shorter without touching the column count.
            className="mx-auto block max-h-16 w-full rounded-md object-contain"
            onError={(e) => {
              e.currentTarget.style.visibility = "hidden";
            }}
          />
        )}
      </button>

      {/* Name + live-demo link. The link stays OUTSIDE the button above (an <a>
          cannot nest in a <button>) and beside the label rather than floating
          over the artwork, where it covered the very preview it links to. */}
      {/* No reserved second line: grid items stretch to the tallest tile in
          their row on their own, so a label that does wrap still leaves the row
          aligned without every other tile paying for the space. */}
      <div className="mt-1.5 flex items-start justify-center gap-1 text-center">
        <button
          type="button"
          disabled={locked}
          onClick={locked ? undefined : () => onChange(optKey)}
          className={cn(
            // 11px, not 12px: at 12px the two longest names ran a few pixels
            // past the tile and wrapped. Wrapping is still allowed rather than
            // truncated — a longer name added later should break onto a second
            // line, never be cut off or overflow the card.
            "text-[11px] font-medium leading-snug break-words transition-colors",
            locked
              ? "cursor-not-allowed text-muted-foreground"
              : "cursor-pointer text-foreground hover:text-primary",
          )}
        >
          {label}
        </button>
        {opt.option_demo_url && (
          <Tooltip onOpenChange={setTooltipOpen}>
            <TooltipTrigger asChild>
              <a
                href={opt.option_demo_url}
                target="_blank"
                rel="noreferrer"
                onClick={(e) => e.stopPropagation()}
                aria-label={__("Demo", "chat-help")}
                className={cn(
                  "mt-0.5 inline-flex shrink-0 text-muted-foreground transition-opacity hover:text-primary",
                  selected || tooltipOpen
                    ? "opacity-100"
                    : "opacity-0 group-hover:opacity-100 focus-visible:opacity-100",
                )}
              >
                <ExternalLink className="size-3.5" />
              </a>
            </TooltipTrigger>
            <TooltipContent side="bottom">
              {__("Demo", "chat-help")}
            </TooltipContent>
          </Tooltip>
        )}
      </div>

      {!locked && selected && (
        <span className="absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-primary text-primary-foreground ring-2 ring-card">
          <Check className="size-3" />
        </span>
      )}
      {locked && <ProBadge floating />}
    </div>
  );
}

function LayoutPresetField({ field, value, onChange }) {
  // Even auto-fill grid, so every tile is the same width and rows stay aligned
  // however many presets a field declares.
  //
  // The 120px floor puts five across the capped settings column (~720px of usable
  // width less four 10px gaps ≈ 136px a tile). Seven-across was tried and undone:
  // at ~94px the art was unreadable and every name wrapped, one to three lines —
  // it saved a row and gave the height straight back, raggedly. The height is
  // taken out of the ARTWORK instead (see the img cap below), which shortens the
  // tile without shrinking the text or the column count.
  // `preset_columns` pins the track count instead of letting the grid fill by
  // width — a caller that knows its own width (a dialog) uses it to keep every
  // layout on one row.
  const cols = Number(field.preset_columns) || 0;
  return (
    <div
      className={cn(
        "grid gap-2.5",
        !cols && "[grid-template-columns:repeat(auto-fill,minmax(120px,1fr))]",
      )}
      style={cols ? { gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` } : undefined}
    >
      {optionEntries(field.options).map(([key, opt]) => (
        <LayoutPresetOption
          key={key}
          optKey={key}
          opt={opt}
          selected={String(value) === String(key)}
          onChange={onChange}
          locked={isProOption(field, key)}
        />
      ))}
    </div>
  );
}

/** The framework "metabox_branding" field → the brand banner. */
function BrandingBanner({ field }) {
  return (
    <div
      className="flex items-center justify-between px-6 py-5 text-white"
      style={{ background: "linear-gradient(90deg, #0b5e54 0%, #118c7e 100%)" }}
    >
      {field.image ? (
        <img src={field.image} alt="WhatsApp Chat Help" className="h-7" />
      ) : (
        <span className="text-lg font-semibold">WhatsApp Chat Help</span>
      )}
      {field.link && (
        <a
          href={field.link}
          target="_blank"
          rel="noreferrer"
          className="text-sm font-medium text-white/90 hover:text-white [&_i]:mr-1"
          dangerouslySetInnerHTML={{ __html: field.after || "Support" }}
        />
      )}
    </div>
  );
}

/**
 * WordPress-style link control: an "Add Link" button that expands an inline
 * editor (URL + link text + open-in-new-tab), then collapses to an editable
 * summary. Stored value keeps the framework's { url, text, target } shape.
 */
function LinkField({ value, onChange }) {
  const v =
    value && typeof value === "object"
      ? value
      : { url: "", text: "", target: "_self" };
  const hasLink = !!v.url;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(v);

  const openEditor = () => {
    setDraft(
      value && typeof value === "object"
        ? value
        : { url: "", text: "", target: "_self" },
    );
    setEditing(true);
  };
  const apply = () => {
    // Spread the draft first so any legacy keys saved by the old framework are preserved.
    const base = draft && typeof draft === "object" ? draft : {};
    onChange({
      ...base,
      url: draft.url || "",
      text: draft.text || "",
      target: draft.target || "_self",
    });
    setEditing(false);
  };
  const remove = () => {
    onChange({ url: "", text: "", target: "_self" });
    setEditing(false);
  };

  if (editing) {
    return (
      <div className="grid max-w-xl gap-3 rounded-md border bg-muted/20 p-3">
        <div className="grid gap-1.5">
          <span className="text-xs text-muted-foreground">URL</span>
          <Input
            autoFocus
            placeholder="https://example.com"
            value={draft.url || ""}
            onChange={(e) => setDraft({ ...draft, url: e.target.value })}
          />
        </div>
        <div className="grid gap-1.5">
          <span className="text-xs text-muted-foreground">Link text</span>
          <Input
            placeholder="Link text"
            value={draft.text || ""}
            onChange={(e) => setDraft({ ...draft, text: e.target.value })}
          />
        </div>
        <label className="flex cursor-pointer items-center gap-2 text-sm text-foreground">
          <Checkbox
            checked={draft.target === "_blank"}
            onCheckedChange={(c) =>
              setDraft({ ...draft, target: c ? "_blank" : "_self" })
            }
          />
          Open in new tab
        </label>
        <div className="flex gap-2">
          <Button type="button" size="sm" onClick={apply}>
            Apply
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setEditing(false)}
          >
            Cancel
          </Button>
        </div>
      </div>
    );
  }

  if (hasLink) {
    return (
      <div className="flex max-w-xl items-center gap-2 rounded-md border bg-muted/20 px-3 py-2">
        <LinkIcon className="size-4 shrink-0 text-muted-foreground" />
        <a
          href={v.url}
          target="_blank"
          rel="noreferrer"
          className="min-w-0 flex-1 truncate text-sm text-primary underline"
        >
          {v.text || v.url}
        </a>
        <button
          type="button"
          onClick={openEditor}
          title="Edit link"
          className="flex size-7 items-center justify-center rounded-md text-muted-foreground transition hover:bg-muted hover:text-foreground cursor-pointer"
        >
          <Pencil className="size-3.5" />
        </button>
        <button
          type="button"
          onClick={remove}
          title="Remove link"
          className="flex size-7 items-center justify-center rounded-md text-muted-foreground transition hover:bg-destructive hover:text-destructive-foreground cursor-pointer"
        >
          <X className="size-3.5" />
        </button>
      </div>
    );
  }

  return (
    <Button type="button" size="sm" onClick={openEditor}>
      <LinkIcon /> Add Link
    </Button>
  );
}

function SpacingField({ field, value, onChange }) {
  const v = value && typeof value === "object" ? value : {};
  const units =
    Array.isArray(field.units) && field.units.length ? field.units : null;
  const unit = v.unit || field.unit || (units ? units[0] : "px");

  // Unit shown on the right of each input group: a select when several units are
  // available, otherwise a static suffix (matches the classic spacing field).
  const renderUnit = () =>
    units && units.length > 1 ? (
      <select
        value={unit}
        onChange={(e) => onChange({ ...v, unit: e.target.value })}
        className="h-9 cursor-pointer border-0 border-l bg-muted/50 px-1.5 text-xs text-muted-foreground outline-none"
      >
        {units.map((u) => (
          <option key={u} value={u}>
            {u}
          </option>
        ))}
      </select>
    ) : (
      <span className="flex h-9 items-center border-l bg-muted/50 px-2 text-xs text-muted-foreground">
        {unit}
      </span>
    );

  // One connected [icon | number | unit] group for a given side key, with an
  // explicit caption underneath — an arrow glyph alone doesn't say WHICH edge
  // the distance is measured from, and these fields are usually shown two at a
  // time ("Margin from Bottom Right"), where that is the whole question.
  const group = (icon, side, caption) => (
    <div key={side} className="flex flex-col gap-1">
      <div className="flex items-center overflow-hidden rounded border bg-background h-9">
        <span className="flex h-9 w-8 items-center justify-center border-r bg-muted/50 text-muted-foreground">
          {icon}
        </span>
        <input
          type="number"
          value={v[side] ?? ""}
          onChange={(e) => onChange({ ...v, [side]: e.target.value, unit })}
          aria-label={caption || side}
          className="h-9 w-14 border-0 bg-transparent px-2 text-sm outline-none"
        />
        {renderUnit()}
      </div>
      {caption && (
        <span className="text-[11px] text-muted-foreground">{caption}</span>
      )}
    </div>
  );

  // Single "all sides" input (field.all === true with an {all: …} value shape).
  if (field.all) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        {group(<Move className="size-3.5" />, "all")}
      </div>
    );
  }

  // A side the schema switched off (`'top' => false`) is not rendered. The
  // margin fields already declare exactly this — "Margin from Bottom Right"
  // sets `top: false, left: false` — but every side was being drawn anyway,
  // which put two permanently empty inputs on the row and wrapped it onto a
  // second line.
  const SIDES = [
    ["top", <ArrowUp className="size-3.5" />, __("Distance from top", "chat-help")],
    ["right", <ArrowRight className="size-3.5" />, __("Distance from right", "chat-help")],
    ["bottom", <ArrowDown className="size-3.5" />, __("Distance from bottom", "chat-help")],
    ["left", <ArrowLeft className="size-3.5" />, __("Distance from left", "chat-help")],
  ].filter(([side]) => field[side] !== false);

  return (
    <div className="flex flex-wrap items-start gap-2">
      {SIDES.map(([side, icon, caption]) => group(icon, side, caption))}
    </div>
  );
}

/** Responsive column count per breakpoint (type: "column"). */
function ColumnField({ value, onChange }) {
  const v = value && typeof value === "object" ? value : {};
  // Device icon per breakpoint (replaces the old IcoFont glyphs): sized largest
  // → smallest so the responsive order reads at a glance. The label stays as a
  // hover tooltip for accessibility.
  const breakpoints = [
    ["lg_desktop", __("Large Desktop", "chat-help"), Monitor],
    ["desktop", __("Desktop", "chat-help"), Laptop],
    ["tablet", __("Tablet", "chat-help"), Tablet],
    [
      "mobile_landscape",
      __("Mobile Landscape", "chat-help"),
      TabletSmartphone,
    ],
    ["mobile", __("Mobile", "chat-help"), Smartphone],
  ];
  return (
    <div className="flex flex-wrap items-center gap-2">
      {breakpoints.map((bp) => {
        const [key, label, Icon] = bp;
        return (
          <div
            key={key}
            className="flex h-9 items-center overflow-hidden rounded-md border bg-background focus-within:ring-1 focus-within:ring-ring"
          >
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="flex h-full items-center border-r bg-muted/40 px-2 text-muted-foreground">
                  <Icon className="size-4" aria-label={label} />
                </span>
              </TooltipTrigger>
              <TooltipContent>{label}</TooltipContent>
            </Tooltip>
            <Input
              type="number"
              min={1}
              value={v[key] ?? ""}
              onChange={(e) => onChange({ ...v, [key]: e.target.value })}
              className="h-full w-12 border-0 bg-transparent text-center shadow-none focus-visible:ring-0"
            />
          </div>
        );
      })}
    </div>
  );
}

/** Border width + style + color (type: "border"). */
function BorderField({ value, onChange }) {
  const v = value && typeof value === "object" ? value : {};
  const upd = (patch) => onChange({ ...v, ...patch });
  const styles = ["solid", "dashed", "dotted", "double", "none"];
  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="flex flex-col items-center gap-1">
        <Input
          type="number"
          min={0}
          value={v.all ?? ""}
          onChange={(e) => upd({ all: e.target.value })}
          className="w-20"
        />
        <span className="text-[11px] text-muted-foreground">width (px)</span>
      </div>
      <div className="flex flex-col gap-1">
        <Select
          value={String(v.style || "solid")}
          onValueChange={(s) => upd({ style: s })}
        >
          <SelectTrigger size="sm" className="w-28">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {styles.map((s) => (
              <SelectItem key={s} value={s} className="capitalize">
                {s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span className="text-[11px] text-muted-foreground">style</span>
      </div>
      <div className="flex flex-col gap-1">
        <ColorField value={v.color} onChange={(c) => upd({ color: c })} />
        <span className="text-[11px] text-muted-foreground">color</span>
      </div>
    </div>
  );
}

/** Box-shadow editor (type: "box_shadow"). */
function BoxShadowField({ value, onChange }) {
  const v = value && typeof value === "object" ? value : {};
  const upd = (patch) => onChange({ ...v, ...patch });
  const nums = [
    ["horizontal", "X"],
    ["vertical", "Y"],
    ["blur", "Blur"],
    ["spread", "Spread"],
  ];
  return (
    <div className="flex flex-wrap items-center gap-3">
      {nums.map(([key, label]) => (
        <div key={key} className="flex flex-col items-center gap-1">
          <Input
            type="number"
            value={v[key] ?? ""}
            onChange={(e) => upd({ [key]: e.target.value })}
            className="w-20"
          />
          <span className="text-[11px] text-muted-foreground">{label}</span>
        </div>
      ))}
      <div className="flex flex-col gap-1">
        <ColorField value={v.color} onChange={(c) => upd({ color: c })} />
        <span className="text-[11px] text-muted-foreground">color</span>
      </div>
    </div>
  );
}

// Font-family choices for the typography control. The stored value is the
// family-name string (matches the front-end `font-family` key). Grouped into
// Safe Web Fonts + the full Google Fonts set (mirrors better-chat-support-pro).
const SAFE_FONT_OPTIONS = SAFE_WEB_FONTS.map((f) => ({ value: f, label: f }));
const GOOGLE_FONT_OPTIONS = GOOGLE_FONTS.map((f) => ({ value: f, label: f }));
const FONT_FAMILY_GROUPS = [
  { label: "Safe Web Fonts", options: SAFE_FONT_OPTIONS },
  { label: "Google Fonts", options: GOOGLE_FONT_OPTIONS },
];

// Google-font variant tokens (e.g. "normal", "italic", "700", "700italic") →
// { weight, style } and back, plus a human label (matches the Codestar field).
const WEIGHT_LABELS = {
  100: "Thin",
  200: "Extra-Light",
  300: "Light",
  400: "Normal",
  500: "Medium",
  600: "Semi-Bold",
  700: "Bold",
  800: "Extra-Bold",
  900: "Ultra-Bold",
};

function variantToWeightStyle(variant) {
  const italic = /italic$/.test(variant);
  let weight = variant.replace(/italic$/, "");
  if (weight === "" || weight === "normal" || weight === "regular")
    weight = "normal";
  return { weight, style: italic ? "italic" : "normal" };
}

function weightStyleToVariant(weight, style) {
  let w = String(weight ?? "").toLowerCase();
  if (w === "" || w === "normal" || w === "regular" || w === "400")
    w = "normal";
  if (w === "bold") w = "700";
  const italic = style === "italic";
  if (w === "normal") return italic ? "italic" : "normal";
  return italic ? `${w}italic` : w;
}

function variantLabel(variant) {
  const { weight, style } = variantToWeightStyle(variant);
  const num = weight === "normal" ? 400 : parseInt(weight, 10);
  const name = WEIGHT_LABELS[num] || weight;
  return `${name} ${num}${style === "italic" ? " Italic" : ""}`;
}

const TEXT_TRANSFORM_OPTIONS = [
  { value: "", label: "Default" },
  { value: "none", label: "None" },
  { value: "capitalize", label: "Capitalize" },
  { value: "uppercase", label: "Uppercase" },
  { value: "lowercase", label: "Lowercase" },
  { value: "initial", label: "Initial" },
  { value: "inherit", label: "Inherit" },
];

/**
 * Single-select combobox built from shadcn primitives (Popover + searchable
 * list). Accepts flat `[{value,label}]` options or grouped
 * `[{label, options:[…]}]`. The value is a plain string and `onChange` receives
 * a string ("" when cleared) — the same contract react-select exposed here, so
 * stored typography values keep working unchanged. Used for Font Family / Font
 * Style / Text Transform so they match the rest of the shadcn UI.
 */
function SearchSelect({
  options = [],
  value,
  onChange,
  placeholder,
  clearable = false,
  searchable = false,
}) {
  const groups =
    options.length && options[0] && options[0].options
      ? options
      : [{ label: null, options }];
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const allOpts = groups.flatMap((g) => g.options);
  const cur = String(value ?? "");
  const selected = allOpts.find((o) => String(o.value) === cur);
  // Show a previously-saved value that isn't in the list (e.g. a removed font)
  // rather than dropping it — mirrors react-select's synthesised option.
  const selectedLabel = selected ? selected.label : value ? String(value) : "";

  const q = query.trim().toLowerCase();
  const filteredGroups = q
    ? groups
        .map((g) => ({
          ...g,
          options: g.options.filter((o) => o.label.toLowerCase().includes(q)),
        }))
        .filter((g) => g.options.length)
    : groups;

  const choose = (val) => {
    onChange(val);
    setOpen(false);
    setQuery("");
  };

  return (
    <Popover
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (!o) setQuery("");
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          role="combobox"
          aria-expanded={open}
          className={cn(
            "border-input flex h-9 w-full items-center justify-between gap-2 rounded border bg-transparent px-3 py-1 text-sm transition-[color,box-shadow] outline-none cursor-pointer",
            "focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]"
          )}
        >
          <span className={cn("flex-1 truncate text-left", !selectedLabel && "text-muted-foreground")}>
            {selectedLabel || placeholder}
          </span>
          {clearable && selectedLabel ? (
            <span
              role="button"
              tabIndex={-1}
              aria-label={__("Clear", "chat-help")}
              onClick={(e) => {
                e.stopPropagation();
                choose("");
              }}
              className="flex size-4 items-center justify-center rounded-sm text-muted-foreground hover:text-foreground"
            >
              <X className="size-3.5" />
            </span>
          ) : null}
          <ChevronDown className="size-4 shrink-0 opacity-50" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
        {searchable && (
          <div className="border-b p-2">
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={__("Search…", "chat-help")}
              className="h-8"
            />
          </div>
        )}
        <div className="max-h-60 overflow-y-auto p-1">
          {filteredGroups.length === 0 ? (
            <p className="px-2 py-4 text-center text-sm text-muted-foreground">
              {__("No options found", "chat-help")}
            </p>
          ) : (
            filteredGroups.map((g, gi) => (
              <div key={g.label || gi}>
                {g.label && (
                  <div className="px-2 py-1.5 text-xs font-medium text-muted-foreground">
                    {g.label}
                  </div>
                )}
                {g.options.map((o) => {
                  const isSel = String(o.value) === cur;
                  // Pro-locked option: shown for discoverability but inert.
                  if (o.disabled) {
                    return (
                      <div
                        key={o.value}
                        aria-disabled="true"
                        className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm opacity-60 cursor-not-allowed select-none"
                      >
                        <Check className="size-4 shrink-0 opacity-0" />
                        <span className="flex-1 truncate">{o.label}</span>
                        <ProBadge />
                      </div>
                    );
                  }
                  return (
                    <button
                      key={o.value}
                      type="button"
                      onClick={() => choose(o.value)}
                      className={cn(
                        "flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm hover:bg-accent hover:text-accent-foreground cursor-pointer",
                        isSel && "bg-accent/60"
                      )}
                    >
                      <Check className={cn("size-4 shrink-0", isSel ? "opacity-100" : "opacity-0")} />
                      <span className="flex-1 truncate">{o.label}</span>
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

/** Numeric px field used for the responsive font-size / line-height controls. */
function TypoPxField({ label, value, onChange }) {
  return (
    <div className="grid gap-1.5">
      <span className="text-xs text-muted-foreground">{label}</span>
      <div className="relative">
        <Input
          inputMode="numeric"
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value)}
          className="pr-9"
        />
        <span className="pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 rounded bg-muted px-1.5 py-0.5 text-[11px] text-muted-foreground">
          px
        </span>
      </div>
    </div>
  );
}

const _dfsLoadedFonts = new Set();
/** Inject a Google Font stylesheet so the preview renders in the chosen face. */
function loadGoogleFont(family) {
  if (!family || typeof document === "undefined") return;
  if (!GOOGLE_FONTS_VARIANTS[family] || _dfsLoadedFonts.has(family)) return;
  _dfsLoadedFonts.add(family);
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family).replace(/%20/g, "+")}&display=swap`;
  document.head.appendChild(link);
}

/**
 * Typography control matching the legacy framework field. Every key round-trips
 * to the front-end unchanged: font-family, text-transform, font-size,
 * line-height, {tablet,mobile}-{font-size,line-height}, color, hover_color.
 * Sizes are stored as raw numbers (the front-end appends `px`). Other saved
 * keys (font-weight, font-style, type, …) are preserved on every update.
 */
function TypographyField({ field, value, onChange }) {
  const v = value && typeof value === "object" ? value : {};
  const upd = (patch) => onChange({ ...v, ...patch });

  // Current font family. SearchSelect keeps a previously-saved value that isn't
  // in the list visible on its own, so no synthesised option is needed here.
  const fam = v["font-family"];

  // Font Style (variant) options come from the selected font's variants — like
  // the Codestar typography field. Selecting one drives font-weight/font-style.
  // Each sub-control is only shown when its matching schema flag isn't
  // explicitly `false` (the Codestar convention this field type follows —
  // omitting a flag defaults to shown, `false` hides it).
  const familyVariants = (fam && GOOGLE_FONTS_VARIANTS[fam]) || [];
  const hasStyle = field.font_style !== false && familyVariants.length > 0;
  const showTextTransform = field.text_transform !== false;
  const showFontSize = field.font_size !== false;
  const showLineHeight = field.line_height !== false;
  const styleOptions = familyVariants.map((vt) => ({
    value: vt,
    label: variantLabel(vt),
  }));
  const currentVariant = weightStyleToVariant(
    v["font-weight"],
    v["font-style"],
  );
  const styleValue =
    styleOptions.find((o) => o.value === currentVariant) || null;

  // Load the chosen Google font so the preview renders in that typeface.
  useEffect(() => {
    loadGoogleFont(fam);
  }, [fam]);

  const sizeFields = [
    showFontSize && { key: "font-size", label: __("Font Size", "chat-help") },
    showLineHeight && { key: "line-height", label: __("Line Height", "chat-help") },
    showFontSize && {
      key: "tablet-font-size",
      label: __("Font Size (Tablet)", "chat-help"),
    },
    showLineHeight && {
      key: "tablet-line-height",
      label: __("Line Height (Tablet)", "chat-help"),
    },
    showFontSize && {
      key: "mobile-font-size",
      label: __("Font Size (Mobile)", "chat-help"),
    },
    showLineHeight && {
      key: "mobile-line-height",
      label: __("Line Height (Mobile)", "chat-help"),
    },
  ].filter(Boolean);

  const topControlCount = 1 + (hasStyle ? 1 : 0) + (showTextTransform ? 1 : 0);

  return (
    <div className="flex max-w-full flex-col gap-4">
      <div
        className={cn(
          "grid gap-3",
          topControlCount >= 3 ? "sm:grid-cols-3" : "sm:grid-cols-2",
        )}
      >
        <div className="grid gap-1.5">
          <span className="text-xs text-muted-foreground">
            {__("Font Family", "chat-help")}
          </span>
          <SearchSelect
            searchable
            clearable
            options={FONT_FAMILY_GROUPS}
            value={fam || ""}
            onChange={(familyName) => {
              const vars = familyName
                ? GOOGLE_FONTS_VARIANTS[familyName] || []
                : [];
              const def = vars.includes("normal") ? "normal" : vars[0];
              const ws = def
                ? variantToWeightStyle(def)
                : { weight: "", style: "" };
              upd({
                "font-family": familyName,
                "font-weight": ws.weight,
                "font-style": ws.style,
              });
            }}
            placeholder={__("Select a font", "chat-help")}
          />
        </div>
        {hasStyle && (
          <div className="grid gap-1.5">
            <span className="text-xs text-muted-foreground">
              {__("Font Style", "chat-help")}
            </span>
            <SearchSelect
              clearable
              options={styleOptions}
              value={styleValue ? styleValue.value : ""}
              onChange={(variant) => {
                const ws = variant
                  ? variantToWeightStyle(variant)
                  : { weight: "", style: "" };
                upd({ "font-weight": ws.weight, "font-style": ws.style });
              }}
              placeholder={__("Select style", "chat-help")}
            />
          </div>
        )}
        {showTextTransform && (
          <div className="grid gap-1.5">
            <span className="text-xs text-muted-foreground">
              {__("Text Transform", "chat-help")}
            </span>
            <SearchSelect
              options={TEXT_TRANSFORM_OPTIONS}
              value={v["text-transform"] || ""}
              onChange={(val) => upd({ "text-transform": val })}
              placeholder={__("Default", "chat-help")}
            />
          </div>
        )}
      </div>

      {sizeFields.length > 0 && (
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        {sizeFields.map((f) => (
          <TypoPxField
            key={f.key}
            label={f.label}
            value={v[f.key]}
            onChange={(val) => upd({ [f.key]: val })}
          />
        ))}
      </div>
      )}

      {(field.color !== false || field.hover_color) && (
        <div className="flex flex-wrap gap-6">
          {field.color !== false && (
            <div className="grid gap-1.5">
              <span className="text-xs text-muted-foreground">
                {__("Font Color", "chat-help")}
              </span>
              <ColorField value={v.color} onChange={(c) => upd({ color: c })} />
            </div>
          )}
          {field.hover_color && (
            <div className="grid gap-1.5">
              <span className="text-xs text-muted-foreground">
                {__("Hover Color", "chat-help")}
              </span>
              <ColorField
                value={v.hover_color}
                onChange={(c) => upd({ hover_color: c })}
              />
            </div>
          )}
        </div>
      )}

      {fam && (
        <div
          className="rounded-md border bg-card px-4 py-3 text-foreground"
          style={{
            fontFamily: `'${fam}'`,
            fontWeight: v["font-weight"] || undefined,
            fontStyle: v["font-style"] || undefined,
            textTransform: v["text-transform"] || undefined,
            fontSize: v["font-size"] ? `${v["font-size"]}px` : undefined,
            lineHeight: v["line-height"] ? `${v["line-height"]}px` : undefined,
            color: v.color || undefined,
          }}
        >
          {__(
            "The quick brown fox jumps over the lazy dog",
            "chat-help",
          )}
        </div>
      )}
    </div>
  );
}

function BackgroundField({ value, onChange }) {
  const v = value && typeof value === "object" ? value : {};
  const upd = (patch) => onChange({ ...v, ...patch });
  const selects = [
    ["background-repeat", ["repeat", "no-repeat", "repeat-x", "repeat-y"]],
    [
      "background-position",
      ["left top", "center top", "right top", "center center", "center bottom"],
    ],
    ["background-size", ["auto", "cover", "contain"]],
    ["background-attachment", ["scroll", "fixed"]],
  ];
  return (
    <div className="grid max-w-full gap-3 rounded-md border p-3">
      <MediaField
        value={v["background-image"]}
        onChange={(m) => upd({ "background-image": m && m.url ? m.url : "" })}
      />
      <div className="grid gap-3 sm:grid-cols-2">
        {selects.map(([key, opts]) => (
          <div key={key} className="grid gap-1.5">
            <span className="text-xs capitalize text-muted-foreground">
              {key.replace("background-", "")}
            </span>
            <Select
              value={String(v[key] ?? "")}
              onValueChange={(val) => upd({ [key]: val })}
            >
              <SelectTrigger>
                <SelectValue placeholder="—" />
              </SelectTrigger>
              <SelectContent>
                {opts.map((o) => (
                  <SelectItem key={o} value={o}>
                    {o}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ))}
      </div>
    </div>
  );
}

function JsonField({ value, onChange }) {
  const [text, setText] = useState(() => JSON.stringify(value ?? {}, null, 2));
  return (
    <Textarea
      value={text}
      onChange={(e) => {
        setText(e.target.value);
        try {
          onChange(JSON.parse(e.target.value));
        } catch {
          /* keep typing until valid */
        }
      }}
      rows={5}
      spellCheck={false}
      className="max-w-full font-mono text-xs"
    />
  );
}

/** Small circular "more info" trigger shared by every info tooltip. Forwards the
 *  ref and props injected by Radix's <TooltipTrigger asChild> so the tooltip's
 *  hover/focus handlers actually reach the underlying button. */
const InfoTrigger = forwardRef(function InfoTrigger(props, ref) {
  return (
    <button
      ref={ref}
      type="button"
      aria-label={__("More info", "chat-help")}
      className="inline-flex items-center justify-center"
      {...props}
    >
      <Info className="size-3.5 shrink-0 cursor-help text-muted-foreground transition-colors hover:text-foreground" />
    </button>
  );
});

/**
 * The field's own help text, rendered under its title.
 *
 * `title_help` is trusted HTML from the schema: an intro sentence, sometimes
 * `<b>` emphasis, and the Live Demo / Open Docs links. The selectors below tame
 * the wrappers the schema wraps it in (`.chat-help-info-label`) and the two
 * link classes, so it reads as one line of prose with links after it rather
 * than as the tooltip panel it used to be.
 */
function FieldHelp({ html, className }) {
  if (!html) return null;
  return (
    <div
      className={cn(
        "text-xs leading-relaxed text-muted-foreground",
        "[&_.chat-help-info-label]:m-0 [&_p]:m-0",
        "[&_b]:font-medium [&_b]:text-foreground",
        "[&_a]:mr-3 [&_a]:font-medium [&_a]:text-foreground [&_a]:underline [&_a]:underline-offset-4 [&_a:hover]:text-foreground/80",
        className,
      )}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

/**
 * Does clicking this field's title actually flip its control?
 *
 * True only for the toggle-shaped fields — a switch, or a single (option-less)
 * checkbox — and only once `htmlFor` has wired the label to the control. Both
 * halves matter: a text/select/slider/colour label at most moves focus, and a
 * label with no `htmlFor` is inert text no matter what it labels. This gates
 * the pointer cursor, so it has to stay honest — a pointer on a label that does
 * nothing promises an interaction the user won't get.
 */
function labelTogglesControl(field, htmlFor) {
  if (!htmlFor) return false;
  if (field.type === "switcher") return true;
  return field.type === "checkbox" && optionEntries(field.options).length === 0;
}

/**
 * Field title with its description directly below — the layout Domain For Sale
 * and Darkify use:
 *
 *   Setting Title
 *   Setting description
 *
 * The description used to be hidden behind an ⓘ tooltip, which put the one
 * sentence explaining a setting behind a hover on a 14px target — unreachable
 * on touch, and invisible to anyone scanning the page. Shared by top-level
 * fields and the sub-fields inside repeater/group rows, so the structure is
 * identical everywhere.
 */
function FieldLabel({ field, htmlFor }) {
  if (!field.title) return null;
  return (
    <div className="grid gap-1">
      <Label
        htmlFor={htmlFor}
        className={cn(
          "text-sm font-medium leading-none text-foreground",
          labelTogglesControl(field, htmlFor) && "cursor-pointer",
        )}
      >
        {field.title}
      </Label>
      <FieldHelp html={field.title_help} />
    </div>
  );
}

/**
 * Multi-select for `select` fields with `multiple: true` (e.g. Multi Page(s),
 * Include Only / Exclude domains). Built from shadcn primitives (Popover +
 * checkbox list + Badge chips) so it matches the rest of the admin UI. The
 * value is stored as an array of string ids — the exact shape the framework
 * persisted, so existing saved values keep working with no migration.
 */
function MultiSelectField({ field, value, onChange, loading = false }) {
  const opts = optionEntries(field.options).map(([v, l]) => ({
    value: String(v),
    label: String(l),
    // Pro-locked choices (e.g. non-Post taxonomy terms in Assign Chats) are
    // shown but can't be checked.
    disabled: isProOption(field, v),
  }));
  const current = Array.isArray(value)
    ? value.map(String)
    : value
      ? [String(value)]
      : [];

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const placeholder = loading
    ? __("Loading…", "chat-help")
    : field.placeholder || __("Select some options", "chat-help");
  const emptyMessage = loading
    ? __("Loading…", "chat-help")
    : field.empty_message || __("No options found", "chat-help");

  const toggle = (val) =>
    onChange(current.includes(val) ? current.filter((v) => v !== val) : [...current, val]);
  const remove = (val) => onChange(current.filter((v) => v !== val));

  const filtered = query
    ? opts.filter((o) => o.label.toLowerCase().includes(query.toLowerCase()))
    : opts;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          role="combobox"
          aria-expanded={open}
          className={cn(
            "border-input flex min-h-9 w-full max-w-xl items-center justify-between gap-2 rounded border bg-transparent px-3 py-1.5 text-sm transition-[color,box-shadow] outline-none cursor-pointer",
            "focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]"
          )}
        >
          <span className="flex flex-1 flex-wrap items-center gap-1">
            {current.length === 0 ? (
              <span className="text-muted-foreground">{placeholder}</span>
            ) : (
              opts
                .filter((o) => current.includes(o.value))
                .map((o) => (
                  <Badge key={o.value} variant="secondary" className="gap-1 pr-1">
                    {o.label}
                    <span
                      role="button"
                      tabIndex={-1}
                      aria-label={__("Remove", "chat-help")}
                      onClick={(e) => {
                        e.stopPropagation();
                        remove(o.value);
                      }}
                      className="flex size-3.5 items-center justify-center rounded-sm hover:bg-background/60"
                    >
                      <X className="size-3" />
                    </span>
                  </Badge>
                ))
            )}
          </span>
          <ChevronDown className="size-4 shrink-0 opacity-50" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
        {opts.length > 8 && (
          <div className="border-b p-2">
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={__("Search…", "chat-help")}
              className="h-8"
            />
          </div>
        )}
        <div className="max-h-60 overflow-y-auto p-1">
          {filtered.length === 0 ? (
            <p className="px-2 py-4 text-center text-sm text-muted-foreground">{emptyMessage}</p>
          ) : (
            filtered.map((o) =>
              o.disabled ? (
                <div
                  key={o.value}
                  aria-disabled="true"
                  className="flex items-center gap-2 rounded-sm px-2 py-1.5 text-sm opacity-60 cursor-not-allowed select-none"
                >
                  <Checkbox checked={false} disabled />
                  <span className="flex-1">{o.label}</span>
                  <ProBadge />
                </div>
              ) : (
                <label
                  key={o.value}
                  className="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm hover:bg-accent hover:text-accent-foreground"
                >
                  <Checkbox
                    checked={current.includes(o.value)}
                    onCheckedChange={() => toggle(o.value)}
                  />
                  <span className="flex-1">{o.label}</span>
                </label>
              ),
            )
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

/**
 * A row's stored value for one sub-field, falling back to that sub-field's own
 * schema default when the row carries no key for it at all.
 *
 * `emptyRow()` seeds defaults for rows added through "Add New", but two other
 * kinds of row never went through it: those seeded from the schema's own
 * `default` array (the shipped agents), and any row saved before a sub-field
 * was added to the group. Both are missing the key entirely, which left a
 * control like "Agent Photo Type" rendering with no option selected.
 *
 * Presence is what matters, not truthiness — a stored "" is a value the user
 * chose (a cleared label), and must not be overwritten by the default.
 */
function subFieldValue(row, sub) {
  if (!sub?.id) return undefined;
  return Object.prototype.hasOwnProperty.call(row || {}, sub.id)
    ? row[sub.id]
    : sub.default;
}

/** Build an empty row from a repeater/group's subfield defaults. */
function emptyRow(subFields) {
  const row = {};
  (subFields || []).forEach((f) => {
    if (f.id) row[f.id] = f.default ?? "";
  });
  return row;
}

/**
 * Cache of `{ postId: title }` maps, keyed by post type — shared across every
 * row/render so switching a row's Post Type back and forth doesn't refetch.
 *
 * Several Assign Chats rows commonly point at the same post type, and users
 * flip a row's type back and forth while deciding — this makes all of that cost
 * exactly one request per type. It lives at module scope (not in state) so the
 * cache survives a row being collapsed/re-rendered; it is only a page-lifetime
 * cache, so a post added in another tab shows up on the next page load.
 */
const postsByTypeCache = new Map();

/**
 * Options for a field whose choices are scoped by a sibling's value.
 *
 * The schema marks such a field with `options_by: '<sibling field id>'` (see
 * Views/AssignWidget.php). Here that sibling is read out of `values` — which,
 * inside a repeater row, is that ROW's values — and the matching list is
 * fetched from `/chat-help/v1/posts?post_type=…`. Re-runs whenever the
 * sibling changes, which is what makes the list follow the Post Type selection.
 *
 * The sibling value must be normalized before it can scope the fetch:
 *
 *  - It is normally a single post-type slug ("post"), but the Post Type field
 *    is a legacy `multiple_type` select, so an existing rule can have it stored
 *    as an ARRAY (["post"], or ["post","page"]). `String([...])` would yield
 *    "post,page", which sanitizes to a non-existent type and returns nothing —
 *    so take the first slug from an array instead.
 *  - A rule saved without an explicit type (the common case: the user relied on
 *    the default) stored it as an EMPTY array/string, which left `scopeValue`
 *    empty, made the effect bail, and showed an empty selector even though the
 *    row had saved posts. Fall back to `options_by_default` ('post') so the
 *    list always loads for a real, resolvable type.
 *
 * Returns `{ scoped: false }` for every ordinary field, so this is a no-op
 * unless a field opts in.
 */
function useOptionsScopedBy(field, values) {
  const dependsOn = field?.options_by;
  const fallbackType = field?.options_by_default || "post";
  const rawScope = dependsOn ? (values || {})[dependsOn] : "";
  const pickedType = Array.isArray(rawScope)
    ? rawScope.find((v) => v !== "" && v != null)
    : rawScope;
  const scopeValue = dependsOn ? String(pickedType || fallbackType) : "";

  const [options, setOptions] = useState(() =>
    scopeValue ? (postsByTypeCache.get(scopeValue) ?? null) : null,
  );
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!dependsOn || !scopeValue) return undefined;

    const cached = postsByTypeCache.get(scopeValue);
    if (cached) {
      setOptions(cached);
      setLoading(false);
      return undefined;
    }

    // `cancelled` guards the slow-response-arrives-last race: switching type
    // twice quickly must leave the list showing the LAST type picked.
    let cancelled = false;
    setLoading(true);
    // Built through the helper, never by hand: `dfs.restUrl` is
    // `rest_url()`, whose shape depends on the site's permalinks —
    //   pretty → https://site/wp-json/chat-help/v1        (no "?")
    //   plain  → https://site/?rest_route=/chat-help/v1   (has "?")
    // Appending "?post_type=..." to the plain form put a second "?" in
    // the URL, folding the query into the rest_route value. The route
    // then never matched, every request 404d, and this list came back
    // empty on every plain-permalink site.
    fetch(buildRestUrl(dfs.restUrl, "/posts", { post_type: scopeValue }), {
      headers: { "X-WP-Nonce": dfs.nonce },
    })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error())))
      .then((data) => {
        const resolved = data && typeof data === "object" ? data : {};
        postsByTypeCache.set(scopeValue, resolved);
        if (!cancelled) {
          setOptions(resolved);
          setLoading(false);
        }
      })
      .catch(() => {
        // An empty list is the honest result here — better than leaving the
        // previous post type's items on screen as if they were valid choices.
        if (!cancelled) {
          setOptions({});
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [dependsOn, scopeValue]);

  return { scoped: !!dependsOn, options, loading };
}

/**
 * A sub-field's label and/or placeholder can follow a sibling's chosen value
 * (e.g. Assign Chats' "Select Post(s)" / "Choose Posts" become
 * "Select Product(s)" / "Choose Products" once Post Type is set to Product).
 * Declared via `title_template` / `placeholder_template` (each a `%s`
 * template) plus `options_by` (reused from the options-scoping convention
 * above) naming the sibling whose picked option's own label fills the
 * placeholder.
 *
 * Returns `sub` unchanged when neither template is declared, so this is a
 * no-op for every ordinary sub-field.
 */
function resolveSubFieldTitle(sub, subFields, rowValues) {
  const titleTemplate = sub.title_template;
  const placeholderTemplate = sub.placeholder_template;
  const dependsOn = sub.options_by;
  if ((!titleTemplate && !placeholderTemplate) || !dependsOn) return sub;

  const sibling = subFields.find((f) => f.id === dependsOn);
  const raw = (rowValues || {})[dependsOn];
  const picked = Array.isArray(raw) ? raw.find((v) => v !== "" && v != null) : raw;
  const scopeValue = String(picked || sub.options_by_default || "post");
  const label = sibling?.options?.[scopeValue];
  if (!label) return sub;

  return {
    ...sub,
    ...(titleTemplate && { title: titleTemplate.replace("%s", label) }),
    ...(placeholderTemplate && {
      placeholder: placeholderTemplate.replace("%s", label),
    }),
  };
}

/** A sub-field that is a plain on/off, so its control belongs on the right. */
function isToggleSubField(sub) {
  return (
    sub?.type === "switcher" ||
    (sub?.type === "checkbox" && optionEntries(sub.options).length === 0)
  );
}

/**
 * Repeater / group field: an ordered list of rows, each a record of the
 * subfields. The stored value is an array of objects keyed by subfield id,
 * matching the PHP framework's serialized shape (round-trips unchanged).
 */
function RepeaterField({ field, value, values, onChange }) {
  const subFields = field.fields || [];
  // Seed the schema default rows when there is no saved array. A stored empty
  // string (legacy/never-populated value) overrides the PHP default via
  // array_merge server-side, so without this the repeater would render empty
  // instead of its documented defaults. Intentionally-emptied repeaters save a
  // real `[]`, which is honored (only non-array values fall back to the default).
  const rows = Array.isArray(value)
    ? value
    : Array.isArray(field.default)
      ? field.default
      : [];
  const max = field.max ? Number(field.max) : 0;
  const canAdd = !max || rows.length < max;
  // Free-plan row cap stamped by the REST layer (`pro_limit`, e.g. Form Fields
  // = 2). Unlike `max`, the Add button stays visible; attempting to exceed the
  // cap shows an upgrade notice instead of adding a row. Absent in Pro.
  const proLimit = field.pro_limit ? Number(field.pro_limit) : 0;
  const atProLimit = proLimit > 0 && rows.length >= proLimit;
  const [showProNotice, setShowProNotice] = useState(false);
  // Label/value pair repeaters (Webhook Values, Analytics parameters) restore the
  // original two-column, label-on-top layout. Complex repeaters keep label-left rows.
  const pairLayout = (field.class || "").includes("google_analytics_repeater");

  // Which rows are expanded. Track by index; adjusted on add/remove/reorder.
  const [openRows, setOpenRows] = useState(() => new Set());
  const dragIndex = useRef(null);
  const [dragOver, setDragOver] = useState(null);

  const commit = (next) => onChange(field.id, next);

  const toggleOpen = (index) =>
    setOpenRows((prev) => {
      const next = new Set(prev);
      next.has(index) ? next.delete(index) : next.add(index);
      return next;
    });

  const updateRow = (index, subId, val) => {
    commit(
      rows.map((row, i) =>
        i === index ? { ...(row || {}), [subId]: val } : row,
      ),
    );
  };

  const addRow = () => {
    if (atProLimit) {
      setShowProNotice(true);
      return;
    }
    if (!canAdd) return;
    commit([...rows, emptyRow(subFields)]);
    setOpenRows((prev) => new Set(prev).add(rows.length)); // open the new row
  };

  const cloneRow = (index) => {
    if (atProLimit) {
      setShowProNotice(true);
      return;
    }
    if (!canAdd) return;
    const copy = JSON.parse(JSON.stringify(rows[index] || {}));
    commit([...rows.slice(0, index + 1), copy, ...rows.slice(index + 1)]);
  };

  const removeRow = (index) => {
    commit(rows.filter((_, i) => i !== index));
    setOpenRows((prev) => {
      // Drop the removed index and shift higher indices down by one.
      const next = new Set();
      prev.forEach((i) => {
        if (i === index) return;
        next.add(i > index ? i - 1 : i);
      });
      return next;
    });
  };

  const moveRow = (from, to) => {
    if (from === to || to < 0 || to >= rows.length) return;
    const next = [...rows];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    commit(next);
  };

  // Header summary. Schemas that set `accordion_title_prefix` (e.g. Assign
  // Layouts, whose first subfield is a button_set mode toggle, not a
  // distinguishing label) opt out of the heuristic below and always get a
  // numbered "Prefix N" title instead. Otherwise: first non-empty text-ish
  // subfield value, else a numbered fallback.
  const rowSummary = (row, index) => {
    if (field.accordion_title_prefix) {
      return field.accordion_title_number === false
        ? field.accordion_title_prefix
        : `${field.accordion_title_prefix} ${index + 1}`;
    }
    // Prefer the row's own name over whatever string happens to come first:
    // Form Fields lists `field_select` ("text") before `label` ("Name"), so the
    // headers all read as type names and two rows of the same type were
    // indistinguishable.
    const named = ["label", "title", "name", "text"].reduce(
      (found, key) =>
        found ||
        subFields.find(
          (f) =>
            f.id === key &&
            typeof (row || {})[f.id] === "string" &&
            (row || {})[f.id].trim(),
        ),
      null,
    );
    if (named) return row[named.id];
    const first = subFields.find(
      (f) => f.id && typeof (row || {})[f.id] === "string" && (row || {})[f.id],
    );
    return (first && row[first.id]) || `${field.title || "Item"} #${index + 1}`;
  };

  /** The row's type, shown beside its name when the two differ. */
  const rowKind = (row) => {
    const typeField = subFields.find((f) => f.id === "field_select");
    if (!typeField) return "";
    const raw = (row || {})[typeField.id];
    if (!raw) return "";
    const label = typeField.options?.[raw];
    return typeof label === "string" ? label : String(raw);
  };

  return (
    <div className="flex max-w-full flex-col gap-2">
      {rows.length === 0 && (
        <p className="m-0 text-sm text-muted-foreground">No items yet.</p>
      )}
      {rows.map((row, index) => {
        const open = openRows.has(index);
        return (
          <div
            key={index}
            className={cn(
              "rounded border bg-card transition-colors",
              dragOver === index && "border-primary",
            )}
            onDragOver={(e) => {
              if (dragIndex.current === null) return;
              e.preventDefault();
              if (dragOver !== index) setDragOver(index);
            }}
            onDrop={(e) => {
              e.preventDefault();
              if (dragIndex.current !== null) moveRow(dragIndex.current, index);
              dragIndex.current = null;
              setDragOver(null);
            }}
          >
            {/* The whole header row is the toggle target — clicking anywhere
                (padding/empty space included) opens the row. The drag handle and
                the duplicate/remove controls stopPropagation so they keep their
                own behavior. Keyboard: Enter/Space toggle. */}
            <div
              role="button"
              tabIndex={0}
              aria-expanded={open}
              onClick={() => toggleOpen(index)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  toggleOpen(index);
                }
              }}
              className={cn(
                // Light teal header tint to match the original Codestar repeater
                // rows; rounds the bottom corners only while collapsed.
                // Neutral tint: the old teal predates the shared palette and was
                // the last brand-coloured surface left in the settings screens.
                "flex cursor-pointer items-center gap-1.5 rounded-t bg-muted px-2 py-2 outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
                !open && "rounded-b",
              )}
            >
              <div className="flex min-w-0 flex-1 items-center gap-2">
                <ChevronDown
                  className={cn(
                    "size-4 shrink-0 text-muted-foreground transition-transform",
                    open ? "" : "-rotate-90",
                  )}
                />
                <span className="truncate text-sm font-medium text-foreground">
                  {rowSummary(row, index)}
                </span>
                {rowKind(row) && (
                  <span className="shrink-0 rounded bg-background/70 px-1.5 py-0.5 text-[11px] leading-none text-muted-foreground">
                    {rowKind(row)}
                  </span>
                )}
              </div>
              <span
                draggable
                onClick={(e) => e.stopPropagation()}
                onDragStart={() => {
                  dragIndex.current = index;
                }}
                onDragEnd={() => {
                  dragIndex.current = null;
                  setDragOver(null);
                }}
                title="Drag to reorder"
                className="flex size-7 cursor-grab items-center justify-center text-muted-foreground active:cursor-grabbing"
              >
                <GripVertical className="size-4" />
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  cloneRow(index);
                }}
                disabled={!canAdd}
                title="Duplicate"
                className="flex size-7 items-center justify-center rounded-md text-muted-foreground transition hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
              >
                <Copy className="size-3.5" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  removeRow(index);
                }}
                title={__("Remove", "chat-help")}
                className="flex size-7 items-center justify-center rounded-md text-muted-foreground transition hover:bg-destructive hover:text-destructive-foreground cursor-pointer"
              >
                <Trash2 className="size-3.5" />
              </button>
            </div>

            {/* Smooth expand/collapse via the CSS grid-rows trick (0fr ↔ 1fr on
                the wrapper, clipped by overflow-hidden on the inner div) — no
                JS height measurement needed, and it still fits variable-height
                content (any number/type of sub-fields). */}
            <div
              className={cn(
                "grid transition-[grid-template-rows] duration-300 ease-in-out",
                open ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
              )}
            >
              <div className="overflow-hidden">
                <div
                  className={cn(
                    "border-t",
                    pairLayout
                      ? "grid gap-x-6 gap-y-4 p-4 sm:grid-cols-2"
                      : "divide-y divide-border/60",
                  )}
                >
                  {subFields.map((rawSub, si) => {
                    // Row values layered over the panel's, so a sub-field can
                    // depend on a sibling in its own row OR on a top-level
                    // setting like `chat_layout`. The row wins on a name clash,
                    // since that is the more specific value.
                    if (
                      !isVisible(rawSub.dependency, { ...(values || {}), ...(row || {}) })
                    )
                      return null;
                    const sub = resolveSubFieldTitle(rawSub, subFields, row);
                    const subKey = sub.id || `${sub.type}-${si}`;
                    const control = (
                      <>
                        <Control
                          field={sub}
                          value={subFieldValue(row, sub)}
                          /* This row's own values — a sub-field whose options
                             are scoped by a sibling (see `options_by`) resolves
                             them per row, so each row filters independently. */
                          values={row || {}}
                          onChange={(subId, val) => updateRow(index, subId, val)}
                        />
                        {sub.desc && (
                          <Html
                            html={sub.desc}
                            className="mt-3 text-xs text-muted-foreground [&_a]:text-primary [&_a]:underline"
                          />
                        )}
                      </>
                    );
                    // Pair layout: label stacked on top of a full-width input, two
                    // fields side by side (matches the original design).
                    return pairLayout ? (
                      <div key={subKey} className="min-w-0">
                        <div className="mb-1.5 [&_label]:font-semibold">
                          <FieldLabel field={sub} />
                        </div>
                        {control}
                      </div>
                    ) : (
                      isToggleSubField(sub) ? (
                        // Boolean sub-field ("Required"): control pinned right,
                        // matching the toggle rows at the top level.
                        <div
                          key={subKey}
                          className="flex items-start justify-between gap-4 p-4"
                        >
                          <div className="min-w-0 flex-1">
                            <FieldLabel field={sub} />
                          </div>
                          <div className="shrink-0">{control}</div>
                        </div>
                      ) : (
                        // Stacked, like every other field row. The old 200px
                        // label column wrapped a two-line description into five
                        // lines beside a short select, so a four-field row ran
                        // most of a screen tall.
                        <div key={subKey} className="grid gap-2 p-4">
                          <FieldLabel field={sub} />
                          <div className="min-w-0">{control}</div>
                        </div>
                      )
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        );
      })}
      {showProNotice && atProLimit && (
        <div
          role="alert"
          className="rounded border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
        >
          {sprintf(
            /* translators: %s: field title, e.g. "Form Fields". */
            __("Want to unlock the full potential of %s?", "chat-help"),
            field.title || __("this feature", "chat-help"),
          )}{" "}
          <a
            href="https://wpchathelp.com/pricing/?utm_source=chat_help_plugin&utm_medium=repeater_limit&utm_campaign=form_fields"
            target="_blank"
            rel="noopener noreferrer"
            className="font-bold text-primary underline"
          >
            {__("Upgrade To Pro!", "chat-help")}
          </a>
        </div>
      )}
      {canAdd && (
        <Button
          type="button"
          size="sm"
          className="mt-1 self-start"
          onClick={addRow}
        >
          <Plus />{" "}
          {field.button_title ||
            field.add_button ||
            __("Add New", "chat-help")}
        </Button>
      )}
    </div>
  );
}

/**
 * License activation card (type: "license"). Self-contained: loads status from
 * the REST endpoint and activates/deactivates via the EDD-backed handlers.
 */
function LicenseField() {
  const { toast } = useToast();
  const [state, setState] = useState(null); // license payload from REST
  const [keyInput, setKeyInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const load = () => {
    fetch(`${dfs.restUrl}/license`, { headers: { "X-WP-Nonce": dfs.nonce } })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setState(d))
      .catch(() => setState(null))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const post = (path, body) =>
    fetch(`${dfs.restUrl}/license/${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-WP-Nonce": dfs.nonce },
      body: JSON.stringify(body || {}),
    }).then(async (r) => {
      const d = await r.json().catch(() => ({}));
      if (!r.ok)
        throw new Error(
          d.message || __("Request failed", "chat-help"),
        );
      return d;
    });

  const activate = () => {
    if (!keyInput.trim()) {
      toast({
        title: __("License key required", "chat-help"),
        description: __(
          "Please enter your license key.",
          "chat-help",
        ),
        variant: "destructive",
      });
      return;
    }
    setBusy(true);
    post("activate", { key: keyInput.trim() })
      .then((d) => {
        setState(d.license);
        setKeyInput("");
        toast({
          title: __("Success", "chat-help"),
          description:
            d.message || __("License activated.", "chat-help"),
        });
      })
      .catch((e) =>
        toast({
          title: __("Activation failed", "chat-help"),
          description: e.message,
          variant: "destructive",
        }),
      )
      .finally(() => setBusy(false));
  };

  const deactivate = () => {
    setBusy(true);
    post("deactivate")
      .then((d) => {
        setState(d.license);
        setKeyInput("");
        toast({
          title: __("Success", "chat-help"),
          description:
            d.message || __("License deactivated.", "chat-help"),
        });
      })
      .catch((e) =>
        toast({
          title: __("Deactivation failed", "chat-help"),
          description: e.message,
          variant: "destructive",
        }),
      )
      .finally(() => setBusy(false));
  };

  const active = state?.active;
  const status = state?.status || "";
  const badge = active
    ? {
        label: __("Active", "chat-help"),
        cls: "bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-400",
      }
    : status === "expired"
      ? {
          label: __("Expired", "chat-help"),
          cls: "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400",
        }
      : {
          label: __("Inactive", "chat-help"),
          cls: "bg-muted text-muted-foreground",
        };

  return (
    <div className="max-w-full rounded-md border bg-card ">
      <div className="flex items-start justify-between gap-4 p-5">
        <div className="min-w-0">
          <h3 className="py-4 m-0 text-base font-semibold text-foreground">
            {__("Chat Help License Key", "chat-help")}
          </h3>
          <p className="m-0 mt-1 text-sm text-muted-foreground">
            {__(
              "Please activate your license key to make the plugin work.",
              "chat-help",
            )}{" "}
            <a
              href="https://wpchathelp.com/docs/license-activation/"
              target="_blank"
              rel="noreferrer"
              className="font-medium text-primary underline"
            >
              {__("How to activate license key?", "chat-help")}
            </a>
          </p>
        </div>
        {!loading && (
          <span
            className={cn(
              "shrink-0 rounded-full px-3 py-1 text-xs font-medium",
              badge.cls,
            )}
          >
            {badge.label}
          </span>
        )}
      </div>

      <Separator />

      <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center">
        <Input
          type="text"
          value={active ? state?.masked_key || "" : keyInput}
          onChange={(e) => setKeyInput(e.target.value)}
          readOnly={active}
          placeholder={__("Enter your license key", "chat-help")}
          className={cn(
            "flex-1",
            active && "bg-muted/50 text-muted-foreground",
          )}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !active && !busy) activate();
          }}
        />
        {active ? (
          <Button
            type="button"
            variant="destructive"
            onClick={deactivate}
            disabled={busy}
            className="sm:w-32"
          >
            {busy
              ? __("Deactivating…", "chat-help")
              : __("Deactivate", "chat-help")}
          </Button>
        ) : (
          <Button
            type="button"
            onClick={activate}
            disabled={busy || loading}
            className="sm:w-32"
          >
            {busy
              ? __("Activating…", "chat-help")
              : __("Activate", "chat-help")}
          </Button>
        )}
      </div>
    </div>
  );
}

// Field ids that hold a WhatsApp destination (a direct number, both at the
// top level and per-agent in the repeater, or a group invite link) get the
// country-picker/plain input replaced with the shared WhatsApp control (badge
// + input + integrated "Test" button) so every WhatsApp field in the plugin —
// Global Chat, per-widget layouts, and each WooCommerce page (Shop, Product,
// Cart, Checkout, Thank You) — looks and behaves identically.
const WHATSAPP_NUMBER_IDS = [
  "opt-number",
  "agent-number",
  "offline_other_number",
  "shop_page_button_number",
  "product_page_button_number",
  "cart_page_button_number",
  "checkout_page_button_number",
  "thank_you_page_button_number",
];
const WHATSAPP_GROUP_IDS = [
  "opt-group",
  "agent-group",
  "shop_page_button_group",
  "product_page_button_group",
  "cart_page_button_group",
  "checkout_page_button_group",
  "thank_you_page_button_group",
];

function whatsappTestLink(id, value) {
  const trimmed = typeof value === "string" ? value.trim() : "";
  if (!trimmed) return null;
  if (WHATSAPP_GROUP_IDS.includes(id)) {
    return { href: trimmed, label: trimmed };
  }
  if (WHATSAPP_NUMBER_IDS.includes(id)) {
    const digits = trimmed.replace(/[^0-9]/g, "");
    if (!digits) return null;
    // Fixed test-message URL used by every "Test" button on a WhatsApp Number
    // field across the plugin — only `phone` changes per field.
    return {
      href: `https://web.whatsapp.com/send?phone=${digits}&text=Hello!%20I%27m%20testing%20the%20WhatsApp%20ChatHelp%20plugin%20https://wpchathelp.com/?utm_source=chat_help_plugin&utm_medium=test_whatsapp`,
      label: digits,
    };
  }
  return null;
}

// `react-international-phone`'s own `<PhoneInput>` country dropdown has no
// search box (only single-key jump-to-letter) and renders flag icons from a
// third-party CDN (cdnjs) by default — undesirable for a plugin embedded in
// 2,000+ admin dashboards, some behind strict CSPs or offline. So only the
// `usePhoneInput` hook (parsing/formatting/E.164 output) is used here; the
// dropdown itself is hand-built with the same Popover+search pattern as
// `SearchSelect` above, and flags are rendered as native Unicode emoji
// (zero network requests, degrades to plain text on very old renderers).
const ALL_COUNTRIES = defaultCountries.map(parseCountry);

function countryFlagEmoji(iso2) {
  if (!iso2 || iso2.length !== 2) return "";
  return String.fromCodePoint(
    ...[...iso2.toUpperCase()].map((c) => 127397 + c.charCodeAt(0)),
  );
}

/**
 * Country-flag + dial-code picker for the WhatsApp number fields, replacing
 * a plain text input. Stores the same E.164 string the field already used
 * (e.g. "+8801313588080", no spaces) — the picker only changes how that
 * string is edited, so existing saved values keep parsing exactly as
 * before on the frontend (wa.me links, etc.).
 *
 * The dial code is shown exactly once, in the country badge — the input
 * itself only ever holds the national number, built back up to the full
 * E.164 string on every keystroke via the current `country.dialCode`. Only
 * `usePhoneInput`'s country-guessing (from the saved E.164 value) and
 * `setCountry` are used; its own `inputValue`/`handlePhoneValueChange` are
 * unused since they'd re-embed the dial code into the input text.
 *
 * `defaultCountry` (site-locale/activation-derived, from
 * `window.chatHelpAdmin`) only ever applies while the field is still empty —
 * the moment there's a saved value, the hook re-guesses the country from
 * that value instead, so an existing saved number is never touched.
 *
 * An optional `testLink` renders a "Test" button fused onto the end of the
 * same bordered control (opens the number in WhatsApp in a new tab) instead
 * of a separate line below the field.
 *
 * Exported so the first-run OnboardingWizard reuses the exact same picker
 * (same defaultCountry pre-selection, same E.164 output) for its WhatsApp
 * number step. `className` restyles the outer control, `placeholder`
 * overrides the input hint, and `popoverClassName` lets a caller above the
 * default z-50 stack (the wizard's z-[100001] overlay) lift the country
 * dropdown over itself.
 */
export function WhatsAppNumberInput({ value, onChange, testLink, className, placeholder, popoverClassName }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const { country, setCountry } = usePhoneInput({
    defaultCountry: (dfs.defaultCountry || "us").toLowerCase(),
    value: value ?? "",
    countries: defaultCountries,
  });

  const nationalDigits = (() => {
    const digits = (value ?? "").replace(/[^0-9]/g, "");
    return digits.startsWith(country.dialCode)
      ? digits.slice(country.dialCode.length)
      : digits;
  })();

  const setNationalDigits = (digits) => onChange(`+${country.dialCode}${digits}`);

  const q = query.trim().toLowerCase();
  const filtered = q
    ? ALL_COUNTRIES.filter(
        (c) => c.name.toLowerCase().includes(q) || c.dialCode.includes(q),
      )
    : ALL_COUNTRIES;

  const selectCountry = (iso2) => {
    const target = ALL_COUNTRIES.find((c) => c.iso2 === iso2);
    setCountry(iso2, { focusOnInput: true });
    if (target) onChange(`+${target.dialCode}${nationalDigits}`);
    setOpen(false);
    setQuery("");
  };

  return (
    <div
      className={cn(
        "flex max-w-xl items-stretch overflow-hidden rounded border border-input transition-[color,box-shadow] focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50",
        className,
      )}
    >
      <Popover
        open={open}
        onOpenChange={(o) => {
          setOpen(o);
          if (!o) setQuery("");
        }}
      >
        <PopoverTrigger asChild>
          <button
            type="button"
            role="combobox"
            aria-expanded={open}
            aria-label={__("Select country", "chat-help")}
            className="flex shrink-0 items-center gap-1.5 border-r border-input bg-transparent px-2.5 text-sm outline-none cursor-pointer"
          >
            <span className="text-base leading-none">
              {countryFlagEmoji(country.iso2)}
            </span>
            <span className="text-muted-foreground">+{country.dialCode}</span>
            <ChevronDown className="size-3.5 shrink-0 opacity-50" />
          </button>
        </PopoverTrigger>
        <PopoverContent className={cn("w-64 p-0", popoverClassName)} align="start">
          <div className="border-b p-2">
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={__("Search country…", "chat-help")}
              className="h-8"
              autoFocus
            />
          </div>
          <div className="max-h-60 overflow-y-auto p-1">
            {filtered.length === 0 ? (
              <p className="px-2 py-4 text-center text-sm text-muted-foreground">
                {__("No countries found", "chat-help")}
              </p>
            ) : (
              filtered.map((c) => {
                const isSel = c.iso2 === country.iso2;
                return (
                  <button
                    key={c.iso2}
                    type="button"
                    onClick={() => selectCountry(c.iso2)}
                    className={cn(
                      "flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm hover:bg-accent hover:text-accent-foreground cursor-pointer",
                      isSel && "bg-accent/60",
                    )}
                  >
                    <span className="text-base leading-none">
                      {countryFlagEmoji(c.iso2)}
                    </span>
                    <span className="flex-1 truncate">{c.name}</span>
                    <span className="text-xs text-muted-foreground">
                      +{c.dialCode}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </PopoverContent>
      </Popover>
      <input
        type="tel"
        inputMode="numeric"
        value={nationalDigits}
        onChange={(e) => setNationalDigits(e.target.value.replace(/[^0-9]/g, ""))}
        placeholder={placeholder || __("e.g. 1712345678", "chat-help")}
        className="h-9 min-w-0 flex-1 border-0 bg-transparent px-3 text-sm text-foreground outline-none placeholder:text-muted-foreground"
      />
      {testLink && (
        <a
          href={testLink.href}
          target="_blank"
          rel="noreferrer"
          title={__("Open this number in WhatsApp to test it", "chat-help")}
          className="flex shrink-0 items-center gap-1.5 border-l border-input bg-muted/40 px-3 text-sm font-medium text-primary outline-none hover:bg-accent"
        >
          <ExternalLink className="size-3.5" />
          {__("Test", "chat-help")}
        </a>
      )}
    </div>
  );
}

/**
 * WhatsApp group invite link fields — no country picker (a group link has no
 * concept of a dial code), just a plain input with the same "Test" button
 * fused onto the end as `WhatsAppNumberInput`, so both WhatsApp field types
 * share one visual language instead of the link-only having a plain input
 * and a below-field "Test:" line.
 */
function WhatsAppGroupInput({ value, onChange, testLink }) {
  return (
    <div className="flex max-w-xl items-stretch overflow-hidden rounded border border-input transition-[color,box-shadow] focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50">
      <input
        type="text"
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
        placeholder={__("e.g. https://chat.whatsapp.com/...", "chat-help")}
        className="h-9 min-w-0 flex-1 border-0 bg-transparent px-3 text-sm text-foreground outline-none placeholder:text-muted-foreground"
      />
      {testLink && (
        <a
          href={testLink.href}
          target="_blank"
          rel="noreferrer"
          title={__("Open this group invite link to test it", "chat-help")}
          className="flex shrink-0 items-center gap-1.5 border-l border-input bg-muted/40 px-3 text-sm font-medium text-primary outline-none hover:bg-accent"
        >
          <ExternalLink className="size-3.5" />
          {__("Test", "chat-help")}
        </a>
      )}
    </div>
  );
}

function Control({ field, value, values, onChange }) {
  const { id, type } = field;
  const set = (v) => onChange(id, v);

  // No-op for every field that doesn't declare `options_by` (see the hook).
  const scopedOptions = useOptionsScopedBy(field, values);

  // Availability (the `opt-availablity` tabbed field) renders as the weekly
  // schedule editor. Its value is already the { "availablity-<day>": {from,to} }
  // object the frontend reads, so it round-trips without any key changes. Works
  // for both the global option and per-agent rows (Control gets value+set).
  if (id === "opt-availablity") {
    return (
      <AvailabilityField
        value={value && typeof value === "object" ? value : {}}
        onChange={set}
      />
    );
  }

  switch (type) {
    case "api_key":
      return <ApiKeyField field={field} value={value} onChange={set} />;

    case "text":
    case "password":
    case "number":
    case "spinner": {
      const testLink = type === "text" ? whatsappTestLink(id, value) : null;
      if (type === "text" && WHATSAPP_NUMBER_IDS.includes(id)) {
        return <WhatsAppNumberInput value={value} onChange={set} testLink={testLink} />;
      }
      if (type === "text" && WHATSAPP_GROUP_IDS.includes(id)) {
        return <WhatsAppGroupInput value={value} onChange={set} testLink={testLink} />;
      }
      return (
        <Input
          type={
            type === "password"
              ? "password"
              : type === "number" || type === "spinner"
                ? "number"
                : "text"
          }
          value={value ?? ""}
          placeholder={field.placeholder || ""}
          onChange={(e) => set(e.target.value)}
          className="max-w-xl"
        />
      );
    }

    case "wp_editor":
      return <RichTextEditor value={value ?? ""} onChange={set} />;

    case "textarea":
      // Any message field that declares `variables` in the schema gets the
      // insert-variable control: it needs a ref on the textarea to insert at
      // the caret, which the plain Textarea below has no reason to carry.
      if (field.variables) {
        return (
          <MessageTemplateField
            field={field}
            value={value}
            values={values}
            onChange={set}
          />
        );
      }
      return (
        <Textarea
          value={value ?? ""}
          placeholder={field.placeholder || ""}
          onChange={(e) => set(e.target.value)}
          rows={5}
          className="max-w-full"
        />
      );

    case "code_editor": {
      const mode =
        field.settings?.mode === "js"
          ? "javascript"
          : field.settings?.mode || "css";
      return (
        <CodeEditor
          language={mode}
          label={mode === "javascript" ? "JS" : "CSS"}
          value={value ?? ""}
          onChange={set}
          className="max-w-full"
        />
      );
    }

    case "select": {
      // A field scoped by a sibling (`options_by`) swaps in the fetched list.
      // Until the first response lands its choices are empty rather than the
      // server-rendered default, so the user never sees another post type's
      // items presented as valid ones.
      const selectField = scopedOptions.scoped
        ? { ...field, options: scopedOptions.options ?? {} }
        : field;

      // Nothing to choose from — but only once we actually KNOW that.
      //
      // A sibling-scoped list (Assign Chats' post picker) starts as `null`,
      // meaning "not fetched yet", which is not the same as `{}` ("fetched,
      // nothing there"). Only the second earns the empty state. Treating the
      // first as empty showed "No options available yet." on the first paint,
      // before the request had even been issued — and left it there for good if
      // the request then failed, since the catch also lands on an empty object.
      // `loading` alone does not cover this: it is still false on the render
      // that precedes the effect which sets it.
      const optionsKnown =
        !scopedOptions.scoped || scopedOptions.options !== null;
      if (
        optionsKnown &&
        !scopedOptions.loading &&
        optionEntries(selectField.options).length === 0
      ) {
        return <EmptyOptionsNotice field={selectField} />;
      }

      if (selectField.multiple) {
        return (
          <MultiSelectField
            field={selectField}
            value={value}
            onChange={set}
            loading={scopedOptions.loading}
          />
        );
      }
      const entries = optionEntries(selectField.options);
      // Searchable dropdown for `chosen` fields (e.g. Timezone) or any long
      // option list — a large native <select> is unusable. Reuses SearchSelect.
      const searchable = field.chosen || entries.length > 12;
      if (searchable) {
        return (
          <div className="max-w-sm">
            <SearchSelect
              options={entries.map(([val, label]) => ({
                value: String(val),
                label:
                  typeof label === "string"
                    ? label
                    : (label?.text ?? String(val)),
                // Pro-locked choices (e.g. non–Post/Page post types in Assign
                // Layouts) show but can't be picked.
                disabled: isProOption(field, val),
              }))}
              value={String(value ?? "")}
              onChange={set}
              placeholder={field.placeholder || __("Select…", "chat-help")}
              searchable
            />
          </div>
        );
      }
      return (
        <Select value={String(value ?? "")} onValueChange={set}>
          <SelectTrigger className="max-w-xs">
            {/* Without a placeholder an unset select renders an empty box that
                reads as broken rather than as "nothing picked yet". The
                searchable branch above already passes one. */}
            <SelectValue
              placeholder={field.placeholder || __("Select…", "chat-help")}
            />
          </SelectTrigger>
          {/* Cap long option lists (e.g. the page picker) at 250px; the
              viewport scrolls when the content overflows. */}
          <SelectContent className="max-h-[250px]">
            {entries.map(([val, label]) => {
              const locked = isProOption(field, val);
              return (
                <SelectItem key={val} value={String(val)} disabled={locked}>
                  <span className="flex items-center gap-2">
                    <OptionLabel label={label} fallback={String(val)} />
                    {locked && <ProBadge className="ml-1" />}
                  </span>
                </SelectItem>
              );
            })}
          </SelectContent>
        </Select>
      );
    }

    case "radio":
      return (
        <RadioGroup
          value={String(value ?? "")}
          onValueChange={set}
          className={field.inline ? "flex flex-wrap gap-5" : "gap-2"}
        >
          {optionEntries(field.options).map(([val, label]) => (
            <label
              key={val}
              className="flex items-center gap-2 text-sm cursor-pointer"
            >
              <RadioGroupItem value={String(val)} />{" "}
              <OptionLabel label={label} fallback={String(val)} />
            </label>
          ))}
        </RadioGroup>
      );

    case "switcher":
      return <SwitcherField field={field} value={value} onChange={set} />;

    case "button_set": {
      // Corner-position options render as mini-screen tiles (see
      // positionButtonSet) rather than text segments.
      const positions = positionButtonSet(field);
      if (positions) {
        return (
          <div className="flex flex-wrap gap-2.5">
            {positions.map(({ key, label, isRight, vertical }) => {
              const locked = isProOption(field, key);
              const selected = !locked && String(value) === String(key);
              return (
                <button
                  key={key}
                  type="button"
                  disabled={locked}
                  aria-disabled={locked || undefined}
                  onClick={locked ? undefined : () => set(key)}
                  aria-pressed={selected}
                  className={cn(
                    "relative flex w-28 flex-col items-center gap-2 rounded-xl border-2 bg-card px-3 py-2.5 text-center transition-colors",
                    locked
                      ? "cursor-not-allowed border-border opacity-60"
                      : selected
                        ? "cursor-pointer border-primary"
                        : "cursor-pointer border-border hover:border-ring",
                  )}
                >
                  {/* A filled mini-screen with the dot at the chosen corner —
                      read faster than the words, and translation-proof. The dot
                      is inset so every corner stays clearly inside the frame. */}
                  <div className="relative aspect-[4/3] w-full max-w-16 rounded-lg bg-muted">
                    <span
                      className={cn(
                        "absolute size-2 rounded-full transition-colors",
                        vertical === "top"
                          ? "top-1.5"
                          : vertical === "bottom"
                            ? "bottom-1.5"
                            : "top-1/2 -translate-y-1/2",
                        isRight ? "right-1.5" : "left-1.5",
                        selected ? "bg-foreground" : "bg-muted-foreground/50",
                      )}
                    />
                  </div>
                  <span
                    className={cn(
                      "w-full truncate text-xs font-medium",
                      selected ? "text-foreground" : "text-muted-foreground",
                    )}
                  >
                    <OptionLabel label={label} fallback={String(key)} />
                  </span>
                  {selected && (
                    // `ring-card` halos the badge so it floats above the tile
                    // corner instead of merging into the border it overlaps.
                    <span className="absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-primary text-primary-foreground ring-2 ring-card">
                      <Check className="size-3" />
                    </span>
                  )}
                  {locked && <ProBadge floating />}
                </button>
              );
            })}
          </div>
        );
      }

      const opts = optionEntries(field.options);
      // Segmented control: one soft rounded track holding pill segments, the
      // active one filled solid — the same button_set Domain For Sale and
      // Darkify render.
      //
      // The old version drew each option as its own bordered button with a gap
      // between them, which reads as several independent buttons rather than
      // one control with N states. Enclosing them in a single track is what
      // says "pick exactly one of these".
      const btnClass = (label, active) =>
        cn(
          "relative rounded-md text-sm font-medium transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
          isIconOption(label)
            ? "inline-flex size-8 items-center justify-center text-lg leading-none"
            : "px-3.5 py-1.5",
          active
            ? "bg-primary text-primary-foreground "
            : "text-muted-foreground hover:text-foreground",
        );

      const trackClass =
        "inline-flex flex-wrap gap-1 rounded-lg border border-border bg-muted p-1";

      if (!field.multiple) {
        return (
          <div className={trackClass}>
            {opts.map(([val, label]) => {
              // Pro-locked choice (e.g. Dark / Night bubble mode): shown so the
              // feature is discoverable, but inert and badged.
              const locked = isProOption(field, val);
              return (
                <button
                  key={val}
                  type="button"
                  disabled={locked}
                  aria-disabled={locked || undefined}
                  onClick={locked ? undefined : () => set(val)}
                  title={isIconOption(label) ? String(val) : undefined}
                  className={cn(
                    btnClass(label, !locked && String(value) === String(val)),
                    locked && "cursor-not-allowed opacity-60 hover:text-muted-foreground",
                  )}
                >
                  <OptionLabel label={label} fallback={String(val)} />
                  {locked && <ProBadge className="ml-2 align-middle" />}
                </button>
              );
            })}
          </div>
        );
      }

      // Multi-select toggle buttons — same look; each selected option fills.
      const current = Array.isArray(value) ? value : value ? [value] : [];
      const toggle = (val) =>
        set(
          current.includes(val)
            ? current.filter((v) => v !== val)
            : [...current, val],
        );
      return (
        <div className={trackClass}>
          {opts.map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => toggle(val)}
              title={isIconOption(label) ? String(val) : undefined}
              className={btnClass(label, current.includes(val))}
            >
              <OptionLabel label={label} fallback={String(val)} />
            </button>
          ))}
        </div>
      );
    }

    case "checkbox": {
      const opts = optionEntries(field.options);
      if (opts.length === 0) {
        return (
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <Checkbox
              checked={isTruthy(value)}
              onCheckedChange={(c) => set(c ? "1" : "0")}
            />
            {field.label || ""}
          </label>
        );
      }
      // Normalise to an array of checked keys, tolerating the legacy object form
      // ({ key: "1" }) so previously-saved values keep loading. Saved back as a
      // sequential array — the shape the frontend reads via in_array().
      const current = Array.isArray(value)
        ? value
        : value && typeof value === "object"
          ? Object.entries(value)
              .filter(([, v]) => isTruthy(v))
              .map(([k]) => k)
          : value
            ? [value]
            : [];
      const toggle = (val) =>
        set(
          current.includes(val)
            ? current.filter((v) => v !== val)
            : [...current, val],
        );
      // Responsive multi-column grid (matches better-chat-support-pro and the
      // original two-column layout) unless the field opts into an inline row.
      const cols = Number(field.columns) > 0 ? Number(field.columns) : 2;
      return (
        <div
          className={cn(
            field.inline
              ? "flex flex-wrap gap-x-6 gap-y-2.5"
              : "grid grid-cols-1 gap-x-6 gap-y-2.5 sm:grid-cols-2",
            !field.inline && cols === 3 && "sm:grid-cols-2 lg:grid-cols-3",
          )}
        >
          {opts.map(([val, label]) => {
            const locked = isProOption(field, val);
            if (locked) {
              // Reflects the true saved state (e.g. a pre-existing value from
              // when the site ran Pro) but can't be toggled — matches how the
              // other locked option types (select/button_set) behave.
              return (
                <div
                  key={val}
                  aria-disabled="true"
                  className="flex items-center gap-2 text-sm text-muted-foreground opacity-60 cursor-not-allowed select-none"
                >
                  <Checkbox checked={current.includes(val)} disabled />
                  <OptionLabel label={label} fallback={String(val)} />
                  <ProBadge />
                </div>
              );
            }
            return (
              <label
                key={val}
                className="flex items-center gap-2 text-sm text-foreground cursor-pointer"
              >
                <Checkbox
                  checked={current.includes(val)}
                  onCheckedChange={() => toggle(val)}
                />
                <OptionLabel label={label} fallback={String(val)} />
              </label>
            );
          })}
        </div>
      );
    }

    case "section_tab":
    case "tabbed":
      return (
        <SectionTabField field={field} values={values} onChange={onChange} />
      );
    case "accordion":
      return (
        <AccordionField field={field} values={values} onChange={onChange} />
      );
    case "icon":
      return <IconField value={value} onChange={set} />;
    case "date":
    case "time":
    case "datetime":
      return <DateTimeField field={field} value={value} onChange={set} />;
    case "import_export":
      return <ImportExportField />;
    case "backup":
      return <BackupField values={values} onChange={onChange} />;
    case "media":
      return <MediaField value={value} onChange={set} />;
    case "color":
    case "link_color":
      return (
        <ColorField value={value} onChange={set} defaultValue={field.default} />
      );
    case "color_group":
      return <ColorGroupField field={field} value={value} onChange={set} />;
    case "slider":
      return <SliderField field={field} value={value} onChange={set} />;
    case "image_select":
      return <ImageSelectField field={field} value={value} onChange={set} />;
    case "color_scheme_select":
      return <ColorSchemeSelectField field={field} value={value} onChange={set} />;
    case "layout_preset":
      return <LayoutPresetField field={field} value={value} onChange={set} />;
    case "link":
      return <LinkField value={value} onChange={set} />;
    case "spacing":
    case "dimensions":
      return <SpacingField field={field} value={value} onChange={set} />;
    case "column":
      return <ColumnField field={field} value={value} onChange={set} />;
    case "border":
      return <BorderField field={field} value={value} onChange={set} />;
    case "box_shadow":
      return <BoxShadowField field={field} value={value} onChange={set} />;
    case "typography":
      return <TypographyField field={field} value={value} onChange={set} />;
    case "background":
      return <BackgroundField value={value} onChange={set} />;
    case "repeater":
    case "group":
      return (
        <RepeaterField
          field={field}
          value={value}
          // The panel's values, so a row's sub-field can depend on a
          // TOP-LEVEL setting (see the merged context below).
          values={values}
          onChange={onChange}
        />
      );

    case "license":
      return <LicenseField />;

    default:
      // Structure-preserving fallback (border, box_shadow, repeater, group, …).
      if (value && typeof value === "object") {
        return <JsonField value={value} onChange={set} />;
      }
      return (
        <Input
          value={value ?? ""}
          onChange={(e) => set(e.target.value)}
          className="max-w-xl"
        />
      );
  }
}

// Field types the "Form Fields" repeater (`form_editor`) can add — matches
// `field_select`'s options in FloatingChatFields.php. Any type not in this
// list (there is none currently, but mirrors the free plugin's skip-list for
// forward compat) is left out of the variables list below, same as the free
// plugin's jQuery `getFieldInfo()` skipping recaptcha/checkbox/submit rows.
const SKIP_FORM_FIELD_TYPES = ["recaptcha", "checkbox", "submit"];

/** "Your Name" → "your_name"; same rule as `Helpers::field_label_key()`. */
const fieldLabelKey = (label) =>
  String(label ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_")
    .replace(/[^a-z0-9_]/g, "");

/**
 * The variables available to the Form Message Template field.
 *
 * `insert` is the token to drop at the caret. A conditional block instead
 * declares `wrap: [open, close]`, so selecting text and picking one surrounds
 * the selection — which is what those tokens are actually for, and halves the
 * eight START/END entries into four readable choices.
 */
function formMessageVariableGroups(field, values) {
  const rows = Array.isArray(values?.form_editor) ? values.form_editor : [];
  // `variables: "form"` is the Form Message Template, the only field whose
  // tokens include the configured Form Fields. Every other message field
  // declares "global" and gets the shared set.
  const withFormFields = field?.variables === "form";

  const fields = [
    { insert: "{form_fields}", desc: __("Every field, one per line", "chat-help") },
  ];
  // Fields are offered by label — {name}, {message} — and numbered when
  // several share one: {name_1}, {name_2}. Mirrors `Helpers::form_field_values()`,
  // which still also accepts the older {text_1} form, so it is not listed.
  const usable = rows
    .map((row, index) => ({ row, index, key: fieldLabelKey(row?.label) }))
    .filter(({ row }) => row?.field_select && !SKIP_FORM_FIELD_TYPES.includes(row.field_select));
  const labelTotals = {};
  usable.forEach(({ key }) => {
    if (key) labelTotals[key] = (labelTotals[key] || 0) + 1;
  });
  const labelSeen = {};
  usable.forEach(({ row, index, key }) => {
    let insert = `{${row.field_select}_${index + 1}}`;
    if (key) {
      labelSeen[key] = (labelSeen[key] || 0) + 1;
      insert = labelTotals[key] > 1 ? `{${key}_${labelSeen[key]}}` : `{${key}}`;
    }
    fields.push({
      insert,
      desc: row?.label || __("Field Label", "chat-help"),
    });
  });

  const extra = field?.variables_extra;
  const extraItems = extra && typeof extra === "object"
    ? Object.entries(extra).map(([insert, desc]) => ({ insert, desc: String(desc) }))
    : [];

  return [
    ...(withFormFields
      ? [{ title: __("Your form fields", "chat-help"), items: fields }]
      : []),
    // Page-specific tokens the schema declares for this field alone
    // ({cartInfo} on Cart, {orderInfo} on Thank You, …).
    ...(extraItems.length
      ? [{ title: __("This page", "chat-help"), items: extraItems }]
      : []),
    {
      title: __("Site & visitor", "chat-help"),
      items: [
        ["{siteTitle}", __("Your site's name", "chat-help")],
        ["{siteEmail}", __("Site admin email", "chat-help")],
        ["{siteURL}", __("Site home address", "chat-help")],
        ["{currentURL}", __("Page the visitor is on", "chat-help")],
        ["{currentTitle}", __("Title of that page", "chat-help")],
        ["{ip}", __("Visitor's IP address", "chat-help")],
        ["{date}", __("Date the message is sent", "chat-help")],
        ["{time}", __("Time the message is sent", "chat-help")],
      ].map(([insert, desc]) => ({ insert, desc })),
    },
    {
      title: __("WooCommerce product", "chat-help"),
      note: __("Empty unless the visitor is on a product page.", "chat-help"),
      items: [
        ["{productName}", __("Product title", "chat-help")],
        ["{productSlug}", __("Product slug", "chat-help")],
        ["{productSku}", __("SKU", "chat-help")],
        ["{productPrice}", __("Current price", "chat-help")],
        ["{productRegularPrice}", __("Regular price", "chat-help")],
        ["{productSalePrice}", __("Sale price", "chat-help")],
        ["{productStockStatus}", __("In stock or out of stock", "chat-help")],
        ["{productAttributes}", __("Options the visitor picked, with names (Color: Red)", "chat-help")],
        ["{productAttributeValues}", __("Options the visitor picked, values only (Red)", "chat-help")],
      ].map(([insert, desc]) => ({ insert, desc })),
    },
    {
      title: __("Only send this part when…", "chat-help"),
      note: __("Select text first to wrap it, or insert and type between the tags.", "chat-help"),
      items: [
        [["{PRODUCT_START}", "{PRODUCT_END}"], __("On a product page", "chat-help")],
        [["{NOT_PRODUCT_START}", "{NOT_PRODUCT_END}"], __("Not on a product page", "chat-help")],
        [["{LOGGEDIN_START}", "{LOGGEDIN_END}"], __("Visitor is logged in", "chat-help")],
        [["{NOT_LOGGEDIN_START}", "{NOT_LOGGEDIN_END}"], __("Visitor is logged out", "chat-help")],
        [["{SALE_START}", "{SALE_END}"], __("Product is on sale", "chat-help")],
        [["{NOT_SALE_START}", "{NOT_SALE_END}"], __("Product is not on sale", "chat-help")],
      ].map(([wrap, desc]) => ({ wrap, desc, insert: wrap[0] })),
    },
  ];
}

/**
 * The Form Message Template control.
 *
 * The variables live in a searchable popover rather than as a wall of chips:
 * there are twenty-odd of them, and laid out flat they took more vertical space
 * than the template being written. The user's OWN form fields stay inline —
 * there are only a few, they change with the form, and they are the ones
 * reached for most — with everything else one click away and searchable.
 *
 * The popover can also caption each token, which a bare chip cannot: reading
 * "{ip} — Visitor's IP address" beats inferring it from the name.
 */
function MessageTemplateField({ field, value, values, onChange }) {
  const areaRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const groups = formMessageVariableGroups(field, values);
  // Only the form template surfaces chips inline — its tokens are the
  // user's own fields. Everything else keeps to the single button.
  const fieldChips = field?.variables === "form" ? groups[0].items : [];

  /** Drop `text` at the caret, or wrap the selection when given a pair. */
  const apply = (item) => {
    const el = areaRef.current;
    const text = String(value ?? "");
    const start = el?.selectionStart ?? text.length;
    const end = el?.selectionEnd ?? start;
    const selected = text.slice(start, end);

    const piece = item.wrap
      ? item.wrap[0] + selected + item.wrap[1]
      : item.insert;
    onChange(text.slice(0, start) + piece + text.slice(end));

    // Caret lands after the inserted token, or after the wrapped selection.
    const caret = start + (item.wrap ? piece.length : item.insert.length);
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(caret, caret);
    });
  };

  const q = query.trim().toLowerCase();
  const filtered = groups
    .map((g) => ({
      ...g,
      items: q
        ? g.items.filter(
            (i) =>
              i.insert.toLowerCase().includes(q) ||
              String(i.desc).toLowerCase().includes(q),
          )
        : g.items,
    }))
    .filter((g) => g.items.length > 0);

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-1.5">
        {fieldChips.map((item) => (
          <button
            key={item.insert}
            type="button"
            onClick={() => apply(item)}
            title={item.desc}
            className="cursor-pointer rounded-md border border-border bg-muted px-2 py-1 font-mono text-[11px] leading-none text-muted-foreground transition-colors hover:border-ring hover:bg-accent hover:text-foreground"
          >
            {item.insert}
          </button>
        ))}

        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-input bg-card px-2 py-1 text-[11px] font-medium leading-none text-foreground transition-colors hover:bg-accent"
            >
              <Plus className="size-3" />
              {__("Insert variable", "chat-help")}
            </button>
          </PopoverTrigger>
          <PopoverContent align="start" className="w-80 p-0">
            <div className="border-b p-2">
              <Input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={__("Search variables…", "chat-help")}
                className="h-8 text-xs"
              />
            </div>
            <div className="max-h-72 overflow-y-auto p-1">
              {filtered.length === 0 && (
                <p className="m-0 px-2 py-6 text-center text-xs text-muted-foreground">
                  {__("No variable matches that.", "chat-help")}
                </p>
              )}
              {filtered.map((group) => (
                <div key={group.title} className="mb-1 last:mb-0">
                  <div className="px-2 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    {group.title}
                  </div>
                  {group.note && !q && (
                    <p className="m-0 px-2 pb-1 text-[11px] leading-snug text-muted-foreground/80">
                      {group.note}
                    </p>
                  )}
                  {group.items.map((item) => (
                    <button
                      key={item.insert + item.desc}
                      type="button"
                      onClick={() => {
                        apply(item);
                        setOpen(false);
                      }}
                      className="flex w-full cursor-pointer flex-col items-start gap-0.5 rounded-md px-2 py-1.5 text-left transition-colors hover:bg-accent"
                    >
                      <span className="font-mono text-[11px] leading-none text-foreground">
                        {item.wrap ? `${item.wrap[0]} … ${item.wrap[1]}` : item.insert}
                      </span>
                      <span className="text-[11px] leading-snug text-muted-foreground">
                        {item.desc}
                      </span>
                    </button>
                  ))}
                </div>
              ))}
            </div>
          </PopoverContent>
        </Popover>
      </div>

      <Textarea
        ref={areaRef}
        value={value ?? ""}
        placeholder={field.placeholder || ""}
        onChange={(e) => onChange(e.target.value)}
        rows={7}
        className="max-w-full font-mono text-xs"
      />
    </div>
  );
}

/* Decorative/structural field types that carry no user input — they are never
 * dimmed or badged even when they sit inside a Pro-locked section, otherwise a
 * fully-locked page (e.g. Custom Chats) would render its headings greyed out. */
const NON_INTERACTIVE_TYPES = [
  "heading",
  "subheading",
  "submessage",
  "notice",
  "ta_help",
  "preview",
  "shortcode",
  "metabox_branding",
];

/**
 * Pro-lock wrapper around a field row. A field the REST layer stamped `pro`
 * renders its real control as a read-only preview: dimmed, non-interactive,
 * `onChange` neutered, and tagged with a "PRO" badge. Container types
 * (section_tab / accordion) are passed straight through so their *inner* fields
 * lock individually rather than the whole panel going flat.
 */
function Field(props) {
  const { field } = props;
  const type = field?.type;
  const isContainer =
    type === "section_tab" || type === "accordion" || type === "backup";

  if (!field?.pro || isContainer || NON_INTERACTIVE_TYPES.includes(type)) {
    return <FieldInner {...props} />;
  }

  // Locked switchers render a disabled switch with a PRO chip beside it (see
  // the switcher row in FieldInner), so the row keeps its normal label contrast
  // and needs no dim wrapper or floating badge on top.
  if (type === "switcher") {
    return <FieldInner {...props} onChange={noopChange} />;
  }

  return (
    <div className="relative">
      <LockedControl>
        <FieldInner {...props} onChange={noopChange} />
      </LockedControl>
      <ProBadge floating />
    </div>
  );
}

function FieldInner({ field, value, values, onChange, variant, error }) {
  const { type } = field;

  // The Form Message Template field's `desc` is a static empty placeholder in
  // the PHP schema (`<div class="message_variables"></div>`), and its variable
  // list now renders as chips inside the control (see MessageTemplateField)
  // rather than as text underneath it.
  // A field with a variable picker renders its token list inside the control,
  // so the schema's own `desc` (where that list used to live) is dropped.
  const desc = field.variables ? "" : field.desc;

  if (type === "metabox_branding") {
    return <BrandingBanner field={field} />;
  }
  // Full-width containers (their own internal nav / layout), so they skip the
  // row/stacked wrappers: section tabs, accordions and the settings backup
  // toolbar. `opt-availablity` (type "tabbed") is intentionally NOT here — it
  // renders as the labelled Availability field inside the standard row layout.
  if (
    type === "section_tab" ||
    (type === "tabbed" && field.id !== "opt-availablity") ||
    type === "accordion" ||
    type === "backup"
  ) {
    return (
      <Control
        field={field}
        value={value}
        values={values}
        onChange={onChange}
      />
    );
  }
  if (type === "heading") {
    return (
      <div className="pt-2 first:pt-0">
        <h3 className="m-0 px-4 py-3 text-lg !text-gray-900 lg:px-5 lg:py-3 font-semibold uppercase tracking-wide text-muted-foreground">
          {/* `content` is trusted HTML (kept entity-encoded by the schema); render
              it so entities like &amp; resolve. `title` is decoded plain text. */}
          {field.title ? (
            field.title
          ) : (
            <span dangerouslySetInnerHTML={{ __html: field.content || "" }} />
          )}
        </h3>
      </div>
    );
  }
  if (type === "subheading") {
    return (
      <h4 className="px-2 sm:px-3 py-4 m-0 text-base font-semibold text-foreground [&_a]:font-medium [&_a]:text-primary [&_a]:underline">
        {field.title ? (
          field.title
        ) : (
          <span dangerouslySetInnerHTML={{ __html: field.content || "" }} />
        )}
      </h4>
    );
  }
  if (type === "page_hint") {
    return (
      <p className="m-0 text-sm text-muted-foreground [&_a]:cursor-pointer [&_a]:font-medium [&_a]:text-primary [&_a]:underline [&_a]:underline-offset-4">
        {field.title ? (
          field.title
        ) : (
          <span dangerouslySetInnerHTML={{ __html: field.content || "" }} />
        )}
      </p>
    );
  }
  if (type === "submessage" || type === "notice" || type === "ta_help") {
    const tone =
      field.style === "warning"
        ? "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-300"
        : field.style === "danger"
          ? "border-destructive/30 bg-destructive/5 text-destructive"
          : "border-primary/20 bg-accent text-accent-foreground";
    return (
      <div className="px-4 py-3 lg:px-5">
        <div
          className={cn(
            "flex items-start gap-2 rounded border px-3 py-2 text-sm",
            tone,
          )}
        >
          <Info className="mt-0.5 size-4 shrink-0" />
          <Html
            html={field.content}
            className="[&_a]:font-medium [&_a]:underline [&_p]:m-0"
          />
        </div>
      </div>
    );
  }
  // Decorative framework chrome handled elsewhere in the SPA.
  if (type === "preview" || type === "shortcode") {
    return null;
  }

  // Only the primary experience selector ("Choose Your Chat Experience",
  // id: chat_layout) renders full-width with its heading above the card grid.
  // Secondary presets (Agents View, Theme Style, Button Style) fall through to
  // the standard two-column row so their label sits on the left and the preset
  // cards align on the right, consistent with every other field.
  if (type === "layout_preset" && field.id === "chat_layout") {
    return (
      <div className="px-4 py-4 lg:px-5">
        {field.title && (
          <div className="mb-3">
            <FieldLabel field={field} />
          </div>
        )}
        <Control
          field={field}
          value={value}
          values={values}
          onChange={onChange}
        />
        {field.desc && (
          <Html
            html={field.desc}
            className="mt-3 text-xs text-muted-foreground [&_a]:text-primary [&_a]:underline"
          />
        )}
      </div>
    );
  }

  const labelEl = field.title && <FieldLabel field={field} />;

  // Full-width fields (e.g. the license card) ignore the two-column row grid.
  if (field.type === "license") {
    return (
      <div>
        <Control
          field={field}
          value={value}
          values={values}
          onChange={onChange}
        />
      </div>
    );
  }

  // Switch rows follow the shadcn switch-with-label pattern used across the
  // three plugins: title and description on the left, the state on the right.
  // Right-aligned reads faster down a column of settings than a control that
  // starts wherever its label ends.
  //
  // The WHOLE row toggles on click, but the text stays selectable: a click that
  // ends a drag-selection is ignored, and so are clicks on the switch itself
  // (it fires its own change) or on a link inside the description.
  // `bool` is a two-option button_set that is really an on/off (see
  // booleanButtonSet) — it renders as this same switch row, writing its own
  // option keys rather than "1"/"0".
  const boolCandidate = booleanButtonSet(field);
  // A pair with either half Pro-locked keeps the segmented control: a switch
  // has nowhere to say "this side is Pro".
  const bool =
    boolCandidate &&
    !isProOption(field, boolCandidate.onValue) &&
    !isProOption(field, boolCandidate.offValue)
      ? boolCandidate
      : null;

  // A single (option-less) checkbox is a boolean toggle in everything but the
  // control it draws, so it takes this row too — title and description on the
  // left, the control pinned right — instead of sitting in the label/value grid
  // with a bare box floating beside a 260px label column.
  const singleCheckbox =
    type === "checkbox" && optionEntries(field.options).length === 0;

  if (type === "switcher" || bool || singleCheckbox) {
    const rowOn = bool ? String(value) === bool.onValue : isTruthy(value);
    const locked = !!field.pro;
    const stateLabel = bool
      ? rowOn
        ? bool.onLabel
        : bool.offLabel
      : rowOn
        ? field.text_on || __("On", "chat-help")
        : field.text_off || __("Off", "chat-help");
    const nextValue = bool
      ? rowOn
        ? bool.offValue
        : bool.onValue
      : rowOn
        ? "0"
        : "1";
    // A checkbox states itself — a checked box beside the word "On" is the same
    // fact twice. Only the switch rows carry the status word.
    const showState = !singleCheckbox;
    // A single checkbox's `label` is the sentence that used to sit beside the
    // box. With the box moved to the row's right edge it becomes the
    // description, unless the field already supplies one.
    const checkboxLabel =
      singleCheckbox && !field.title_help ? field.label : "";
    const onRowClick = (e) => {
      if (locked) return;
      if (
        e.target.closest?.(
          '[data-slot="switch"], [data-slot="checkbox"], a, button',
        )
      )
        return;
      const sel = typeof window !== "undefined" ? window.getSelection?.() : null;
      if (sel && !sel.isCollapsed && sel.toString().length > 0) return;
      onChange(field.id, nextValue);
    };

    return (
      <div
        id={field.id || undefined}
        onClick={onRowClick}
        className={cn(
          "flex items-start justify-between gap-4",
          variant === "row" && "px-4 py-4 lg:px-5 lg:py-5",
          !locked && "cursor-pointer",
        )}
      >
        <div className="min-w-0 flex-1">
          {labelEl}
          {checkboxLabel && (
            <p className="m-0 mt-1 text-xs leading-relaxed text-muted-foreground">
              {checkboxLabel}
            </p>
          )}
          {desc && (
            <Html
              html={desc}
              className="mt-1 text-xs text-muted-foreground [&_a]:text-primary [&_a]:underline"
            />
          )}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {locked ? (
            <ProBadge />
          ) : (
            showState && (
              <span
                className={cn(
                  "text-sm font-medium",
                  rowOn ? "text-foreground" : "text-muted-foreground",
                )}
              >
                {stateLabel}
              </span>
            )
          )}
          {singleCheckbox ? (
            <Checkbox
              checked={rowOn}
              onCheckedChange={(c) => onChange(field.id, c ? "1" : "0")}
              aria-label={field.title || undefined}
            />
          ) : bool ? (
            <Switch
              checked={rowOn}
              onCheckedChange={(c) =>
                onChange(field.id, c ? bool.onValue : bool.offValue)
              }
              aria-label={stateLabel}
            />
          ) : (
            // SwitcherField takes a VALUE-only onChange (the same `set` the
            // Control dispatcher hands it), not FieldInner's (id, value)
            // signature — passing the latter made it write the new value
            // under a field named "1" and never touch the real one.
            <SwitcherField
              field={field}
              value={value}
              onChange={(v) => onChange(field.id, v)}
            />
          )}
        </div>
      </div>
    );
  }

  // Standard row: title and description across the full width, control beneath
  // — the layout Darkify and Domain For Sale use for every field that is not a
  // toggle.
  //
  // The old two-column form (a 260px label column beside the control) is gone.
  // It only ever suited short controls, and it squeezed the description into a
  // narrow column beside an editor, a repeater or an icon picker that wanted
  // the room. Toggles keep their own right-aligned row above (see the switcher
  // branch), which is the one case where the control belongs beside the label
  // rather than under it: a switch is fixed-width and its state IS the value.
  if (variant === "row") {
    return (
      <div className="grid gap-2 px-4 py-4 transition-colors lg:px-5 lg:py-5">
        {labelEl && <div className="pt-0">{labelEl}</div>}
        <div className="min-w-0">
          <Control
            field={field}
            value={value}
            values={values}
            onChange={onChange}
          />
          {/* A validation message belongs to the control above it, not to the
              bottom of the form. */}
          {error && (
            <p className="mt-2 mb-0 text-sm text-destructive">{error}</p>
          )}
          {desc && (
            <Html
              html={desc}
              className="mt-3 text-xs text-muted-foreground [&_a]:text-primary [&_a]:underline"
            />
          )}
        </div>
      </div>
    );
  }

  // Stacked layout (default — settings, choose-template).
  return (
    <div className="grid gap-1.5">
      {labelEl && (
        <Label className="text-sm font-medium text-foreground">{labelEl}</Label>
      )}
      <div className="pt-0.5">
        <Control
          field={field}
          value={value}
          values={values}
          onChange={onChange}
        />
      </div>
      {desc && (
        <Html
          html={desc}
          className="text-xs text-muted-foreground [&_a]:text-primary [&_a]:underline"
        />
      )}
    </div>
  );
}

// A field whose *entire* dependency is "chat_layout is off" exists only to
// explain the disabled state (e.g. the "By 'Disable Chat' option selected…"
// notice) — it stays visible alongside the picker itself when everything
// else in the General tab is hidden below.
function dependsExclusivelyOnDisabledChat(dependency) {
  if (!Array.isArray(dependency) || !dependency.length) return false;
  const conds = Array.isArray(dependency[0]) ? dependency : [dependency];
  return conds.every(
    (c) =>
      Array.isArray(c) &&
      String(c[0]).trim() === "chat_layout" &&
      ["==", "any"].includes(String(c[1] ?? "==").trim()) &&
      String(c[2] ?? "")
        .split(",")
        .map((s) => s.trim())
        .includes("off"),
  );
}

/**
 * Renders a list of framework fields against a values map.
 * `values` is the full object for the active blob (needed for dependency rules).
 * `variant`: "stacked" (default) or "row" (two-column settings row).
 */
export default function FieldRenderer({
  fields = [],
  values = {},
  onChange,
  variant = "stacked",
  // `card` splits the field list on its `heading` fields and gives each run of
  // fields its own bordered white box, with the heading lifted out above it as
  // a small caption on the page background. Opt-in (SettingsPage), because a
  // host that already renders its fields inside a white card — WidgetEditor,
  // an accordion body, a section_tab's own content column — would otherwise
  // draw boxes on top of a box.
  card = false,
  // Optional `{ [fieldId]: message }` from the host, rendered under the field
  // it names. Validation lives with whoever owns the submit, so this is the
  // channel for showing its result in place.
  errors = {},
}) {
  // The "Choose Your Chat Experience" picker (id `chat_layout`) only ever
  // lives at the top of the General tab's own field list — so this only
  // triggers for that list, not other tabs (Header & Footer/Button/Style
  // already hide themselves entirely via their own tab-level `dependency`
  // when disabled) or unrelated panels (e.g. Backup). Everything below the
  // picker in that same list collapses to just the picker (plus any purely
  // explanatory "disabled" notice) the moment "Disable Chat" is selected —
  // existing values for the hidden fields are left untouched, only the UI
  // is hidden, so switching back to any other layout restores them exactly
  // as they were.
  const hasChatLayoutField = fields.some((f) => f.id === "chat_layout");
  const chatDisabled = hasChatLayoutField && values.chat_layout === "off";

  const visible = fields
    .filter((f) => isVisible(f.dependency, values))
    .filter(
      (f) =>
        !chatDisabled ||
        f.id === "chat_layout" ||
        dependsExclusivelyOnDisabledChat(f.dependency),
    );

  // Never render truly blank: if a section has fields but they're all hidden by
  // dependencies for the current configuration, show a small empty state.
  if (fields.length > 0 && visible.length === 0) {
    return (
      <div className="px-4 py-10 text-center text-sm text-muted-foreground lg:px-5">
        {__(
          "No settings available for the current selection.",
          "chat-help",
        )}
      </div>
    );
  }

  const renderField = (field, i) => {
    const key = field.id || `${field.type}-${i}`;
    return (
      <Field
        key={key}
        field={field}
        value={field.id ? values[field.id] : undefined}
        values={values}
        onChange={onChange}
        variant={variant}
        error={field.id ? errors[field.id] : undefined}
      />
    );
  };

  if (variant === "row" && card) {
    // Split on every `heading` — the schema's own section markers ("Availability",
    // "Positioning", "Box Header"). A heading always opens its chunk, so the run
    // of fields under it becomes one box and the heading sits above it. Fields
    // ahead of the first heading form a leading chunk of their own. A panel with
    // no headings is a single chunk, so this is a no-op there.
    const chunks = [];
    let current = [];
    visible.forEach((field) => {
      const startsChunk = field.type === "heading" || field.type === "page_hint";
      if (startsChunk && current.length) {
        chunks.push(current);
        current = [];
      }
      current.push(field);
    });
    if (current.length) chunks.push(current);

    // Fields that bring their own card (the license panel). Wrapping them would
    // draw a card inside a card.
    const SELF_CARDED = new Set(["license", "import_export"]);

    return (
      <div className="flex flex-col gap-7">
        {chunks.map((chunkFields, ci) => {
          const lead = chunkFields[0];
          // A leading `heading` is a group's caption; a leading `page_hint` is
          // the section's intro line. Either sits on the page background above
          // the card rather than inside it.
          const lifted =
            lead && (lead.type === "heading" || lead.type === "page_hint")
              ? lead
              : null;
          const body = lifted ? chunkFields.slice(1) : chunkFields;
          const bare =
            body.length > 0 && body.every((f) => SELF_CARDED.has(f.type));
          // A group whose every field is hidden by a dependency would otherwise
          // leave its caption floating over nothing. The heading exists to name
          // a box; with no box there is nothing to name.
          if (body.length === 0) return null;
          return (
            <div key={ci}>
              {/* Rendered here rather than through `Field`: the heading is now
                  a caption ON the page background, flush with the box's outer
                  edge — not a padded first row INSIDE it, which is what the
                  `heading` case still renders for every uncarded host. */}
              {lifted &&
                (lifted.type === "page_hint" ? (
                  <div className="pb-2.5">{renderField(lifted)}</div>
                ) : (
                  <h3 className="m-0 pb-2.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    {lifted.title ? (
                      lifted.title
                    ) : (
                      <span
                        dangerouslySetInnerHTML={{ __html: lifted.content || "" }}
                      />
                    )}
                  </h3>
                ))}
              {body.length > 0 &&
                (bare ? (
                  <div className="flex flex-col gap-7">{body.map(renderField)}</div>
                ) : (
                  <div className="flex flex-col divide-y divide-border/60 overflow-hidden rounded-xl border border-border bg-card">
                    {body.map(renderField)}
                  </div>
                ))}
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div
      className={cn(
        variant === "row"
          ? "flex flex-col divide-y divide-border/60"
          : "flex flex-col gap-6",
      )}
    >
      {visible.map(renderField)}
    </div>
  );
}
