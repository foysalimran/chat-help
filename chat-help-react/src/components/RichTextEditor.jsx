import { useEffect, useRef, useState } from "react";
import {
  Bold,
  Italic,
  Underline,
  List,
  ListOrdered,
  Quote,
  Link as LinkIcon,
  Eraser,
  ImagePlus,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { __ } from "@/lib/i18n";

/**
 * Lightweight HTML rich-text editor styled with shadcn primitives.
 *
 * Drop-in replacement for the framework `wp_editor` field: the value is an
 * HTML string (same shape the WP editor produced), so it round-trips through
 * the existing REST/meta layer unchanged. Offers a Visual (WYSIWYG) and a Code
 * (raw HTML) mode, like the classic editor's Visual/Code tabs.
 */
export default function RichTextEditor({ value = "", onChange, className }) {
  const [mode, setMode] = useState("visual");
  const [block, setBlock] = useState("p");
  const editorRef = useRef(null);
  const savedRange = useRef(null);

  // Remember the caret/selection inside the editor so media can be inserted at
  // the right spot after the media modal steals focus.
  const saveSelection = () => {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && editorRef.current?.contains(sel.anchorNode)) {
      savedRange.current = sel.getRangeAt(0);
    }
  };
  const restoreSelection = () => {
    const sel = window.getSelection();
    if (savedRange.current && sel) {
      sel.removeAllRanges();
      sel.addRange(savedRange.current);
    }
  };

  // Sync external value into the editable surface without disturbing the caret:
  // skip when the DOM already matches (e.g. right after our own onInput).
  useEffect(() => {
    const el = editorRef.current;
    if (mode === "visual" && el && el.innerHTML !== (value ?? "")) {
      el.innerHTML = value ?? "";
    }
  }, [value, mode]);

  const emit = () => {
    if (editorRef.current) onChange(editorRef.current.innerHTML);
  };

  const exec = (command, arg) => {
    editorRef.current?.focus();
    document.execCommand(command, false, arg);
    emit();
  };

  const applyBlock = (tag) => {
    setBlock(tag);
    exec("formatBlock", tag === "p" ? "<p>" : `<${tag}>`);
  };

  const insertLink = () => {
    const url = window.prompt(__("Enter URL", "chat-help"));
    if (url) exec("createLink", url);
  };

  // Open the WordPress media library and insert the chosen image into the content.
  const insertMedia = () => {
    const wp = window.wp;
    if (!wp || !wp.media) {
      alert(__("WordPress media library is unavailable on this screen.", "chat-help"));
      return;
    }
    const frame = wp.media({ title: __("Insert media", "chat-help"), multiple: false });
    frame.on("select", () => {
      const a = frame.state().get("selection").first().toJSON();
      const url = a.url;
      const alt = (a.alt || a.title || "").replace(/"/g, "&quot;");
      const img = `<img src="${url}" alt="${alt}" style="max-width:100%;height:auto;" />`;
      if (mode === "visual" && editorRef.current) {
        editorRef.current.focus();
        restoreSelection();
        document.execCommand("insertHTML", false, img);
        emit();
      } else {
        // Code mode: append the raw markup to the HTML source.
        onChange(`${value ?? ""}${img}`);
      }
    });
    frame.open();
  };

  const ToolbarButton = ({ icon: Icon, title, onClick }) => (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      title={title}
      className="size-8"
      // Keep the editor selection alive while clicking the toolbar.
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
    >
      <Icon className="size-4" />
    </Button>
  );

  return (
    <div className={cn("max-w-full overflow-hidden rounded-md border bg-card", className)}>
      <div className="flex flex-wrap items-center gap-1 border-b bg-muted/30 px-2 py-1.5">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-8 bg-background"
          onMouseDown={(e) => {
            e.preventDefault();
            saveSelection();
          }}
          onClick={insertMedia}
        >
          <ImagePlus className="size-4" />
          {__("Add Media", "chat-help")}
        </Button>

        <Separator orientation="vertical" className="mx-1 !h-5" />

        <Select value={block} onValueChange={applyBlock}>
          <SelectTrigger size="sm" className="h-8 w-[130px] bg-background">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="p">{__("Paragraph", "chat-help")}</SelectItem>
            <SelectItem value="h2">{__("Heading 2", "chat-help")}</SelectItem>
            <SelectItem value="h3">{__("Heading 3", "chat-help")}</SelectItem>
            <SelectItem value="h4">{__("Heading 4", "chat-help")}</SelectItem>
          </SelectContent>
        </Select>

        <Separator orientation="vertical" className="mx-1 !h-5" />

        <ToolbarButton icon={Bold} title={__("Bold", "chat-help")} onClick={() => exec("bold")} />
        <ToolbarButton icon={Italic} title={__("Italic", "chat-help")} onClick={() => exec("italic")} />
        <ToolbarButton icon={Underline} title={__("Underline", "chat-help")} onClick={() => exec("underline")} />

        <Separator orientation="vertical" className="mx-1 !h-5" />

        <ToolbarButton icon={List} title={__("Bullet list", "chat-help")} onClick={() => exec("insertUnorderedList")} />
        <ToolbarButton icon={ListOrdered} title={__("Numbered list", "chat-help")} onClick={() => exec("insertOrderedList")} />
        <ToolbarButton icon={Quote} title={__("Quote", "chat-help")} onClick={() => applyBlock("blockquote")} />
        <ToolbarButton icon={LinkIcon} title={__("Insert link", "chat-help")} onClick={insertLink} />
        <ToolbarButton icon={Eraser} title={__("Clear formatting", "chat-help")} onClick={() => exec("removeFormat")} />

        <div className="ml-auto inline-flex items-center rounded-md border p-0.5">
          <button
            type="button"
            onClick={() => setMode("visual")}
            className={cn(
              "rounded-md px-2.5 py-1 text-xs font-medium transition cursor-pointer",
              mode === "visual" ? "bg-primary/10 text-primary" : "text-muted-foreground hover:text-foreground"
            )}
          >
            {__("Visual", "chat-help")}
          </button>
          <button
            type="button"
            onClick={() => setMode("code")}
            className={cn(
              "rounded-md px-2.5 py-1 text-xs font-medium transition cursor-pointer",
              mode === "code" ? "bg-primary/10 text-primary" : "text-muted-foreground hover:text-foreground"
            )}
          >
            {__("Code", "chat-help")}
          </button>
        </div>
      </div>

      {mode === "visual" ? (
        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          onInput={emit}
          className={cn(
            "min-h-[180px] px-4 py-3 text-sm leading-relaxed outline-none",
            "[&_h2]:mb-2 [&_h2]:text-xl [&_h2]:font-semibold",
            "[&_h3]:mb-2 [&_h3]:text-lg [&_h3]:font-semibold",
            "[&_h4]:mb-2 [&_h4]:text-base [&_h4]:font-semibold",
            "[&_p]:mb-2 [&_a]:text-primary [&_a]:underline",
            "[&_ul]:mb-2 [&_ul]:list-disc [&_ul]:pl-6",
            "[&_ol]:mb-2 [&_ol]:list-decimal [&_ol]:pl-6",
            "[&_blockquote]:my-2 [&_blockquote]:border-l-2 [&_blockquote]:border-border [&_blockquote]:pl-3 [&_blockquote]:italic [&_blockquote]:text-muted-foreground"
          )}
        />
      ) : (
        <Textarea
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value)}
          rows={10}
          spellCheck={false}
          className="rounded-none border-0 font-mono text-xs shadow-none focus-visible:ring-0"
        />
      )}
    </div>
  );
}
