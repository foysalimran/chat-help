/**
 * Table of contents
 * -----------------------------------
 * 01.CURRENT TIME
 * 02.OPEN BUTTON
 * 03.CHECK TERMS AND CONDITION
 * 04.CHECK AVAILABILITY
 * 06.MULTI USER AVAILABILITY
 * 07.MULTI USER SEARCH
 * 08.BUTTONS AVAILABILITY
 * 09.SINGLE CHAT AVAILABILITY
 * 10.ADD SUBJECT OR BODY TEXT
 * 11. SHOW HIDE AUTO OPEN POPUP AFTER SECONDS
 * DARK VERSION
 * -----------------------------------
 */

(function () {
"use strict";
// The Chat Button layout has no popup, so it carries `.no_bubble`. It must be
// left out of every `wHelp-show` toggle, otherwise auto-open (or a click on
// another bubble) flips it to its close icon with nothing to close.
const wHelp = document.querySelectorAll(".wHelp:not(.no_bubble)");
const wHelpMulti = document.querySelectorAll(".wHelp-multi");
const noBubble = document.querySelector(".no_bubble");
const wHelpBubble = document.querySelectorAll(".wHelp-bubble");
const wHelpCurrentTime = document.querySelector(".current-time");
const wHelpUserAvailability = document.querySelectorAll(
  ".wHelpUserAvailability",
);
const wHelpMultiPopupContent = document.querySelector(
  ".wHelp-multi__popup__content",
);
const wHelpCheckboxDiv = document.querySelectorAll(".wHelp--checkbox");
const wHelpCheckbox = document.querySelectorAll(".wHelp__checkbox");
const wHelpCheckButton = document.querySelectorAll(".wHelp__send-message");
const wHelpPopupContent = document.querySelectorAll(".wHelp__popup__content");

/* Scrollbar-aware form-field gutter: `.user-text` keeps an 8px right padding
   as breathing room only while its content does NOT scroll. Once it overflows
   and the scrollbar actually takes up layout space (classic scrollbars; the
   macOS overlay kind takes none and keeps the padding), the `wHelp-scrollable`
   class drops the padding so the field edges stay aligned — smoothly (the
   padding transitions instead of jumping, and toggling it never changes the
   wrapper's own width, so nothing outside it shifts). Recalculated live: on
   the wrapper resizing, on any field inside it resizing (e.g. a user dragging
   a <textarea>'s native resize handle), on fields being added/removed, and on
   viewport resize — with no page reload. */
const wHelpUserTexts = document.querySelectorAll(
  ".wHelp__popup__content .user-text",
);
const wHelpSyncScrollGutter = (el) => {
  const style = window.getComputedStyle(el);
  const borders =
    (parseFloat(style.borderLeftWidth) || 0) +
    (parseFloat(style.borderRightWidth) || 0);
  const scrollbarTakesSpace = el.offsetWidth - el.clientWidth - borders > 0;
  const overflows = el.scrollHeight > el.clientHeight;
  el.classList.toggle("wHelp-scrollable", overflows && scrollbarTakesSpace);
};
wHelpUserTexts.forEach((el) => {
  const sync = () => wHelpSyncScrollGutter(el);
  sync();

  // Viewport resize can change whether the popup's fields wrap onto more
  // lines (and so whether they overflow) even when nothing inside `.user-text`
  // itself fires a ResizeObserver callback in the same tick — always listen
  // for it, regardless of ResizeObserver support below.
  window.addEventListener("resize", sync);

  if (typeof ResizeObserver === "undefined") {
    return;
  }

  const resizeObserver = new ResizeObserver(sync);
  const observeChildren = () => {
    Array.from(el.children).forEach((child) => resizeObserver.observe(child));
  };
  // The wrapper itself — catches responsive/media-query driven size changes.
  resizeObserver.observe(el);
  // Every field inside it. `.user-text` is capped by `max-height`, so its OWN
  // box never changes size once content overflows — only its `scrollHeight`
  // does. A field resized (e.g. that <textarea> drag handle) changes ITS OWN
  // box without ever changing the wrapper's, so an observer on the wrapper
  // alone would never fire for that.
  observeChildren();

  // Fields can be added or removed at runtime (e.g. the admin's Form Fields
  // repeater). Re-sync and start observing any newly-added field so it's
  // covered by the same size-based detection above.
  if (typeof MutationObserver !== "undefined") {
    new MutationObserver(() => {
      observeChildren();
      sync();
    }).observe(el, { childList: true });
  }
});

const wHelpButtons = document.querySelectorAll(".wHelpButtons");
const wHelpChatAvailability = document.querySelector(".chat-availability");
const subtitleEl = document.querySelector(".info__title");


/******************** CLICK AND LEAD TRACKING ********************/
/*
 * Sends chat clicks (and form leads) to Google Analytics through gtag() and/or
 * the Google Tag Manager dataLayer, and to Meta Pixel, as set under
 * Settings → Analytics. Only trackers already on the page are used: nothing is
 * loaded from here.
 */
const wHelpTracking = chat_help_script.tracking || {};

function wHelpReadCookie(name) {
  const match = document.cookie.match(
    new RegExp("(?:^|; )" + name.replace(/[.$?*|{}()[\]\\/+^]/g, "\\$&") + "=([^;]*)"),
  );
  if (!match) return "";
  try {
    return decodeURIComponent(match[1]);
  } catch (e) {
    return match[1];
  }
}

// Fill in {number}, {group}, {title}, {currentTitle}, {url}, [url_param], [[cookie]].
function wHelpTrackingValue(value, context) {
  const query = new URLSearchParams(window.location.search);
  const vars = {
    number: context.number || "",
    group: context.group || "",
    title: wHelpTracking.siteTitle || "",
    currentTitle: document.title,
    url: window.location.href,
  };
  // One pass, so a filled-in value is never read as another variable.
  return String(value || "").replace(
    /\[\[([^\]]+)\]\]|\[([^\]]+)\]|\{(number|group|title|currentTitle|url)\}/g,
    (m, cookie, param, name) => {
      if (cookie) return wHelpReadCookie(cookie.trim());
      if (param) return query.get(param.trim()) || "";
      return vars[name];
    },
  );
}

function wHelpTrack(kind, context) {
  context = context || {};
  const params = {};
  (wHelpTracking.params || []).forEach((param) => {
    params[param.key] = wHelpTrackingValue(param.value, context);
  });

  if (wHelpTracking.ga) {
    const name = kind === "lead" ? wHelpTracking.leadEvent : wHelpTracking.event;
    const destination = wHelpTracking.destination || "gtag";
    if (destination !== "datalayer" && typeof window.gtag === "function") {
      window.gtag("event", name, params);
    }
    if (destination !== "gtag") {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push(Object.assign({ event: name }, params));
    }
  }

  if (wHelpTracking.pixel && typeof window.fbq === "function") {
    if (kind === "lead") {
      window.fbq("track", "Lead", params);
    } else if (wHelpTracking.pixelEvent && wHelpTracking.pixelEvent.custom) {
      window.fbq("trackCustom", wHelpTracking.pixelEvent.name, params);
    } else {
      window.fbq("track", "Contact", params);
    }
  }

  /*
   * For your own code: document.addEventListener("chat_help_event", (e) => …)
   * e.detail = { kind: "click" | "lead", params }
   */
  document.dispatchEvent(
    new CustomEvent("chat_help_event", { detail: { kind: kind, params: params } }),
  );
}

// One listener for every chat button, including ones added after page load.
document.addEventListener("click", function (e) {
  const btn = e.target.closest && e.target.closest(".chat_help_analytics");
  if (!btn) return;
  wHelpTrack("click", {
    number: btn.getAttribute("data-number") || "",
    group: btn.getAttribute("data-group") || "",
  });
});

/******************** 01. CURRENT TIME ********************/
if (wHelpCurrentTime) {
  const today = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  wHelpCurrentTime.innerText = `${pad(today.getHours())}:${pad(today.getMinutes())}`;
}

/******************** 02. OPEN BUTTON ********************/
const toggleChatBtn = () => {
  [...wHelp, ...wHelpMulti].forEach((item) =>
    item.classList.toggle("wHelp-show"),
  );
  wHelpVisitorToggled();
};
wHelpBubble.forEach((item) => {
  if (!noBubble) {
    item.addEventListener("click", toggleChatBtn);
  }
});

if (alternativeWHelpBubble.length > 0) {
  const elements = document.querySelectorAll(alternativeWHelpBubble);
  elements.forEach((item) => {
    if (!noBubble) {
      item.addEventListener("click", toggleChatBtn);
    }
  });
}

/******************** 02b. HEADER CLOSE BUTTON ********************/
document.querySelectorAll(".wHelp-popup-close").forEach((item) => {
  item.addEventListener("click", (e) => {
    e.preventDefault();
    [...wHelp, ...wHelpMulti].forEach((el) => el.classList.remove("wHelp-show"));
    wHelpVisitorToggled();
  });
});

/******************** 03. CHECK TERMS AND CONDITION ********************/
const initCheckboxState = () => {
  const checkboxValue = localStorage.getItem("wHelpCheckboxValue") === "true";
  if (checkboxValue) {
    wHelpCheckButton.forEach((btn) =>
      btn.classList.remove("condition__checked"),
    );
    wHelpCheckboxDiv.forEach((div) => (div.style.display = "none"));
  }
};

wHelpCheckbox.forEach((checkbox) => {
  checkbox.addEventListener("change", function () {
    if (this.checked) {
      localStorage.setItem("wHelpCheckboxValue", true);
      initCheckboxState();
    }
  });
});

initCheckboxState(); // Initialize checkbox state on load

/******************** 04. CHECK AVAILABILITY ********************/
/*
 * Agent hours are saved per weekday as "HH:mm-HH:mm" and checked in the
 * agent's timezone (or the visitor's when none is set). The browser's Intl API
 * gives the weekday and time in any IANA timezone, so no date library is
 * needed. A range whose end is before its start runs past midnight, e.g.
 * "22:00-02:00" covers Monday 22:00 to Tuesday 02:00. The same start and end
 * ("00:00-00:00") marks the day as closed.
 */
const WHELP_DAYS = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
];

const wHelpPad = (n) => String(n).padStart(2, "0");

// Weekday (0 = Sunday), minutes since midnight and date (YYYY-MM-DD) of a
// moment, by default now, in `timezone`.
function wHelpNow(timezone, date = new Date()) {
  try {
    const parts = {};
    new Intl.DateTimeFormat("en-US", {
      timeZone: timezone || undefined,
      weekday: "long",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(date)
      .forEach((part) => {
        parts[part.type] = part.value;
      });
    return {
      day: WHELP_DAYS.indexOf(String(parts.weekday).toLowerCase()),
      minutes: (parseInt(parts.hour, 10) % 24) * 60 + parseInt(parts.minute, 10),
      date: `${parts.year}-${parts.month}-${parts.day}`,
    };
  } catch (e) {
    // Unknown timezone name: fall back to the visitor's own clock.
    return {
      day: date.getDay(),
      minutes: date.getHours() * 60 + date.getMinutes(),
      date: `${date.getFullYear()}-${wHelpPad(date.getMonth() + 1)}-${wHelpPad(date.getDate())}`,
    };
  }
}

// "HH:mm-HH:mm" to [startMinutes, endMinutes], or null when empty or invalid.
function wHelpParseRange(range) {
  const match = /^\s*(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})\s*$/.exec(
    String(range || ""),
  );
  if (!match) return null;
  const start = parseInt(match[1], 10) * 60 + parseInt(match[2], 10);
  let end = parseInt(match[3], 10) * 60 + parseInt(match[4], 10);
  // Same start and end (the settings' way to mark a day off, "00:00-00:00"): closed.
  if (start === end) return null;
  if (end === 23 * 60 + 59) end = 24 * 60; // "…-23:59" means to the end of the day.
  return [start, end];
}

// Days since 1970 of a YYYY-MM-DD date, and back.
const wHelpDayNumber = (iso) => Math.round(Date.parse(`${iso}T00:00:00Z`) / 864e5);
const wHelpIsoDate = (number) => new Date(number * 864e5).toISOString().slice(0, 10);

/*
 * Whether the hours in `available` cover this moment and, when they don't, the
 * moment they start next. `holidays` is a list of [first day, last day] pairs
 * on which no hours start.
 */
function wHelpSchedule(available, timezone, holidays = []) {
  if (!available || typeof available !== "object") {
    return { online: available === null, next: null };
  }
  const now = wHelpNow(timezone);
  const today = wHelpDayNumber(now.date);
  // Hours that start `offset` days from today.
  const rangeOn = (offset) => {
    const iso = wHelpIsoDate(today + offset);
    if (holidays.some((days) => iso >= days[0] && iso <= days[1])) return null;
    const day = WHELP_DAYS[(((now.day + offset) % 7) + 7) % 7];
    const key = Object.keys(available).find((name) => name.toLowerCase() === day);
    return key ? wHelpParseRange(available[key]) : null;
  };

  const range = rangeOn(0);
  // Yesterday's hours may run past midnight into today.
  const before = rangeOn(-1);
  const online =
    (!!range &&
      now.minutes >= range[0] &&
      (range[1] <= range[0] || now.minutes < range[1])) ||
    (!!before && before[1] <= before[0] && now.minutes < before[1]);
  if (online) return { online: true, next: null };

  // A week covers every weekday; days off can push the next opening further.
  const last = holidays.length ? 400 : 7;
  for (let offset = 0; offset <= last; offset++) {
    const start = (rangeOn(offset) || [])[0];
    if (start === undefined || (offset === 0 && start <= now.minutes)) continue;
    let next = new Date(
      (Math.floor(Date.now() / 6e4) + offset * 1440 + start - now.minutes) * 6e4,
    );
    // The clocks may change before then: line it up with the agent's wall clock.
    const wall = wHelpNow(timezone, next);
    next = new Date(
      next.getTime() +
        ((today + offset - wHelpDayNumber(wall.date)) * 1440 + start - wall.minutes) * 6e4,
    );
    return { online: false, next: next };
  }
  return { online: false, next: null };
}

/******************** 05. OUTSIDE THE HOURS ********************/
/*
 * The chat's wrapper carries what to do while it is offline (data-wh-offline):
 * "message" keeps taking messages, "hide" hides the chat, and "block"
 * disables the send button.
 */
const wHelpPreview = !!chat_help_script.preview;

function wHelpOfflineConfig(root) {
  try {
    return Object.assign(
      { action: "block", holidays: [] },
      JSON.parse(root.getAttribute("data-wh-offline") || "{}"),
    );
  } catch (e) {
    return { action: "block", holidays: [] };
  }
}

// "Back at 9:00 AM", in the visitor's own timezone. Empty when it is off or unknown.
function wHelpBackText(config, next) {
  if (!config.back || !next) return "";
  const format = (options) => {
    try {
      return next.toLocaleString(document.documentElement.lang || undefined, options);
    } catch (e) {
      return next.toLocaleString(undefined, options); // Invalid lang attribute.
    }
  };
  const midnight = (date) => new Date(date).setHours(0, 0, 0, 0);
  const days = Math.round((midnight(next) - midnight(Date.now())) / 864e5);
  const time = format({
    hour: "numeric",
    minute: "2-digit",
    hourCycle: config.hour12 ? "h12" : "h23",
  });
  if (days < 1) return config.back.today.replace("%s", time);
  if (days === 1) return config.back.tomorrow.replace("%s", time);
  const day = format(days < 7 ? { weekday: "long" } : { day: "numeric", month: "long" });
  return config.back.day.replace("%1$s", day).replace("%2$s", time);
}

// Write the "back" text into its own line, added where it is first needed.
function wHelpShowBack(parent, className, text) {
  if (!parent) return;
  let line = parent.querySelector("." + className);
  if (!line) {
    if (!text) return;
    line = document.createElement("div");
    line.className = className;
    parent.appendChild(line);
  }
  if (line.textContent !== text) line.textContent = text;
}

// Schedule of an element with hours, checked in its own timezone.
function wHelpScheduleOf(el, attribute, holidays) {
  let hours = null;
  try {
    hours = JSON.parse(el.getAttribute(attribute));
  } catch (e) {
    hours = {};
  }
  return wHelpSchedule(hours, el.getAttribute("data-timezone"), holidays);
}

function wHelpSetState(el, online, away) {
  el.classList.toggle("avatar-active", online);
  el.classList.toggle("wHelp-away", !online && away);
  el.classList.toggle("avatar-inactive", !online && !away);
}

function wHelpHide(root, hide) {
  // Never pull an open chat away, and always show it in the admin preview.
  if (hide && (wHelpPreview || root.classList.contains("wHelp-show"))) return;
  root.classList.toggle("wHelp-offline-hidden", hide);
}

function wHelpRefreshHours() {
  // The floating chat.
  if (wHelpChatAvailability) {
    const root = wHelpChatAvailability;
    const config = wHelpOfflineConfig(root);
    const state = wHelpScheduleOf(root, "data-availability", config.holidays);
    const away = !state.online && config.action === "message";

    wHelpSetState(root, state.online, away);
    wHelpHide(root, !state.online && config.action === "hide");
    // Only the layout that is a link itself counts a click on the whole chat;
    // Single Agent counts its send button, and forms count a lead.
    root.classList.toggle(
      "chat_help_analytics",
      (state.online || away) && !wHelpCheckButton.length,
    );
    wHelpCheckButton.forEach((button) => {
      button.classList.toggle(
        "chat_help_analytics",
        (state.online || away) && !button.closest("form") && !button.querySelector("form"),
      );
    });
    if (subtitleEl) {
      subtitleEl.textContent = subtitleEl.getAttribute(
        state.online ? "data-online" : "data-offline",
      );
    }
    const back = state.online ? "" : wHelpBackText(config, state.next);
    wHelpShowBack(root.querySelector(".wHelp__popup--header .info"), "info__back", back);
  }

  // WooCommerce, shortcode, block and Elementor buttons keep their own hours.
  wHelpButtons.forEach((item) => {
    const state = wHelpScheduleOf(item, "data-availability");
    wHelpSetState(item, state.online, false);
    item.classList.toggle("chat_help_analytics", state.online);
  });
}

wHelpRefreshHours();
// Hours start and end while a page is open.
setInterval(wHelpRefreshHours, 30000);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) wHelpRefreshHours();
});

/******************** 06. MULTI USER LIST ********************/
const handleUserList = () => {
  const wHelpSearchInfo =
    wHelpMultiPopupContent?.getAttribute("data-search") === "true";
  const isGrid = document
    .querySelector(".wHelp-multi")
    ?.classList.contains("wHelp-grid");

  if (wHelpUserAvailability.length) {
    if (wHelpSearchInfo) wHelpMultiPopupContent.classList.add("wHelp-search");
    if (wHelpUserAvailability.length > (isGrid ? 4 : 3))
      wHelpMultiPopupContent.classList.add("wHelp-scroll");
  }
};
handleUserList();


/******************** 07. MULTI USER SEARCH ********************/
function searchUser() {
  const input = document.getElementById("search-input").value.toUpperCase();
  const users = document
    .getElementById("multi-user")
    .getElementsByClassName("user");

  Array.from(users).forEach((user) => {
    const name = user
      .querySelector(".user__info--name")
      .textContent.toUpperCase();
    user.style.display = name.includes(input) ? "" : "none";
  });
}

/******************** 10. ADD SUBJECT OR BODY TEXT ********************/
(function ($) {
  /* ========================
     COMMON UTIL FUNCTIONS
  ======================== */
  function getBrowserName() {
    const ua = navigator.userAgent;
    if (ua.includes("Firefox")) return "Firefox";
    if (ua.includes("SamsungBrowser")) return "Samsung Internet";
    if (ua.includes("Opera") || ua.includes("OPR")) return "Opera";
    if (ua.includes("Edg")) return "Edge";
    if (ua.includes("Chrome")) return "Chrome";
    if (ua.includes("Safari")) return "Safari";
    return "Unknown";
  }

  function getUserData() {
    return {
      device: /Mobi|Android/i.test(navigator.userAgent) ? "Mobile" : "Desktop",
      browser: getBrowserName(),
      platform: navigator.platform,
      screen: screen.width + "x" + screen.height,
      language: navigator.language,
      vendor: navigator.vendor,
      url: window.location.href,
      referrer: document.referrer,
      ip: chat_help_frontend_scripts.ip,
    };
  }

  /* ========================
     GROUP MODAL (CLIPBOARD + PASTE INSTRUCTIONS)
  ======================== */
  function wHelpCopyToClipboard(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard
        .writeText(text)
        .catch(wHelpLegacyCopy.bind(null, text));
    }
    wHelpLegacyCopy(text);
    return Promise.resolve();
  }

  function wHelpLegacyCopy(text) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "-1000px";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
    } catch (err) {}
    document.body.removeChild(ta);
  }

  function wHelpEscapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function wHelpCloseGroupModal() {
    const modal = document.querySelector(".wHelp-group-modal");
    if (modal) modal.parentNode.removeChild(modal);
    document.removeEventListener("keydown", wHelpGroupModalEsc);
  }

  function wHelpGroupModalEsc(e) {
    if (e.key === "Escape") wHelpCloseGroupModal();
  }

  const WHELP_MODAL_STYLE_VARS = [
    "--wHelp-color-primary",
    "--wHelp-color-secondary",
    "--text-color",
    "--text-hover-color",
  ];
  function wHelpExtractStyleVars(el) {
    const out = {};
    const src = el && (el[0] || el);
    if (!src || !src.style) return out;
    WHELP_MODAL_STYLE_VARS.forEach((name) => {
      const v = src.style.getPropertyValue(name);
      if (v) out[name] = v.trim();
    });
    return out;
  }
  function wHelpStyleAttr(styleVars) {
    const parts = [];
    WHELP_MODAL_STYLE_VARS.forEach((name) => {
      if (styleVars && styleVars[name]) parts.push(name + ":" + styleVars[name]);
    });
    return parts.length
      ? ' style="' + wHelpEscapeHtml(parts.join(";")) + '"'
      : "";
  }

  function wHelpShowGroupCopyModal(groupUrl, message, styleVars) {
    wHelpCloseGroupModal();
    wHelpCopyToClipboard(message || "");

    const wrap = document.createElement("div");
    wrap.className = "wHelp-group-modal";
    wrap.innerHTML =
      '<div class="wHelp-group-modal__overlay"></div>' +
      '<div class="wHelp-group-modal__dialog"' + wHelpStyleAttr(styleVars) + ' role="dialog" aria-modal="true">' +
        '<button type="button" class="wHelp-group-modal__close" aria-label="Close">&times;</button>' +
        '<h3 class="wHelp-group-modal__title">Message copied!</h3>' +
        '<p class="wHelp-group-modal__desc">Your message has been copied to the clipboard. Please paste it manually into the WhatsApp group chat.</p>' +
        '<div class="wHelp-group-modal__instructions">' +
          '<p><strong>Desktop:</strong></p>' +
          '<p>Press <kbd>Ctrl&nbsp;+&nbsp;V</kbd> (Windows) or <kbd>Cmd&nbsp;+&nbsp;V</kbd> (Mac) in the message input field.</p>' +
          '<p><strong>Mobile:</strong></p>' +
          '<p>Long-press in the message input field and select "Paste".</p>' +
        '</div>' +
        '<a class="wHelp-group-modal__cta" href="' + wHelpEscapeHtml(groupUrl) + '" target="_blank" rel="noopener">GO TO WHATSAPP</a>' +
      '</div>';

    document.body.appendChild(wrap);

    wrap
      .querySelector(".wHelp-group-modal__overlay")
      .addEventListener("click", wHelpCloseGroupModal);
    wrap
      .querySelector(".wHelp-group-modal__close")
      .addEventListener("click", wHelpCloseGroupModal);
    wrap
      .querySelector(".wHelp-group-modal__cta")
      .addEventListener("click", function () {
        setTimeout(wHelpCloseGroupModal, 50);
      });
    document.addEventListener("keydown", wHelpGroupModalEsc);
  }

  /*
   * Variation the shopper picked in the product page add-to-cart form, sent
   * with form submissions so {productAttributes} names that variation.
   */
  function wHelpVariationId() {
    return $("form.variations_form input[name=\"variation_id\"]").first().val() || "";
  }

  /* ========================
     WHATSAPP NAVIGATION
  ======================== */
  /*
   * Open the WhatsApp URL honouring the "Open in New Tab" setting.
   *
   * Both form flows only learn the URL after an AJAX round-trip, and a
   * window.open() made from an async callback has lost the click's user
   * activation — browsers then block the popup, or fall back to navigating the
   * current tab, which is exactly the "WhatsApp opens in the same tab and the
   * visitor leaves the site" report. So the tab is claimed SYNCHRONOUSLY while
   * the submit handler is still running (wHelpOpenTarget) and only pointed at
   * the real URL once the response lands (wHelpNavigate).
   *
   * If the browser blocks even the synchronous open (hard popup blocker),
   * handle.win is null and we fall back to a plain window.open with the
   * configured target, which is no worse than the old behaviour.
   */
  function wHelpOpenTarget() {
    const target = chat_help_frontend_scripts.open_in_new_tab || "_blank";
    if (target !== "_blank") return { target: target, win: null };
    let win = null;
    try {
      win = window.open("", "_blank");
    } catch (e) {
      win = null;
    }
    return { target: target, win: win };
  }

  function wHelpNavigate(handle, url) {
    if (!url) {
      if (handle && handle.win) handle.win.close();
      return;
    }
    if (handle && handle.win && !handle.win.closed) {
      handle.win.location.href = url;
      return;
    }
    window.open(url, (handle && handle.target) || "_blank");
  }

  /* ========================
     FORM VALIDATION
  ======================== */
  /*
   * Uses the browser's own field checks (required, type="email", …) instead of
   * a validation library. The look is unchanged: an invalid field gets the
   * `error` class and a `label.error` after it, whose text is the field's
   * custom validation message (its title) or the browser's own message.
   */
  function wHelpFieldError(field) {
    // Hidden fields are skipped, as the old validation library did.
    if (!field.willValidate || !field.getClientRects().length) return "";
    field.setCustomValidity("");
    // validity.valid reads the state without firing "invalid" events
    // (checkValidity() would, and the listener below would loop).
    if (field.validity.valid) return "";
    return field.getAttribute("title") || field.validationMessage;
  }

  function wHelpShowFieldError(field) {
    const message = wHelpFieldError(field);
    const errorId = (field.id || field.name) + "-error";
    let label = document.getElementById(errorId);
    if (!message) {
      field.classList.remove("error");
      field.removeAttribute("aria-invalid");
      if (label) label.parentNode.removeChild(label);
      return true;
    }
    field.classList.add("error");
    field.setAttribute("aria-invalid", "true");
    if (!label) {
      label = document.createElement("label");
      label.id = errorId;
      label.className = "error";
      label.setAttribute("for", field.id);
      field.insertAdjacentElement("afterend", label);
    }
    label.textContent = message;
    field.setAttribute("aria-describedby", errorId);
    return false;
  }

  function wHelpValidateForm(form) {
    form.setAttribute("novalidate", "novalidate");
    form.dataset.wHelpValidated = "1";
    let firstInvalid = null;
    Array.prototype.forEach.call(
      form.querySelectorAll("input, select, textarea"),
      (field) => {
        if (!wHelpShowFieldError(field) && !firstInvalid) firstInvalid = field;
      },
    );
    if (firstInvalid) firstInvalid.focus();
    return !firstInvalid;
  }

  // After the first submit, re-check a field as the visitor fixes it.
  $(document).on(
    "input change",
    "form#wHelp_form [name], form#agent_input [name]",
    function () {
      if (this.form && this.form.dataset.wHelpValidated) wHelpShowFieldError(this);
    },
  );

  // The browser's own error bubbles are replaced by the labels above.
  document
    .querySelectorAll("form#wHelp_form, form#agent_input")
    .forEach((form) => form.setAttribute("novalidate", "novalidate"));

  // Forms added later (e.g. loaded by AJAX) may still trigger the browser's
  // own check before ours: show our labels instead of its bubbles.
  document.addEventListener(
    "invalid",
    function (e) {
      const form = e.target && e.target.form;
      if (!form || !form.matches("form#wHelp_form, form#agent_input")) return;
      e.preventDefault();
      // One "invalid" event fires per bad field: validate the form once.
      if (form.dataset.wHelpChecking) return;
      form.dataset.wHelpChecking = "1";
      setTimeout(() => delete form.dataset.wHelpChecking, 0);
      wHelpValidateForm(form);
    },
    true,
  );

  /* ========================
     FORM SUBMIT (GLOBAL)
  ======================== */
  $(document).on("submit", "form#wHelp_form", function (e) {
    e.preventDefault();
    const form = $(this);
    if (!wHelpValidateForm(this)) return;

    // Claimed here, while the submit gesture is still active — see wHelpOpenTarget.
    const waTab = wHelpOpenTarget();

    const submit_btn = form.find(".wHelp__send-message");
    const number = submit_btn.data("number") || "";
    const group = submit_btn.data("group") || "";
    const whatsAppType = submit_btn.data("type") || "number";
    const formData = form.serialize();
    const userInfo = getUserData();
    const currentUrl = window.location.href;
    const currentTitle = document.title;
    let product_attr = form.data("product_attr");
    let agentName = $(document).find(".wHelp_bubble .info__name").text().trim();

    $.post(
      chat_help_frontend_scripts.ajaxurl,
      {
        action: "handle_form_submission",
        data: formData,
        userInfo,
        nonce: chat_help_frontend_scripts.nonce,
        product_id: product_attr,
        variation_id: wHelpVariationId(),
        current_url: currentUrl,
        current_title: currentTitle,
        agentName: agentName,
        number: number,
        group: group,
        type: whatsAppType,
      },
      (response) => {
        if (response.success) {
          const data = response.data;
          if (wHelpTracking.lead) wHelpTrack("lead", { number: number, group: group });
          if (data.type === "group") {
            // The group flow shows a copy modal instead of navigating, so the
            // tab claimed on submit is not needed.
            if (waTab.win && !waTab.win.closed) waTab.win.close();
            wHelpShowGroupCopyModal(
              data.whatsAppURL,
              data.message,
              wHelpExtractStyleVars(submit_btn),
            );
            form[0].reset();
          } else {
            wHelpNavigate(waTab, data.whatsAppURL);
            form[0].reset();
          }
        } else {
          if (waTab.win && !waTab.win.closed) waTab.win.close();
          alert("Error processing request.");
        }
      },
    ).fail(() => {
      if (waTab.win && !waTab.win.closed) waTab.win.close();
      alert("Unexpected error occurred.");
    });
  });
  $(document).on("submit", "form#agent_input", function (e) {
    e.preventDefault();
    const form = $(this);
    if (!wHelpValidateForm(this)) return;

    // Claimed here, while the submit gesture is still active — see wHelpOpenTarget.
    const waTab = wHelpOpenTarget();

    const submit_btn = form.find(".send_agent_with_input");

    const number = submit_btn.data("number") || "";
    const group = submit_btn.data("group") || "";
    const whatsAppType = submit_btn.data("type") || "number";
    const formData = form.serialize();
    const userInfo = getUserData();
    const currentUrl = window.location.href;
    const currentTitle = document.title;
    let product_attr = form.data("product_attr");
    let agentName = $(document).find(".wHelp_bubble .info__name").text().trim();

    $.post(
      chat_help_frontend_scripts.ajaxurl,
      {
        action: "handle_form_submission",
        data: formData,
        userInfo,
        nonce: chat_help_frontend_scripts.nonce,
        product_id: product_attr,
        variation_id: wHelpVariationId(),
        current_url: currentUrl,
        current_title: currentTitle,
        agentName: agentName,
        number: number,
        group: group,
        type: whatsAppType,
      },
      (response) => {
        if (response.success) {
          const data = response.data;
          if (wHelpTracking.lead) wHelpTrack("lead", { number: number, group: group });
          if (data.type === "group") {
            // The group flow shows a copy modal instead of navigating, so the
            // tab claimed on submit is not needed.
            if (waTab.win && !waTab.win.closed) waTab.win.close();
            wHelpShowGroupCopyModal(
              data.whatsAppURL,
              data.message,
              wHelpExtractStyleVars(submit_btn),
            );
            form[0].reset();
          } else {
            wHelpNavigate(waTab, data.whatsAppURL);
            form[0].reset();
          }
        } else {
          if (waTab.win && !waTab.win.closed) waTab.win.close();
          alert("Error processing request.");
        }
      },
    ).fail(() => {
      if (waTab.win && !waTab.win.closed) waTab.win.close();
      alert("Unexpected error occurred.");
    });
  });
})(jQuery);

/******************** 11. OPEN THE POPUP BY ITSELF ********************/
const wHelpAuto = Object.assign(
  { trigger: "delay", scroll: 50, pages: 3, repeat: "closed", days: 3 },
  chat_help_script.autoOpen,
);

// Browser storage may be blocked: then every page starts fresh.
function wHelpStore(kind, key, value) {
  try {
    const store = window[kind + "Storage"];
    if (value === undefined) return store.getItem(key);
    store.setItem(key, String(value));
  } catch (e) {}
  return null;
}
const wHelpDaysSince = (key) => {
  const time = parseInt(wHelpStore("local", key), 10);
  return time ? (Date.now() - time) / 864e5 : Infinity;
};

// Called when the visitor opens or closes the popup.
let wHelpTouched = false;
function wHelpVisitorToggled() {
  wHelpTouched = true;
  if (wHelpPreview) return;
  const open = [...wHelp, ...wHelpMulti].some((el) => el.classList.contains("wHelp-show"));
  if (!open) wHelpStore("local", "wHelpClosed", Date.now());
}

function wHelpMayAutoOpen() {
  if (wHelpTouched) return false; // The visitor already opened or closed it here.
  if (wHelpPreview) return true;
  if (wHelpAuto.repeat === "always") return true;
  if (wHelpAuto.repeat === "visit") return !wHelpStore("session", "wHelpAutoOpened");
  if (wHelpAuto.repeat === "days") return wHelpDaysSince("wHelpAutoOpened") >= wHelpAuto.days;
  return wHelpDaysSince("wHelpClosed") >= 1; // "closed": leave it closed for a day.
}

let wHelpAutoDone = false;
function wHelpAutoOpen() {
  if (wHelpAutoDone || !wHelpMayAutoOpen()) return;
  const chats = [...wHelp, ...wHelpMulti].filter(
    (el) => !el.classList.contains("wHelp-offline-hidden"),
  );
  if (!chats.length) return;
  wHelpAutoDone = true;
  chats.forEach((el) => el.classList.add("wHelp-show"));
  if (wHelpPreview) return;
  wHelpStore("session", "wHelpAutoOpened", 1);
  wHelpStore("local", "wHelpAutoOpened", Date.now());
}

if (parseInt(chat_help_script.autoShowPopup, 10)) {
  const delay = parseInt(chat_help_script.autoOpenPopupTimeout, 10) || 0;
  const openAfterDelay = () => (delay > 0 ? setTimeout(wHelpAutoOpen, delay) : wHelpAutoOpen());

  if (wHelpPreview) {
    openAfterDelay();
  } else if (wHelpAuto.trigger === "scroll") {
    const onScroll = () => {
      const page = document.documentElement;
      const room = page.scrollHeight - window.innerHeight;
      // A page that fits the screen can't be scrolled: it is seen in full.
      if (room > 0 && (window.scrollY / room) * 100 < wHelpAuto.scroll) return;
      window.removeEventListener("scroll", onScroll);
      wHelpAutoOpen();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    // Images still loading would make the page look short.
    if (document.readyState === "complete") onScroll();
    else window.addEventListener("load", onScroll);
  } else {
    openAfterDelay();
  }
}

document.addEventListener("DOMContentLoaded", function () {
  const urlParams = new URLSearchParams(window.location.search);
  const activeTab = urlParams.get("tab");

  if (activeTab) {
    document.querySelectorAll("#tab-menu a").forEach((tab) => {
      tab.classList.remove("active");
    });
    const targetTab = document.querySelector(`[data-id="${activeTab}-tab"]`);
    if (targetTab) {
      targetTab.classList.add("active");
      const section = document.querySelector(`#${activeTab}`);
      if (section) {
        section.scrollIntoView({ behavior: "smooth" });
      }
    }
  }
});


window.searchUser = searchUser;
})();
