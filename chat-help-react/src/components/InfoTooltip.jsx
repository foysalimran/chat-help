import { forwardRef } from "react";
import { Info } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { __ } from "@/lib/i18n";

/** Shared class map for the rich info-help panel's inner HTML (description text,
 *  preview image, and the Live Demo / Open Docs action buttons). The buttons
 *  themselves are styled in
 *  index.css so they stay identical everywhere this tooltip is used. */
const HELP_HTML_CLASS = cn(
  // Body / "Note:" text on the dark panel.
  "text-[13px] leading-[20px] text-[#94b2c1] [&_b]:text-white",
  // Description label (schema class is `chat-help-info-label` / `-desc`). No
  // bottom margin — the consistent 10px rhythm is driven by the image's bottom
  // margin above and the buttons' top margin below, so every gap matches.
  "[&_.chat-help-info-label]:m-0 [&_.chat-help-info-label]:text-[13px] [&_.chat-help-info-label]:font-normal [&_.chat-help-info-label]:leading-[20px] [&_.chat-help-info-label]:text-white",
  "[&_.chat-help-info-desc]:m-0 [&_.chat-help-info-desc]:text-[13px] [&_.chat-help-info-desc]:leading-[20px] [&_.chat-help-info-desc]:text-white",
  // Optional preview image (10px below to match the buttons' 10px above).
  // Action buttons sit in a row with a small gap between them.
  // Plain (non-button) links inside the help text.
  "[&_a:not(.tooltip\\_btn\\_primary):not(.tooltip\\_btn\\_secondary)]:text-primary [&_a:not(.tooltip\\_btn\\_primary):not(.tooltip\\_btn\\_secondary)]:underline",
);

/** Render trusted plugin HTML (titles/help/desc come from PHP config). */
function Html({ html, className }) {
  if (!html) return null;
  return (
    <div className={className} dangerouslySetInnerHTML={{ __html: html }} />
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
 * The ⓘ "more info" tooltip used next to every field label across the admin
 * (settings pages via FieldRenderer's FieldLabel, and any bespoke page that
 * needs the same rich dark panel — description text, optional preview image,
 * Live Demo / Open Docs buttons). `html` is trusted plugin-authored markup
 * (from PHP `title_help` config, or an equivalent hardcoded string).
 */
export default function InfoTooltip({ html }) {
  if (!html) return null;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <InfoTrigger />
      </TooltipTrigger>
      <TooltipContent variant="rich">
        <Html html={html} className={HELP_HTML_CLASS} />
      </TooltipContent>
    </Tooltip>
  );
}
