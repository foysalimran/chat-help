import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Send } from "lucide-react";
import { WhatsAppNumberInput } from "@/components/fields/FieldRenderer";
import { __ } from "@/lib/i18n";

/**
 * Animated, chat-style first-run setup wizard (Better Chat Support style).
 *
 * Shown on the Global Chat page on a fresh install (no WhatsApp number saved
 * yet). Bot bubbles "type" out one by one, each revealing an input; the user's
 * answer is echoed back as a chat bubble before the next question types.
 * Collects the three essentials needed to go live:
 *   - opt-number                (required)  WhatsApp number (with country code)
 *   - agent-name                (optional)  display name shown in the chat header
 *   - whatsapp_message_template (optional)  WhatsApp message sent on form submit
 *
 * A final optional step collects an email opt-in that is forwarded to the
 * FluentCRM contact webhook via the plugin's own REST proxy.
 *
 * Rendered via a portal to <body> so the overlay sits above the WP admin chrome
 * and is never clipped by the page layout.
 */

/* WhatsApp glyph (no icon pack ships this one) — sized via className. */
function WhatsAppIcon({ className }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z" />
    </svg>
  );
}

/* The ordered questions the wizard asks. `field` picks the input control. */
const STEPS = [
  {
    key: "opt-number",
    field: "phone",
    required: true,
    bot: () => __("First, what's your WhatsApp number? Your country code is already selected — just type the rest.", "chat-help"),
    placeholder: () => __("e.g. 1234567890", "chat-help"),
  },
  {
    key: "agent-name",
    field: "text",
    required: false,
    bot: () => __("Nice! What name should visitors see for your support agent?", "chat-help"),
    placeholder: () => __("e.g. Support Team", "chat-help"),
  },
  {
    key: "whatsapp_message_template",
    field: "textarea",
    required: false,
    bot: () =>
      __(
        "Last one — customize the WhatsApp message sent after a visitor submits the form. Use {form_fields} to include all form fields.",
        "chat-help",
      ),
    placeholder: () =>
      __("Hello!\nI'd like to get in touch regarding {currentTitle}.\nHere are my details:\n{form_fields}", "chat-help"),
  },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const TERMS_URL = "https://themeatelier.net/privacy-policy/";
const isValidEmail = (v) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v);

export default function OnboardingWizard({ userName = "", defaultEmail = "", onComplete, onSubscribe, onSkip }) {
  /* Chat transcript: { id, from: "bot" | "user", text }. */
  const [log, setLog]           = useState([]);
  const [typing, setTyping]     = useState(false);   // typing-dots indicator
  const [stepIdx, setStepIdx]   = useState(-1);      // index of the step awaiting input (-1 = none yet)
  const [inputOpen, setInputOpen] = useState(false); // show the current step's input
  const [draft, setDraft]       = useState("");
  const [fieldError, setFieldError] = useState("");
  const [showNewsletter, setShowNewsletter] = useState(false); // final email opt-in step
  const [email, setEmail]       = useState(defaultEmail);
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [subError, setSubError] = useState("");
  const [finishing, setFinishing] = useState(false);
  const [values, setValues]     = useState({});      // collected answers, keyed by step.key

  const idRef    = useRef(0);
  const startedRef = useRef(false);
  const scrollRef  = useRef(null);
  const inputRef   = useRef(null);

  const nextId = () => ++idRef.current;

  /* Append a bot bubble and "type" the text into it character by character,
     after a brief typing-dots pause — the chat-app feel. */
  const botSay = useCallback(async (text) => {
    setTyping(true);
    await sleep(600);
    setTyping(false);
    const id = nextId();
    setLog((l) => [...l, { id, from: "bot", text: "" }]);
    for (let i = 1; i <= text.length; i++) {
      setLog((l) => l.map((m) => (m.id === id ? { ...m, text: text.slice(0, i) } : m)));
      await sleep(16);
    }
  }, []);

  /* Type the question for `idx`, then open its input. When past the last step,
     deliver the closing message and reveal the Finish step. */
  const runStep = useCallback(async (idx) => {
    if (idx >= STEPS.length) {
      await botSay(__("Finally, want occasional tips to improve conversions with Chat Help? Add your email below (optional).", "chat-help"));
      setShowNewsletter(true);
      return;
    }
    await botSay(STEPS[idx].bot());
    setStepIdx(idx);
    setInputOpen(true);
  }, [botSay]);

  /* Kick off the conversation once (guards against StrictMode double-run). */
  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    (async () => {
      const greet = userName
        ? __("👋 Hi %s! Let's get your WhatsApp chat set up in under a minute.", "chat-help").replace("%s", userName)
        : __("👋 Welcome! Let's get your WhatsApp chat set up in under a minute.", "chat-help");
      await botSay(greet);
      await runStep(0);
    })();
  }, [botSay, runStep, userName]);

  /* Auto-scroll the transcript and focus the input as the conversation grows. */
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [log, typing, inputOpen, showNewsletter]);
  useEffect(() => {
    if (inputOpen && inputRef.current) inputRef.current.focus();
  }, [inputOpen, stepIdx]);

  const submitStep = async () => {
    const step = STEPS[stepIdx];
    const val  = draft.trim();
    if (step.required && !val) {
      setFieldError(__("This field is required.", "chat-help"));
      return;
    }
    /* The phone picker always holds at least the dial code (e.g. "+880"), so
       "required" alone isn't enough — insist on a plausible full number. */
    if (step.field === "phone" && val.replace(/\D/g, "").length < 7) {
      setFieldError(__("Please enter a valid WhatsApp number.", "chat-help"));
      return;
    }
    /* Echo the user's answer (or a "skipped" note for optional fields). */
    setLog((l) => [...l, { id: nextId(), from: "user", text: val || __("(skipped)", "chat-help") }]);
    setValues((v) => ({ ...v, [step.key]: val }));
    setDraft("");
    setFieldError("");
    setInputOpen(false);
    setStepIdx(-1);
    await runStep(STEPS.findIndex((s) => s.key === step.key) + 1);
  };

  /* Pressing Enter advances single-line fields (textarea keeps Enter for newlines,
     Cmd/Ctrl+Enter advances). */
  const onKeyDown = (e) => {
    const step = STEPS[stepIdx];
    if (e.key !== "Enter") return;
    if (step?.field === "textarea" && !(e.metaKey || e.ctrlKey)) return;
    e.preventDefault();
    submitStep();
  };

  /* Persist the collected chat settings (drops empty optional answers so saved
     defaults aren't overwritten by blanks). Parent closes the wizard on resolve. */
  const saveSettings = async () => {
    const payload = Object.fromEntries(
      Object.entries(values).filter(([, v]) => v !== "" && v != null)
    );
    await onComplete?.(payload);
  };

  /* Final step. `subscribe` = the user clicked "OK, keep me posted": validate the
     email + terms, forward to FluentCRM (failure never blocks finishing), then
     save. "No, thanks" just saves. */
  const finishWizard = async (subscribe) => {
    if (subscribe) {
      const e = email.trim();
      if (!isValidEmail(e)) { setSubError(__("Please enter a valid email.", "chat-help")); return; }
      if (!acceptTerms)     { setSubError(__("Please accept the terms to continue.", "chat-help")); return; }
    }
    setSubError("");
    setFinishing(true);
    try {
      if (subscribe) {
        /* Pass the collected answers along so the WhatsApp number can be
           forwarded to the webhook's `phone` contact field. */
        try { await onSubscribe?.(email.trim(), values); } catch { /* newsletter failure shouldn't block setup */ }
      }
      await saveSettings();
    } finally {
      setFinishing(false);
    }
  };

  const step = stepIdx >= 0 ? STEPS[stepIdx] : null;

  return createPortal(
    <div
      className="fixed inset-0 z-[100001] flex items-center justify-center bg-black/55 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label={__("Setup Wizard", "chat-help")}
    >
      <div className="w-full max-w-md flex flex-col rounded-2xl overflow-hidden shadow-2xl bg-white max-h-[640px] h-[88vh] animate-[chpPop_.25s_ease-out]">
        {/* Header — WhatsApp-style gradient bar */}
        <div className="flex items-center gap-3 px-5 py-4 bg-gradient-to-r from-[#25d366] to-[#128c7e] text-white shrink-0">
          <span className="flex items-center justify-center w-9 h-9 rounded-full bg-white/15">
            <WhatsAppIcon className="w-5 h-5" />
          </span>
          <div className="min-w-0">
            <p className="m-0 text-sm font-semibold leading-tight">{__("Quick Setup", "chat-help")}</p>
            <p className="m-0 text-[11px] text-white/80 leading-tight">{__("Chat Help", "chat-help")}</p>
          </div>
          <button
            type="button"
            onClick={onSkip}
            className="ml-auto text-[12px] text-white/85 hover:text-white underline-offset-2 hover:underline bg-transparent border-0 cursor-pointer"
          >
            {__("Skip for now", "chat-help")}
          </button>
        </div>

        {/* Transcript */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-2.5 bg-[#f0f4f1]">
          {log.map((m) =>
            m.from === "bot" ? (
              <div key={m.id} className="flex items-end gap-2 max-w-[85%]">
                <span className="flex items-center justify-center w-6 h-6 rounded-full bg-[#25d366] text-white shrink-0">
                  <WhatsAppIcon className="w-3 h-3" />
                </span>
                <div className="px-3.5 py-2 rounded-2xl rounded-bl-sm bg-white text-[13px] text-gray-800 shadow-sm whitespace-pre-wrap">
                  {m.text || "​"}
                </div>
              </div>
            ) : (
              <div key={m.id} className="flex justify-end">
                <div className="px-3.5 py-2 rounded-2xl rounded-br-sm bg-[#128c7e] text-white text-[13px] shadow-sm max-w-[85%] whitespace-pre-wrap">
                  {m.text}
                </div>
              </div>
            )
          )}

          {typing && (
            <div className="flex items-end gap-2">
              <span className="flex items-center justify-center w-6 h-6 rounded-full bg-[#25d366] text-white shrink-0">
                <WhatsAppIcon className="w-3 h-3" />
              </span>
              <div className="px-3 py-2.5 rounded-2xl rounded-bl-sm bg-white shadow-sm flex gap-1">
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    className="w-1.5 h-1.5 rounded-full bg-gray-400 animate-bounce"
                    style={{ animationDelay: `${i * 0.15}s` }}
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Input / actions */}
        <div className="shrink-0 border-t border-gray-100 bg-white px-4 py-3">
          {inputOpen && step && (
            <div className="space-y-1.5">
              <div className="flex items-end gap-2">
                {step.field === "phone" ? (
                  /* Same country-code picker as the settings page (pre-selects
                     the site's detected country, saves the same E.164 string).
                     Enter bubbles up from the inner input to advance the step;
                     the popover needs a z-index above this overlay (100001). */
                  <div className="flex-1 min-w-0" onKeyDown={onKeyDown}>
                    <WhatsAppNumberInput
                      value={draft}
                      onChange={setDraft}
                      placeholder={step.placeholder()}
                      popoverClassName="z-[100002]"
                      className="max-w-none !rounded-lg !border-gray-300 bg-white focus-within:!ring-2 focus-within:!ring-[#25d366] focus-within:!border-transparent"
                    />
                  </div>
                ) : step.field === "textarea" ? (
                  <textarea
                    ref={inputRef}
                    rows={2}
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={onKeyDown}
                    placeholder={step.placeholder()}
                    className="flex-1 resize-none border !border-gray-300 !rounded-lg px-3 py-2 text-[13px] text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#25d366] focus:border-transparent"
                  />
                ) : (
                  <input
                    ref={inputRef}
                    type="text"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={onKeyDown}
                    placeholder={step.placeholder()}
                    className="flex-1 min-w-0 border !border-gray-300 !rounded-lg px-3 py-2 text-[13px] text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#25d366] focus:border-transparent"
                  />
                )}
                <button
                  type="button"
                  onClick={submitStep}
                  title={__("Send", "chat-help")}
                  className="flex items-center justify-center w-10 h-10 rounded-lg bg-[#25d366] text-white hover:bg-[#1eb257] cursor-pointer shrink-0 transition-colors"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
              <div className="flex items-center justify-between min-h-[16px]">
                {fieldError ? (
                  <span className="text-[11px] text-red-500">{fieldError}</span>
                ) : (
                  <span className="text-[11px] text-gray-400">
                    {step.required ? __("Required", "chat-help") : __("Optional — press Send to skip", "chat-help")}
                  </span>
                )}
                {step.field === "textarea" && (
                  <span className="text-[11px] text-gray-300">{__("⌘/Ctrl + Enter", "chat-help")}</span>
                )}
              </div>
            </div>
          )}

          {showNewsletter && (
            <div className="space-y-2.5">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={__("john@example.com", "chat-help")}
                disabled={finishing}
                style={{ marginBottom: 8 }}
                className="w-full border !border-gray-300 !rounded-lg px-3 py-2 text-[13px] text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#25d366] focus:border-transparent disabled:bg-gray-50"
              />
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={acceptTerms}
                  onChange={(e) => setAcceptTerms(e.target.checked)}
                  disabled={finishing}
                  style={{ width: 16, height: 16, minWidth: 16, minHeight: 16, margin: 0, padding: 0 }}
                  className="!w-4 !h-4 !min-w-[16px] !min-h-[16px] !m-0 !p-0 rounded accent-[#25d366] shrink-0 cursor-pointer"
                />
                <span className="text-[12px] text-gray-600 leading-snug">
                  {__("I accept the", "chat-help")}{" "}
                  <a href={TERMS_URL} target="_blank" rel="noopener noreferrer" className="text-[#128c7e] underline">
                    {__("terms of use and privacy policy", "chat-help")}
                  </a>
                </span>
              </label>
              {subError && <p className="m-0 text-[11px] text-red-500">{subError}</p>}
              <div className="flex items-center gap-3 pt-0.5">
                <button
                  type="button"
                  onClick={() => finishWizard(true)}
                  disabled={finishing}
                  className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-full bg-[#25d366] text-white text-sm font-semibold hover:bg-[#1eb257] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer transition-colors"
                >
                  {finishing ? __("Saving…", "chat-help") : (<><Check className="w-4 h-4" /> {__("OK, keep me posted", "chat-help")}</>)}
                </button>
                <button
                  type="button"
                  onClick={() => finishWizard(false)}
                  disabled={finishing}
                  className="text-sm text-gray-500 hover:text-gray-700 disabled:opacity-60 disabled:cursor-not-allowed bg-transparent border-0 cursor-pointer whitespace-nowrap"
                >
                  {__("No, thanks", "chat-help")}
                </button>
              </div>
            </div>
          )}

          {!inputOpen && !showNewsletter && (
            <p className="m-0 text-center text-[11px] text-gray-400">{__("…", "chat-help")}</p>
          )}
        </div>
      </div>

      {/* Local keyframes for the pop-in. */}
      <style>{`@keyframes chpPop{from{opacity:0;transform:translateY(8px) scale(.98)}to{opacity:1;transform:none}}`}</style>
    </div>,
    document.body
  );
}
