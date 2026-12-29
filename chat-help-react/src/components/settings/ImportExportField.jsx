import { useRef, useState } from "react";
import { Download, Loader2, Upload, UploadCloud } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useToast } from "@/hooks/use-toast";
import { cn, restUrl, safeJson } from "@/lib/utils";
import { __, sprintf } from "@/lib/i18n";

const cfg = window.chatHelpAdmin || {};

/* What one export can carry. "All" is the default: a move to another site
   almost always means everything, and picking a part is the exception. */
const SCOPES = [
  { key: "all", label: __("All", "chat-help"), desc: __("Export the Global Chat, Custom Chats, Leads, WooCommerce and plugin settings together in one file.", "chat-help") },
  { key: "global", label: __("Global Chat", "chat-help"), desc: __("Export the Global Chat settings.", "chat-help") },
  { key: "chats", label: __("Custom Chats", "chat-help"), desc: __("Export every custom chat in one file.", "chat-help") },
  { key: "leads", label: __("Leads", "chat-help"), desc: __("Export every collected lead in one file.", "chat-help") },
  { key: "woocommerce", label: __("WooCommerce", "chat-help"), desc: __("Export the WooCommerce button settings.", "chat-help") },
  { key: "settings", label: __("Settings", "chat-help"), desc: __("Export all plugin settings in one file.", "chat-help") },
];

const FORMATS = ["CSV", "XML", "JSON"];

/** Extension → the format the server should parse the file as. */
function formatOf(name = "") {
  const ext = name.split(".").pop()?.toLowerCase();
  return ["csv", "xml", "json"].includes(ext) ? ext : "";
}

export default function ImportExportField() {
  const { toast } = useToast();
  const [tab, setTab] = useState("export");
  const [scope, setScope] = useState("all");
  const [format, setFormat] = useState("json");
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef(null);

  const runExport = () => {
    setExporting(true);
    fetch(restUrl(cfg.restUrl, "/tools/export"), {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-WP-Nonce": cfg.nonce },
      body: JSON.stringify({ scope, format }),
    })
      .then(async (r) => {
        const d = await safeJson(r);
        if (!r.ok) throw new Error(d?.message || "");
        return d;
      })
      .then((d) => {
        // Written from the response rather than opened as a URL: the export
        // goes through the same authenticated fetch as everything else.
        const blob = new Blob([d.content], { type: d.mime });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = d.filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        toast({
          title: __("Export ready", "chat-help"),
          description: sprintf(__("%s downloaded.", "chat-help"), d.filename),
        });
      })
      .catch((e) =>
        toast({
          title: __("Export failed", "chat-help"),
          description: e.message || __("The export could not be created.", "chat-help"),
          variant: "destructive",
        }),
      )
      .finally(() => setExporting(false));
  };

  const runImport = async (file) => {
    if (!file) return;
    const fmt = formatOf(file.name);
    if (!fmt) {
      toast({
        title: __("Import failed", "chat-help"),
        description: __("Choose a .json, .csv or .xml file exported from ChatHelp.", "chat-help"),
        variant: "destructive",
      });
      return;
    }

    setImporting(true);
    try {
      const content = await file.text();
      const res = await fetch(restUrl(cfg.restUrl, "/tools/import"), {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-WP-Nonce": cfg.nonce },
        body: JSON.stringify({ content, format: fmt }),
      });
      const d = await safeJson(res);
      if (!res.ok) throw new Error(d?.message || "");

      const parts = Object.entries(d.imported || {}).map(
        ([k, n]) => `${SCOPES.find((s) => s.key === k)?.label || k}: ${n}`,
      );
      toast({
        title: __("Import complete", "chat-help"),
        description: parts.join(" · "),
      });
      // Settings and chats are read into memory when a screen mounts, so what
      // is on screen is now stale — including this page's own values.
      setTimeout(() => window.location.reload(), 1200);
    } catch (e) {
      toast({
        title: __("Import failed", "chat-help"),
        description: e.message || __("This file could not be imported.", "chat-help"),
        variant: "destructive",
      });
    } finally {
      setImporting(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const TabButton = ({ id, icon, children }) => {
    const active = tab === id;
    return (
      <button
        type="button"
        role="tab"
        aria-selected={active}
        onClick={() => setTab(id)}
        className={cn(
          "-mb-px inline-flex cursor-pointer items-center gap-2 border-b-2 bg-transparent px-1 py-3 text-sm font-medium transition-colors",
          active
            ? "border-primary text-primary"
            : "border-transparent text-muted-foreground hover:text-foreground",
        )}
      >
        {icon}
        {children}
      </button>
    );
  };

  return (
    // The panel draws its own card: `import_export` is one of FieldRenderer's
    // self-carded types, so the settings page renders it bare rather than
    // wrapping it (which is what would put a card inside a card). The intro
    // line sits above it, on the page background, like a `page_hint`.
    <div>
      <p className="m-0 pb-2.5 text-sm text-muted-foreground">
        {__(
          "Move your chats, leads and settings between sites, or keep a backup of them.",
          "chat-help",
        )}
      </p>

      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <div role="tablist" className="flex items-center gap-6 border-b px-4 lg:px-5">
          <TabButton id="export" icon={<Upload className="size-4" />}>
            {__("Export", "chat-help")}
          </TabButton>
          <TabButton id="import" icon={<Download className="size-4" />}>
            {__("Import", "chat-help")}
          </TabButton>
        </div>

        {tab === "export" ? (
          <div className="px-4 py-5 lg:px-5">
            <RadioGroup value={scope} onValueChange={setScope} className="gap-5">
              {SCOPES.map((s) => (
                <div key={s.key} className="flex items-start gap-3">
                  <RadioGroupItem
                    value={s.key}
                    id={`chp-ie-${s.key}`}
                    className="mt-0.5"
                  />
                  <label htmlFor={`chp-ie-${s.key}`} className="cursor-pointer">
                    <span className="block text-sm font-semibold text-foreground">
                      {s.label}
                    </span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">
                      {s.desc}
                    </span>
                  </label>
                </div>
              ))}
            </RadioGroup>

            <div className="mt-6">
              <Label className="mb-2 block text-sm font-semibold text-foreground">
                {__("File format", "chat-help")}
              </Label>
              <div className="inline-flex items-center rounded-md bg-muted p-1">
                {FORMATS.map((f) => {
                  const value = f.toLowerCase();
                  const active = format === value;
                  return (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setFormat(value)}
                      aria-pressed={active}
                      className={cn(
                        "cursor-pointer rounded px-4 py-1.5 text-sm font-medium transition",
                        active
                          ? "bg-primary text-primary-foreground"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {f}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-6">
              <Button onClick={runExport} disabled={exporting}>
                {exporting ? <Loader2 className="animate-spin" /> : <Upload />}
                {exporting
                  ? __("Exporting…", "chat-help")
                  : __("Export", "chat-help")}
              </Button>
            </div>
          </div>
        ) : (
          <div className="px-4 py-5 lg:px-5">
            <div
              role="button"
              tabIndex={0}
              onClick={() => !importing && inputRef.current?.click()}
              onKeyDown={(e) => {
                if ((e.key === "Enter" || e.key === " ") && !importing) {
                  e.preventDefault();
                  inputRef.current?.click();
                }
              }}
              onDragOver={(e) => {
                e.preventDefault();
                if (!importing) setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                if (!importing) runImport(e.dataTransfer.files?.[0]);
              }}
              className={cn(
                "flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed px-6 py-10 text-center outline-none transition-colors",
                importing ? "cursor-wait" : "cursor-pointer",
                dragOver
                  ? "border-primary bg-primary/5"
                  : "border-border bg-muted/30 hover:border-primary/60 hover:bg-muted/50",
              )}
            >
              <span className="inline-flex size-11 items-center justify-center rounded-full bg-primary/10 text-primary">
                {importing ? (
                  <Loader2 className="size-5 animate-spin" />
                ) : (
                  <UploadCloud className="size-5" />
                )}
              </span>
              <span className="text-sm font-medium text-foreground">
                {importing
                  ? __("Importing…", "chat-help")
                  : __("Drop a ChatHelp export here, or click to choose", "chat-help")}
              </span>
              <span className="text-xs text-muted-foreground">
                {__(".json, .csv or .xml", "chat-help")}
              </span>
              <input
                ref={inputRef}
                type="file"
                accept=".json,.csv,.xml,application/json,text/csv,application/xml,text/xml"
                className="hidden"
                onChange={(e) => runImport(e.target.files?.[0])}
              />
            </div>

            {/* Said plainly, because it cannot be undone from here: an import
                replaces the settings it carries, and adds the chats and leads
                it carries to whatever the site already has. */}
            <p className="mt-4 mb-0 text-xs leading-relaxed text-muted-foreground">
              {__(
                "Settings in the file replace the ones on this site. Chats and leads are added alongside the existing ones — nothing is deleted.",
                "chat-help",
              )}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
