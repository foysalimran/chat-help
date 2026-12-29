import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

import { Button } from "@/components/ui/button";
import ICOFONT_ICONS, { isValidIcofontIcon } from "@/data/icofontIcons";
import { cn } from "@/lib/utils";
import { __ } from "@/lib/i18n";

/**
 * IcoFont icon picker — matches the better-chat-support-pro implementation.
 *
 * UX mirrors the original Codestar `icon` field:
 *   [ preview ]  [ Add Icon ]  [ Remove Icon ]
 * "Add Icon" opens a searchable modal grid of all ~2,100 IcoFont icons.
 *
 * The stored `value` is the full icon class string (e.g. "icofont-close"),
 * identical to the legacy format — existing saved icons keep working with no
 * migration. Colors use the admin theme tokens so it works in light & dark.
 */

/* Icons render in batches so the 2,100+ grid stays smooth; more load on scroll. */
const PAGE_SIZE = 200;

export default function IconField({
  value = "",
  onChange,
  addLabel,
  removeLabel,
  placeholder,
}) {
  const add = addLabel || __("Add Icon", "chat-help");
  const remove = removeLabel || __("Remove Icon", "chat-help");
  const empty = placeholder || __("No icon selected", "chat-help");
  // Guard against non-string legacy values so the field never crashes, and
  // against stale icofont classes from before the font was trimmed down —
  // both fall back to the empty state instead of an empty glyph box.
  const current = isValidIcofontIcon(value) ? value : "";

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [visible, setVisible] = useState(PAGE_SIZE);
  const searchRef = useRef(null);
  const scrollRef = useRef(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ICOFONT_ICONS;
    return ICOFONT_ICONS.filter((name) => name.includes(q));
  }, [query]);

  // Reset the scroll window whenever the search term changes.
  useEffect(() => {
    setVisible(PAGE_SIZE);
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  }, [query]);

  // Focus search + lock body scroll + close on Escape while open.
  useEffect(() => {
    if (!open) return undefined;
    const t = setTimeout(() => searchRef.current?.focus(), 50);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(t);
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const openModal = useCallback(() => {
    setQuery("");
    setVisible(PAGE_SIZE);
    setOpen(true);
  }, []);

  const select = useCallback(
    (name) => {
      onChange(name);
      setOpen(false);
    },
    [onChange],
  );

  const onScroll = useCallback(
    (e) => {
      const el = e.currentTarget;
      if (el.scrollTop + el.clientHeight >= el.scrollHeight - 240) {
        setVisible((v) => (v < filtered.length ? v + PAGE_SIZE : v));
      }
    },
    [filtered.length],
  );

  const shown = filtered.slice(0, visible);

  return (
    <div className="flex flex-wrap items-center gap-3">
      {/* Preview */}
      {current ? (
        <span className="inline-flex size-10 items-center justify-center rounded border border-border bg-muted text-xl text-foreground">
          <i className={current} />
        </span>
      ) : (
        <span className="text-xs text-muted-foreground">{empty}</span>
      )}

      {/* Buttons */}
      <Button type="button" onClick={openModal}>
        {add}
      </Button>
      {current && (
        <Button
          type="button"
          variant="outline"
          onClick={() => onChange("")}
          className="border-destructive/40 text-destructive hover:bg-destructive hover:text-destructive-foreground"
        >
          {remove}
        </Button>
      )}

      {/* Modal */}
      {open &&
        createPortal(
          <div
            className="fixed inset-0 z-[100000] flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
          >
            <div
              className="absolute inset-0 bg-black/50"
              onClick={() => setOpen(false)}
            />
            <div className="relative flex max-h-[80vh] w-full max-w-4xl flex-col overflow-hidden rounded-lg border border-border bg-popover text-popover-foreground shadow-2xl">
              {/* Title */}
              <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
                <h3 className="m-0 text-sm font-bold text-foreground">{add}</h3>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label={__("Close", "chat-help")}
                  className="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground cursor-pointer"
                >
                  <X className="size-4" />
                </button>
              </div>

              {/* Search */}
              <div className="border-b border-border px-5 py-3">
                <input
                  ref={searchRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={__("Search icons…", "chat-help")}
                  className="h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm text-foreground outline-none transition-[color,box-shadow] placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                />
              </div>

              {/* Grid */}
              <div
                ref={scrollRef}
                onScroll={onScroll}
                className="flex-1 overflow-y-auto p-3"
              >
                {filtered.length === 0 ? (
                  <p className="py-12 text-center text-sm text-muted-foreground">
                    {__("No icons match your search.", "chat-help")}
                  </p>
                ) : (
                  <div className="grid grid-cols-[repeat(auto-fill,minmax(47px,1fr))] gap-1.5">
                    {shown.map((name) => {
                      const active = name === current;
                      return (
                        <button
                          key={name}
                          type="button"
                          title={name}
                          onClick={() => select(name)}
                          className={cn(
                            "flex aspect-square items-center justify-center rounded border text-xl transition-colors cursor-pointer",
                            active
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-border bg-card text-muted-foreground hover:border-primary hover:bg-accent hover:text-primary",
                          )}
                        >
                          <i className={name} />
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Footer count */}
              <div className="border-t border-border px-5 py-2.5 text-xs text-muted-foreground">
                {`${__("Showing", "chat-help")} ${Math.min(
                  visible,
                  filtered.length,
                )} / ${filtered.length} ${__("icons", "chat-help")}`}
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
