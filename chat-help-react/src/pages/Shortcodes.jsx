import { useState } from "react";
import { Check, XCircle, Copy } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import InfoTooltip from "@/components/InfoTooltip";
import { __ } from "@/lib/i18n";

const { dirUrl = "" } = window.chatHelpAdmin || {};

/* Mirrors `opt-shortcode-select`'s `title_help` in src/Admin/Views/Shortcode.php. */
const SELECT_BUTTON_STYLE_HELP =
  '<div class="chat-help-info-label">' +
  __(
    "Choose between Simple or Advanced button styles for the shortcode. The Advanced style supports agent details (photo, name, designation), while the Simple style is a basic WhatsApp button.",
    "chat-help",
  ) +
  "</div>";

/* ─── reliable clipboard copy (async API + legacy fallback) ─────────── */
function copyToClipboard(text) {
  if (navigator.clipboard?.writeText) {
    return navigator.clipboard.writeText(text);
  }
  return new Promise((resolve, reject) => {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.cssText = "position:fixed;top:0;left:0;opacity:0;pointer-events:none";
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    try {
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      ok ? resolve() : reject(new Error("execCommand returned false"));
    } catch (e) {
      document.body.removeChild(ta);
      reject(e);
    }
  });
}

/* ─── shortcode data (mirrors src/Admin/Views/Shortcode.php) ────────── */
const STYLES = [
  {
    id: "1",
    label: __("Advance Button", "chat-help"),
    image: `${dirUrl}src/Admin/assets/images/button-with-info.svg`,
    shortcode: `[chat_help style="1" number="+880123456789" message="Hi! I have a question about your service." timezone="Asia/Dhaka" top_label="John / Technical support" main_label="How can I help you?" online="I am online" offline="I am offline" sunday="00:00-23:59" monday="00:00-23:59" tuesday="00:00-23:59" wednesday="00:00-23:59" thursday="00:00-23:59" friday="00:00-23:59" saturday="00:00-23:59"]`,
    attrs: `Available Attributes = style="1", type_of_whatsapp="number/group", number="WhatApp number", group="WhatsApp group invite link", message="Your desired message" top_label="Button top label" main_label="Button main label" visibility="desktop/tablet/mobile", size="1", background="#0b5a51", hover_background="#084840", text_color="#ffffff", hover_text_color="#ffffff", padding="5px 15px 5px 6px", border_radius="50px", border="0px", border_style="solid", border_color="#0b5a51", border_hover_color="#084840"`,
  },
  {
    id: "2",
    label: __("Simple Button", "chat-help"),
    image: `${dirUrl}src/Admin/assets/images/button2.svg`,
    shortcode: `[chat_help style="2" number="+880123456789" message="Hi! I have a question about your service." label="How can I help you?" sunday="00:00-23:59" monday="00:00-23:59" tuesday="00:00-23:59" wednesday="00:00-23:59" thursday="00:00-23:59" friday="00:00-23:59" saturday="00:00-23:59"]`,
    attrs: `Available Attributes = style="2", type_of_whatsapp="number/group", number="WhatApp number", group="WhatsApp group invite link", message="Your desired message" label="Button label" visibility="desktop/tablet/mobile", size="1", background="#0b5a51", hover_background="#084840", text_color="#ffffff", hover_text_color="#ffffff", padding="5px 15px 5px 6px", border_radius="50px", icon="yes/no" icon_bg="yes/no" icon_background="#ffffff", hover_icon_background="#ffffff", icon_color="#0b5a51", hover_icon_color="#084840", border="0px", border_style="solid", border_color="#0b5a51", border_hover_color="#084840"`,
  },
];

/* One settings field, drawn the way FieldRenderer draws a `row` in `card`
   mode: its own white card, the title (and help) above the control rather than
   in a label column beside it. The old two-column form was the last screen in
   the plugin still using it. */
function Row({ label, help, description, children }) {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="grid gap-2 px-4 py-4 lg:px-5 lg:py-5">
        <div className="grid gap-1">
          <div className="flex items-center gap-1.5">
            <span className="text-sm font-medium leading-none text-foreground">
              {label}
            </span>
            {help && <InfoTooltip html={help} />}
          </div>
          {description && (
            <p className="m-0 text-xs leading-relaxed text-muted-foreground">
              {description}
            </p>
          )}
        </div>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}

export default function Shortcodes() {
  const [selectedStyle, setSelectedStyle] = useState("1");
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);

  const active = STYLES.find((s) => s.id === selectedStyle) ?? STYLES[0];

  const handleCopy = () => {
    setCopyError(false);
    copyToClipboard(active.shortcode)
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      })
      .catch(() => {
        setCopyError(true);
        setTimeout(() => setCopyError(false), 3000);
      });
  };

  return (
    // Centred and capped at the settings pages' own measure, on their grey
    // ground — the page used to stretch one wide card across the window.
    <div className="mx-auto w-full max-w-200 px-4 pt-4 pb-14 sm:px-6 sm:pt-6">
      <div className="flex flex-col gap-5">
        {/* Select Button Style */}
        <Row
          label={__("Select Button Style", "chat-help")}
          help={SELECT_BUTTON_STYLE_HELP}
          description={__(
            "Choose how the shortcode button looks on the page.",
            "chat-help",
          )}
        >
          <div className="flex flex-wrap gap-4">
            {STYLES.map((s) => {
              const isActive = s.id === selectedStyle;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSelectedStyle(s.id)}
                  aria-pressed={isActive}
                  title={s.label}
                  className={[
                    "relative flex h-28 w-48 cursor-pointer items-center justify-center overflow-hidden rounded-md border-2 bg-secondary transition-all duration-150 outline-none",
                    isActive
                      ? "border-primary "
                      : "border-border hover:border-muted-foreground/50",
                  ].join(" ")}
                >
                  <img
                    src={s.image}
                    alt={s.label}
                    className="max-h-full max-w-full object-contain p-2"
                    onError={(e) => {
                      e.target.style.display = "none";
                    }}
                  />
                  {isActive && (
                    <span className="absolute top-1.5 right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-primary">
                      <Check className="h-3 w-3 text-primary-foreground" strokeWidth={3} />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </Row>

        {/* Shortcode */}
        <Row
          label={__("Shortcode", "chat-help")}
          description={__(
            "Paste this into any post, page or widget to place the button.",
            "chat-help",
          )}
        >
          <div className="space-y-3">
            <Textarea
              readOnly
              value={active.shortcode}
              rows={4}
              onClick={(e) => e.target.select()}
              className="max-h-none cursor-text resize-none bg-secondary font-mono text-sm text-foreground"
            />

            <div>
              <Button
                type="button"
                onClick={handleCopy}
                className={
                  copyError
                    ? "bg-destructive hover:bg-destructive/90"
                    : copied
                      ? "bg-green-600 hover:bg-green-600/90"
                      : ""
                }
              >
                {copyError ? (
                  <>
                    <XCircle />
                    {__("Copy Failed — Select & Ctrl+C", "chat-help")}
                  </>
                ) : copied ? (
                  <>
                    <Check />
                    {__("Copied!", "chat-help")}
                  </>
                ) : (
                  <>
                    <Copy />
                    {__("Copy Shortcode", "chat-help")}
                  </>
                )}
              </Button>
            </div>

            <p className="text-xs leading-relaxed font-normal text-muted-foreground">
              <strong className="text-foreground">
                {__("Available Attributes", "chat-help")} ={" "}
              </strong>
              {active.attrs.replace(/^Available Attributes =\s*/, "")}
            </p>
          </div>
        </Row>
      </div>
    </div>
  );
}
