import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Search,
  Pencil,
  CopyPlus,
  Trash2,
  RotateCcw,
  MoreHorizontal,
  ArrowLeft,
  ArrowRight,
  List,
  LayoutGrid,
  Download,
  Upload,
  CalendarIcon,
  Plus,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Layers,
  Loader2,
  UploadCloud,
} from "lucide-react";
import { format } from "date-fns";

import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import AddChatDialog from "@/components/AddChatDialog";
import AssignmentCell from "@/components/AssignmentCell";
import { usePublishHeaderButtons } from "@/components/header-actions";
import { useToast } from "@/hooks/use-toast";
import { cn, parseDateStr, formatDateStr, safeJson, restUrl } from "@/lib/utils";
import { __, sprintf } from "@/lib/i18n";

const cfg = window.chatHelpAdmin || {};

const STATUS_FILTERS = [
  { key: "all", label: __("All", "chat-help") },
  { key: "publish", label: __("Published", "chat-help") },
  { key: "draft", label: __("Draft", "chat-help") },
  { key: "trash", label: __("Trash", "chat-help") },
];

function StatusPill({ status }) {
  const map = {
    publish: "bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-400",
    draft: "bg-muted text-muted-foreground",
    pending: "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400",
    private: "bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-400",
    trash: "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-400",
  };
  const label =
    status === "publish"
      ? __("Published", "chat-help")
      : status.charAt(0).toUpperCase() + status.slice(1);
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-3 py-1 text-xs font-medium",
        map[status] || "bg-muted text-muted-foreground",
      )}
    >
      {label}
    </span>
  );
}

function Thumb({ className }) {
  return (
    <div
      className={cn(
        "flex shrink-0 items-center justify-center overflow-hidden rounded-md bg-accent text-primary",
        className,
      )}
    >
      <Layers className="size-5" />
    </div>
  );
}

/** Skeleton loading state mirroring the table so the page keeps its shape. */
function ListSkeleton({ rows = 8 }) {
  return (
    <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b bg-muted/40">
              <th className="w-12 px-5 py-3.5"><Skeleton className="size-4" /></th>
              <th className="px-5 py-3.5 text-left"><Skeleton className="h-3 w-16" /></th>
              <th className="px-5 py-3.5 text-left"><Skeleton className="h-3 w-16" /></th>
              <th className="px-5 py-3.5 text-left"><Skeleton className="h-3 w-14" /></th>
              <th className="px-5 py-3.5 text-left"><Skeleton className="h-3 w-20" /></th>
              <th className="px-5 py-3.5 text-left"><Skeleton className="h-3 w-14" /></th>
              <th className="px-5 py-3.5"><Skeleton className="ml-auto h-3 w-12" /></th>
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: rows }).map((_, i) => (
              <tr key={i} className="border-b last:border-0">
                <td className="px-5 py-4 align-middle"><Skeleton className="size-4" /></td>
                <td className="px-5 py-4 align-middle">
                  <div className="flex items-center gap-3">
                    <Skeleton className="h-11 w-[72px] rounded-md" />
                    <Skeleton className="h-4 w-40" />
                  </div>
                </td>
                <td className="px-5 py-4 align-middle">
                  <Skeleton className="h-5 w-24 rounded-md" />
                </td>
                <td className="px-5 py-4 align-middle">
                  <Skeleton className="h-5 w-28 rounded-md" />
                </td>
                <td className="px-5 py-4 align-middle">
                  <Skeleton className="h-5 w-16 rounded-full" />
                </td>
                <td className="px-5 py-4 align-middle">
                  <Skeleton className="h-3 w-20" />
                </td>
                <td className="px-5 py-4 align-middle">
                  <div className="flex items-center justify-end gap-2">
                    <Skeleton className="size-8 rounded-md" />
                    <Skeleton className="size-8 rounded-md" />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
    </div>
  );
}

/** JSON Import dialog — drag & drop / browse a previously exported layouts file. */
function ImportDialog({ open, onOpenChange, onImported }) {
  const { toast } = useToast();
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  const handleFile = async (file) => {
    if (!file) return;
    if (!/\.json$/i.test(file.name) && file.type !== "application/json") {
      toast({
        title: __("Import failed", "chat-help"),
        description: __("Please choose a .json export file.", "chat-help"),
        variant: "destructive",
      });
      return;
    }
    setBusy(true);
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      const items = Array.isArray(data) ? data : data.items;
      if (!Array.isArray(items) || items.length === 0) throw new Error("empty");
      const res = await fetch(restUrl(cfg.restUrl, "/widgets/import"), {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-WP-Nonce": cfg.nonce },
        body: JSON.stringify({ items }),
      });
      if (!res.ok) throw new Error("request");
      const out = await safeJson(res);
      toast({
        title: __("Imported", "chat-help"),
        description: sprintf(
          __("%d chat(s) imported successfully.", "chat-help"),
          out?.imported ?? items.length,
        ),
      });
      onImported();
      onOpenChange(false);
    } catch {
      toast({
        title: __("Import failed", "chat-help"),
        description: __("The selected file is not a valid chats export.", "chat-help"),
        variant: "destructive",
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !busy && onOpenChange(o)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{__("Import Chats", "chat-help")}</DialogTitle>
          <DialogDescription>
            {__("Upload a JSON file exported from Custom Chats to add them here.", "chat-help")}
          </DialogDescription>
        </DialogHeader>
        <div
          role="button"
          tabIndex={0}
          onClick={() => !busy && inputRef.current?.click()}
          onKeyDown={(e) => {
            if ((e.key === "Enter" || e.key === " ") && !busy) {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          onDragOver={(e) => { e.preventDefault(); if (!busy) setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            if (!busy) handleFile(e.dataTransfer.files?.[0]);
          }}
          className={cn(
            "flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed px-6 py-8 text-center outline-none transition-colors",
            busy ? "cursor-wait" : "cursor-pointer",
            dragOver
              ? "border-primary bg-primary/5"
              : "border-border bg-muted/30 hover:border-primary/60 hover:bg-muted/50",
          )}
        >
          <span className="inline-flex size-11 items-center justify-center rounded-full bg-primary/10 text-primary">
            {busy ? <Loader2 className="size-5 animate-spin" /> : <UploadCloud className="size-5" />}
          </span>
          <p className="m-0 text-sm font-medium text-foreground">
            {busy
              ? __("Importing…", "chat-help")
              : __("Drag & drop your export file", "chat-help")}
          </p>
          {!busy && (
            <p className="m-0 text-xs text-muted-foreground">
              {__("or ", "chat-help")}
              <span className="font-medium text-primary">{__("click to browse", "chat-help")}</span>
              {" "}— {__("JSON files only", "chat-help")}
            </p>
          )}
          <input
            ref={inputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => { handleFile(e.target.files?.[0]); e.target.value = ""; }}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function WidgetsList() {
  const { toast } = useToast();

  const [items, setItems] = useState([]);
  const [counts, setCounts] = useState({ all: 0, publish: 0, draft: 0, trash: 0 });
  const [loading, setLoading] = useState(true);
  const hasLoaded = useRef(false);

  const [status, setStatus] = useState("all");
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [selected, setSelected] = useState([]);
  const [bulkAction, setBulkAction] = useState("");
  const [confirm, setConfirm] = useState(null);
  const [busy, setBusy] = useState(false);
  const [view, setView] = useState("list");
  const [sortBy, setSortBy] = useState("date");
  const [sortOrder, setSortOrder] = useState("desc");
  const [dateStart, setDateStart] = useState("");
  const [dateEnd, setDateEnd] = useState("");
  const [importOpen, setImportOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(search), 350);
    return () => clearTimeout(t);
  }, [search]);

  const load = () => {
    setLoading(true);
    fetch(restUrl(cfg.restUrl, "/widgets", { status }), {
      headers: { "X-WP-Nonce": cfg.nonce },
    })
      .then((r) => {
        if (!r.ok) throw new Error();
        return r.json();
      })
      .then((d) => {
        setItems(d.items || []);
        setCounts(d.counts || counts);
        setSelected([]);
        setBulkAction("");
        hasLoaded.current = true;
      })
      .catch(() =>
        toast({
          title: __("Error", "chat-help"),
          description: __("Failed to load chats.", "chat-help"),
          variant: "destructive",
        }),
      )
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  // Client-side search / date-range / sort (the layouts list is small).
  const filtered = useMemo(() => {
    let list = items;
    const q = debounced.trim().toLowerCase();
    if (q) list = list.filter((i) => (i.title || "").toLowerCase().includes(q));
    if (dateStart) list = list.filter((i) => i.date_raw >= dateStart);
    if (dateEnd) list = list.filter((i) => i.date_raw <= dateEnd);
    const dir = sortOrder === "asc" ? 1 : -1;
    return [...list].sort((a, b) => {
      if (sortBy === "title") return (a.title || "").localeCompare(b.title || "") * dir;
      if (sortBy === "layout")
        return (a.layout_label || "").localeCompare(b.layout_label || "") * dir;
      const av = a.date_raw || "";
      const bv = b.date_raw || "";
      return (av < bv ? -1 : av > bv ? 1 : 0) * dir;
    });
  }, [items, debounced, dateStart, dateEnd, sortBy, sortOrder]);

  const total = filtered.length;
  const pages = Math.max(1, Math.ceil(total / perPage));
  const safePage = Math.min(page, pages);
  const pageItems = filtered.slice((safePage - 1) * perPage, (safePage - 1) * perPage + perPage);

  useEffect(() => setPage(1), [status, debounced, perPage, dateStart, dateEnd, sortBy, sortOrder]);

  const allChecked = pageItems.length > 0 && pageItems.every((i) => selected.includes(i.id));
  const toggleAll = () =>
    setSelected(allChecked ? [] : pageItems.map((i) => i.id));
  const toggleOne = (id) =>
    setSelected((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  const runAction = (action, ids) => {
    if (!action || ids.length === 0) return;
    setBusy(true);
    fetch(restUrl(cfg.restUrl, "/widgets/bulk"), {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-WP-Nonce": cfg.nonce },
      body: JSON.stringify({ action, ids }),
    })
      .then((r) => {
        if (!r.ok) throw new Error(`Request failed with status ${r.status}`);
        return r.json();
      })
      .then(() => {
        const label = {
          trash: __("moved to trash", "chat-help"),
          restore: __("restored", "chat-help"),
          delete: __("permanently deleted", "chat-help"),
          publish: __("published", "chat-help"),
          draft: __("moved to draft", "chat-help"),
          duplicate: __("duplicated", "chat-help"),
        }[action] || __("updated", "chat-help");
        toast({
          title: __("Success", "chat-help"),
          description: sprintf(__("%1$d chat(s) %2$s", "chat-help"), ids.length, label),
        });
        setConfirm(null);
        setBulkAction("");
        load();
      })
      .catch((err) => {
        toast({
          title: __("Error", "chat-help"),
          description: err.message || __("Action failed. Please try again.", "chat-help"),
          variant: "destructive",
        });
      })
      .finally(() => setBusy(false));
  };

  const applyBulk = () => {
    if (!bulkAction) {
      toast({ title: __("Warning", "chat-help"), description: __("Please select an action", "chat-help") });
      return;
    }
    if (selected.length === 0) {
      toast({ title: __("Warning", "chat-help"), description: __("Please select at least one chat", "chat-help") });
      return;
    }
    if (bulkAction === "delete") setConfirm({ action: "delete", ids: selected });
    else runAction(bulkAction, selected);
  };

  const exportLayouts = async () => {
    setExporting(true);
    try {
      const q = selected.length > 0 ? { ids: selected.join(",") } : null;
      const res = await fetch(restUrl(cfg.restUrl, "/widgets/export", q), {
        headers: { "X-WP-Nonce": cfg.nonce },
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "chat-layouts.json";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast({
        title: __("Exported", "chat-help"),
        description: sprintf(
          __("%d chat(s) exported.", "chat-help"),
          (data.items || []).length,
        ),
      });
    } catch {
      toast({
        title: __("Error", "chat-help"),
        description: __("Failed to export chats.", "chat-help"),
        variant: "destructive",
      });
    } finally {
      setExporting(false);
    }
  };

  const bulkOptions =
    status === "trash"
      ? [
          { value: "restore", label: __("Restore", "chat-help") },
          { value: "delete", label: __("Delete permanently", "chat-help") },
        ]
      : [
          { value: "trash", label: __("Move To Trash", "chat-help") },
          { value: "delete", label: __("Delete Permanently", "chat-help") },
          { value: "publish", label: __("Publish", "chat-help") },
          { value: "draft", label: __("Draft", "chat-help") },
          { value: "duplicate", label: __("Duplicate", "chat-help") },
        ];

  const toggleSort = (col) => {
    if (sortBy === col) setSortOrder((o) => (o === "asc" ? "desc" : "asc"));
    else {
      setSortBy(col);
      setSortOrder(col === "title" ? "asc" : "desc");
    }
  };

  const SortIcon = ({ col }) => {
    if (sortBy !== col) return <ArrowUpDown className="size-3.5 opacity-40" />;
    return sortOrder === "asc" ? <ArrowUp className="size-3.5" /> : <ArrowDown className="size-3.5" />;
  };

  const fromN = total === 0 ? 0 : (safePage - 1) * perPage + 1;
  const toN = (safePage - 1) * perPage + pageItems.length;

  const RowActions = ({ item }) => (
    <div className="flex items-center justify-end gap-2">
      {item.status !== "trash" && (
        <Button asChild size="icon" variant="outline" title={__("Edit", "chat-help")}>
          <Link to={`/widgets/${item.id}`}><Pencil /></Link>
        </Button>
      )}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button size="icon" variant="outline" title={__("More", "chat-help")}>
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {item.status === "trash" ? (
            <>
              <DropdownMenuItem onClick={() => runAction("restore", [item.id])}>
                <RotateCcw /> {__("Restore", "chat-help")}
              </DropdownMenuItem>
              <DropdownMenuItem
                variant="destructive"
                onClick={() => setConfirm({ action: "delete", ids: [item.id] })}
              >
                <Trash2 /> {__("Delete permanently", "chat-help")}
              </DropdownMenuItem>
            </>
          ) : (
            <>
              <DropdownMenuItem asChild>
                <Link to={`/widgets/${item.id}`}><Pencil /> {__("Edit", "chat-help")}</Link>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => runAction("duplicate", [item.id])}>
                <CopyPlus /> {__("Duplicate", "chat-help")}
              </DropdownMenuItem>
              <DropdownMenuItem variant="destructive" onClick={() => runAction("trash", [item.id])}>
                <Trash2 /> {__("Move to Trash", "chat-help")}
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );

  const hasFilters = status !== "all" || dateStart || dateEnd;

  // Draft and Trash are only worth a tab once something is in them — otherwise
  // the toolbar opens offering two ways to see nothing. The status in force
  // stays visible even when it empties out, so the tab a visitor is standing
  // on cannot disappear from under them (emptying the trash, say).
  const visibleStatusFilters = STATUS_FILTERS.filter(
    (f) => f.key === "all" || f.key === "publish" || status === f.key || (counts[f.key] ?? 0) > 0,
  );

  // First run: no live chat exists and no filter/search is narrowing the list.
  // Showing the toolbar + an empty table here is noise, so the whole list
  // collapses into a single onboarding card. Trashed chats do not count as
  // content, but the card links to the trash so it stays reachable.
  const trashCount = counts.trash ?? 0;
  const isFirstRun =
    hasLoaded.current &&
    !loading &&
    items.length === 0 &&
    (counts.all ?? 0) === 0 &&
    !hasFilters &&
    !debounced.trim();

  // "Custom Chats" was already the active sub-tab directly above the heading,
  // so the page's title bar only repeated it. The heading goes and Add Chat
  // moves up into that row — except on the first-run card, which offers its
  // own Add/Import pair and would otherwise show two Add buttons.
  usePublishHeaderButtons({
    active: !isFirstRun,
    buttons: [
      {
        key: "add",
        label: __("Add Chat", "chat-help"),
        Icon: Plus,
        onClick: () => setAddOpen(true),
      },
    ],
  });

  if (isFirstRun) {
    return (
      <div className="mx-auto w-full max-w-[1350px] px-4 pt-4 pb-14 sm:px-6 sm:pt-6 min-[1920px]:max-w-[1600px]">
        <Card className="rounded-xl border-border px-6 py-16 text-center shadow-none">
          <h2 className="m-0 text-xl font-semibold text-foreground">
            {__("No custom chats yet", "chat-help")}
          </h2>
          <p className="mx-auto mt-2 mb-0 max-w-xl text-base text-muted-foreground">
            {__(
              "Custom chats let you show a different chat widget on specific pages, posts or products.",
              "chat-help",
            )}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Button onClick={() => setAddOpen(true)}>
              <Plus /> {__("Add New Chat", "chat-help")}
            </Button>
            <Button variant="outline" onClick={() => setImportOpen(true)}>
              <UploadCloud /> {__("Import a chat", "chat-help")}
            </Button>
          </div>
          {trashCount > 0 && (
            <button
              type="button"
              onClick={() => setStatus("trash")}
              className="mx-auto mt-6 cursor-pointer border-0 bg-transparent p-0 text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground"
            >
              {sprintf(__("View trash (%d)", "chat-help"), trashCount)}
            </button>
          )}
        </Card>

        <ImportDialog open={importOpen} onOpenChange={setImportOpen} onImported={load} />
      <AddChatDialog open={addOpen} onOpenChange={setAddOpen} />
        <AddChatDialog open={addOpen} onOpenChange={setAddOpen} />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[1350px] px-4 pt-4 pb-14 sm:px-6 sm:pt-6 min-[1920px]:max-w-[1600px]">
      {/* Toolbar, bulk actions and list share one card: they are one control
          surface, and splitting them left a strip of page showing between the
          filters and the rows they filter. */}
      <Card className="gap-0 overflow-hidden rounded-xl border-border p-0 shadow-none">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3">
          <div className="flex flex-wrap items-center gap-2">
            {/* Status tabs. A dropdown hid how the chats were split until it
                was opened; there are only ever four statuses, so they all show
                at once and the one in force is visible without a click. */}
            <div
              role="tablist"
              aria-label={__("Status", "chat-help")}
              className="inline-flex items-center gap-1"
            >
              {visibleStatusFilters.map((f) => {
                const active = status === f.key;
                return (
                  <button
                    key={f.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setStatus(f.key)}
                    className={cn(
                      "inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-sm font-medium transition cursor-pointer",
                      active
                        ? "bg-muted text-foreground"
                        : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                    )}
                  >
                    {f.label}
                    <span className={cn("text-xs", active ? "text-muted-foreground" : "text-muted-foreground/70")}>
                      ({counts[f.key] ?? 0})
                    </span>
                  </button>
                );
              })}
            </div>

            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "justify-start text-left font-normal",
                    !dateStart && !dateEnd && "text-muted-foreground",
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {dateStart && dateEnd
                    ? `${format(parseDateStr(dateStart), "LLL d, y")} - ${format(parseDateStr(dateEnd), "LLL d, y")}`
                    : dateStart
                      ? format(parseDateStr(dateStart), "LLL d, y")
                      : __("Pick a date range", "chat-help")}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="range"
                  selected={{ from: parseDateStr(dateStart), to: parseDateStr(dateEnd) }}
                  onSelect={(range) => {
                    setDateStart(range?.from ? formatDateStr(range.from) : "");
                    setDateEnd(range?.to ? formatDateStr(range.to) : "");
                  }}
                  numberOfMonths={2}
                  defaultMonth={parseDateStr(dateStart)}
                />
                {(dateStart || dateEnd) && (
                  <div className="flex justify-end border-t p-2">
                    <Button variant="ghost" size="sm" onClick={() => { setDateStart(""); setDateEnd(""); }}>
                      {__("Clear", "chat-help")}
                    </Button>
                  </div>
                )}
              </PopoverContent>
            </Popover>

            {hasFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => { setStatus("all"); setDateStart(""); setDateEnd(""); }}
              >
                {__("Reset", "chat-help")}
              </Button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute !left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                placeholder={__("Search chat by name", "chat-help")}
                className="w-full appearance-none !pl-9 sm:w-64 [&::-webkit-search-cancel-button]:appearance-none"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div className="inline-flex items-center rounded-md border p-0.5">
              <button
                type="button"
                onClick={() => setView("list")}
                title={__("List view", "chat-help")}
                className={cn(
                  "flex size-7 items-center justify-center rounded-md transition cursor-pointer",
                  view === "list" ? "bg-primary/10 text-primary" : "text-muted-foreground hover:text-foreground",
                )}
              >
                <List className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => setView("grid")}
                title={__("Grid view", "chat-help")}
                className={cn(
                  "flex size-7 items-center justify-center rounded-md transition cursor-pointer",
                  view === "grid" ? "bg-primary/10 text-primary" : "text-muted-foreground hover:text-foreground",
                )}
              >
                <LayoutGrid className="size-4" />
              </button>
            </div>

            <Button
              size="icon"
              variant="outline"
              title={__("Export", "chat-help")}
              onClick={exportLayouts}
              disabled={exporting}
            >
              {exporting ? <Loader2 className="animate-spin" /> : <Upload />}
            </Button>
            <Button
              size="icon"
              variant="outline"
              title={__("Import", "chat-help")}
              onClick={() => setImportOpen(true)}
            >
              <Download />
            </Button>
          </div>
        </div>

        <div
          className={cn(
            "grid transition-[grid-template-rows,opacity] duration-250 ease-in-out",
            selected.length > 0 ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
          )}
        >
          <div className="overflow-hidden">
            <div className="flex flex-wrap items-center gap-3 border-t px-4 py-3">
              <Select value={bulkAction} onValueChange={setBulkAction}>
                <SelectTrigger className="min-w-45">
                  <SelectValue placeholder={__("Bulk Actions", "chat-help")} />
                </SelectTrigger>
                <SelectContent>
                  {bulkOptions.map((o) => (
                    <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button variant="secondary" onClick={applyBulk} disabled={!bulkAction || busy}>
                {busy ? <Loader2 className="animate-spin" /> : null}
                {__("Apply", "chat-help")}
              </Button>
              <span className="text-sm text-muted-foreground">
                {sprintf(__("%d selected", "chat-help"), selected.length)}
              </span>
            </div>
          </div>
        </div>

        {loading && !hasLoaded.current ? (
          <ListSkeleton rows={Math.min(perPage, 8)} />
        ) : pageItems.length === 0 ? (
          <div className="p-12 text-center text-base text-muted-foreground">
            {__("No chats found.", "chat-help")}
          </div>
        ) : view === "grid" ? (
          <div className={cn("grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3 transition-opacity", loading && "opacity-50 pointer-events-none")}>
          {pageItems.map((item) => (
            <Card key={item.id} className="gap-0 overflow-hidden rounded-md p-0">
              <Thumb className="h-36 w-full rounded-none" />
              <div className="flex flex-col gap-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  {item.status === "trash" ? (
                    <span className="font-semibold text-foreground">{item.title}</span>
                  ) : (
                    <Link to={`/widgets/${item.id}`} className="font-semibold text-foreground no-underline hover:text-primary">
                      {item.title}
                    </Link>
                  )}
                  <StatusPill status={item.status} />
                </div>
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center rounded-md border border-border bg-muted/50 px-2 py-0.5 text-xs font-medium text-muted-foreground">
                    {item.layout_label || "—"}
                  </span>
                  <span className="text-xs text-muted-foreground">{item.date}</span>
                </div>
                <AssignmentCell item={item} />
                <div className="flex items-center justify-end">
                  <RowActions item={item} />
                </div>
              </div>
            </Card>
            ))}
          </div>
        ) : (
          <div className={cn("overflow-x-auto transition-opacity", loading && "opacity-50 pointer-events-none")}>
            <table className="w-full min-w-150 border-collapse text-sm">
              <colgroup>
                <col className="w-12" />
                <col />
                <col className="w-40" />
                <col className="w-56" />
                <col className="w-32" />
                <col className="w-40" />
                <col className="w-28 sm:w-35" />
              </colgroup>
              <thead>
                <tr className="border-b bg-muted/40 text-muted-foreground">
                  <th className="px-5 py-3.5 text-left font-medium">
                    <input
                      type="checkbox"
                      className="size-4 align-middle accent-[var(--primary)]"
                      checked={allChecked}
                      onChange={toggleAll}
                    />
                  </th>
                  <th className="px-5 py-3.5 text-left font-medium">
                    <button type="button" onClick={() => toggleSort("title")} className="inline-flex items-center gap-1 cursor-pointer hover:text-foreground transition-colors">
                      {__("Title", "chat-help")}
                      <SortIcon col="title" />
                    </button>
                  </th>
                  <th className="px-5 py-3.5 text-left font-medium">
                    <button type="button" onClick={() => toggleSort("layout")} className="inline-flex items-center gap-1 cursor-pointer hover:text-foreground transition-colors min-w-38">
                      {__("Type", "chat-help")}
                      <SortIcon col="layout" />
                    </button>
                  </th>
                  <th className="px-5 py-3.5 text-left font-medium">
                    {__("Assignment", "chat-help")}
                  </th>
                  <th className="px-5 py-3.5 text-left font-medium">{__("Status", "chat-help")}</th>
                  <th className="px-5 py-3.5 text-left font-medium">
                    <button type="button" onClick={() => toggleSort("date")} className="inline-flex items-center gap-1 cursor-pointer hover:text-foreground transition-colors">
                      {__("Date", "chat-help")}
                      <SortIcon col="date" />
                    </button>
                  </th>
                  <th className="px-5 py-3.5 text-right font-medium">{__("Action", "chat-help")}</th>
                </tr>
              </thead>
              <tbody>
                {pageItems.map((item) => (
                  <tr key={item.id} className="border-b last:border-0 transition-colors hover:bg-muted/30">
                    <td className="px-5 py-4 align-middle">
                      <input
                        type="checkbox"
                        className="size-4 align-middle accent-[var(--primary)]"
                        checked={selected.includes(item.id)}
                        onChange={() => toggleOne(item.id)}
                      />
                    </td>
                    <td className="px-5 py-4 align-middle">
                      <div className="flex items-center gap-3">
                        <Thumb className="h-11 w-[72px]" />
                        <div className="min-w-0">
                          {item.status === "trash" ? (
                            <span className="block truncate font-semibold text-foreground">{item.title}</span>
                          ) : (
                            <Link to={`/widgets/${item.id}`} className="block truncate font-semibold text-foreground no-underline hover:text-primary">
                              {item.title}
                            </Link>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4 align-middle">
                      <span className="inline-flex items-center rounded-md border border-border bg-muted/50 px-2 py-0.5 text-xs font-medium text-muted-foreground">
                        {item.layout_label || "—"}
                      </span>
                    </td>
                    <td className="px-5 py-4 align-middle">
                      <AssignmentCell item={item} />
                    </td>
                    <td className="px-5 py-4 align-middle"><StatusPill status={item.status} /></td>
                    <td className="px-5 py-4 align-middle">
                      <span className="text-sm text-muted-foreground">{item.date}</span>
                    </td>
                    <td className="px-5 py-4 align-middle"><RowActions item={item} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
        <div className="flex items-center gap-2">
          <span>{__("Rows per page:", "chat-help")}</span>
          <Select value={String(perPage)} onValueChange={(v) => setPerPage(Number(v))}>
            <SelectTrigger size="sm" className="min-w-37.5"><SelectValue /></SelectTrigger>
            <SelectContent>
              {[10, 20, 50, 100].map((n) => (
                <SelectItem key={n} value={String(n)}>{n}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-3">
          <span>{sprintf(__("%1$s-%2$s of %3$s", "chat-help"), fromN, toN, total)}</span>
          <Button variant="outline" size="sm" disabled={safePage <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
            <ArrowLeft /> {__("Previous", "chat-help")}
          </Button>
          <span className="flex size-8 items-center justify-center rounded-md bg-primary/10 font-medium text-primary">
            {safePage}
          </span>
          <Button variant="outline" size="sm" disabled={safePage >= pages} onClick={() => setPage((p) => Math.min(pages, p + 1))}>
            {__("Next", "chat-help")} <ArrowRight />
          </Button>
        </div>
      </div>

      <Dialog open={!!confirm} onOpenChange={(o) => !o && setConfirm(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{__("Delete permanently?", "chat-help")}</DialogTitle>
            <DialogDescription>
              {sprintf(__("This will permanently delete %d chat(s). This action cannot be undone.", "chat-help"), confirm?.ids?.length ?? 0)}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirm(null)}>{__("Cancel", "chat-help")}</Button>
            <Button variant="destructive" disabled={busy} onClick={() => runAction(confirm.action, confirm.ids)}>
              <Trash2 />
              {busy ? __("Deleting…", "chat-help") : __("Delete permanently", "chat-help")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ImportDialog open={importOpen} onOpenChange={setImportOpen} onImported={load} />
      <AddChatDialog open={addOpen} onOpenChange={setAddOpen} />
    </div>
  );
}
