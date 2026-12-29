import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PanelLeft } from "lucide-react";

import { Card } from "@/components/ui/card";
import SectionSidebar from "@/components/settings/SectionSidebar";
import { useResponsiveCollapse } from "@/hooks/useResponsiveCollapse";
import { sectionTabIcon } from "@/lib/sectionTabIcon";
import { restUrl } from "@/lib/utils";
import { buildModel } from "@/lib/settingsModel";
import { getCachedSchema, setCachedSchema } from "@/lib/settingsSchemaCache";
import { __ } from "@/lib/i18n";
import {
  Play,
  FileText,
  LifeBuoy,
  Star,
  ExternalLink,
  Clapperboard,
  Check,
  X,
  Download,
  Clock,
  ArrowUpRight,
  Plus,
  ArrowRight,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// WhatsApp brand teal — the accent the reference (domain-for-sale) reserves
// for its own brand blue. The comparison-table header uses the darker shade.
const BRAND = "#128c7e";

const helpCfg = () => window.chatHelpAdmin || {};
const img = (file) => {
  const cfg = window.chatHelpAdmin || {};
  return `${cfg.dirUrl || ""}src/Admin/HelpPage/assets/images/${file}`;
};
const asset = (file) => {
  const cfg = window.chatHelpAdmin || {};
  return `${cfg.dirUrl || ""}src/Admin/assets/images/${file}`;
};

const LIST = "PL_Vf9qsWW464iHsUNf_miA1fIf9Iy3aGQ";

const VIDEOS = [
  {
    id: "RNwVAoGQssI",
    title: __("WhatsApp Chat Help — Overview & Getting Started", "chat-help"),
    duration: "3:19",
  },
  {
    id: "B_xfMNOLP2A",
    title: __("How to Configure Single Form Layout in WhatsApp Chat Help", "chat-help"),
    duration: "7:03",
  },
  {
    id: "UT1oc5QLtts",
    title: __("How to Add Floating WhatsApp Button to WordPress", "chat-help"),
    duration: "6:16",
  },
  {
    id: "QD0PWP6YuSs",
    title: __("How to Add WhatsApp Button on WooCommerce Product Page", "chat-help"),
    duration: "4:22",
  },
];

const PRO_FEATURES = [
  {
    text: __("Multi-Agent & Multi-Agent Form Layouts", "chat-help"),
    hot: true,
  },
  {
    text: __("Unlimited Form Fields for Single Form", "chat-help"),
    hot: true,
  },
  {
    text: __("Dark & Night Bubble Layout Modes", "chat-help"),
    hot: false,
  },
  {
    text: __("Webhooks & Traffic Breakdown Analytics", "chat-help"),
    hot: true,
  },
  {
    text: __("Icon Library & Custom Icon Uploads", "chat-help"),
    hot: false,
  },
  {
    text: __("Automatic Updates & Priority Support", "chat-help"),
    hot: false,
  },
];

const LITE_VS_PRO = [
  { feature: __("All Free Version Features", "chat-help"), free: true, pro: true },
  { feature: __("Amazing Floating Chat Layouts.", "chat-help"), free: "4", pro: "6", hot: true },
  { feature: __("Multi-agents layout.", "chat-help"), free: false, pro: true, hot: true },
  { feature: __("Advanced button layout.", "chat-help"), free: false, pro: true, isNew: true },
  { feature: __("Single form layout's forms fields", "chat-help"), free: "2", pro: __("Unlimited", "chat-help"), isNew: true, hot: true },
  { feature: __("List All Leads Inside Leads Menu", "chat-help"), free: true, pro: true },
  { feature: __("Export Leads As CSV", "chat-help"), free: true, pro: true },
  { feature: __("Advanced Filtering For Leads", "chat-help"), free: true, pro: true },
  {
    feature: __("Import & Export (Settings, Chats & Leads)", "chat-help"),
    free: true,
    pro: true,
    isNew: true,
  },
  { feature: __("Assign Chats To Specific Pages, Posts & Taxonomies", "chat-help"), free: true, pro: true },
  { feature: __("Transform it to your current timezone", "chat-help"), free: true, pro: true },
  { feature: __("Time based availablity for agents", "chat-help"), free: true, pro: true },
  { feature: __("GDPR Compliance", "chat-help"), free: true, pro: true },
  { feature: __("Footer Content Change Option", "chat-help"), free: false, pro: true },
  { feature: __("Icons For Send Message Button", "chat-help"), free: "6", pro: __("Library + upload", "chat-help") },
  { feature: __("Icons For Circle Button", "chat-help"), free: "6", pro: __("Library + upload", "chat-help") },
  { feature: __("Transition Effect for Circle Icon", "chat-help"), free: "1", pro: "4" },
  { feature: __("Visibility by option(s)", "chat-help"), free: "2", pro: "8" },
  { feature: __("Icons For Circle Button Close", "chat-help"), free: "5", pro: __("Library + upload", "chat-help") },
  { feature: __("Send Button Color Option", "chat-help"), free: false, pro: true },
  { feature: __("Webhooks Intregation", "chat-help"), free: false, pro: true },
  { feature: __("Dark and Night Layout Mode", "chat-help"), free: false, pro: true },
  { feature: __("Right and Middle for Bubble", "chat-help"), free: false, pro: true },
  { feature: __("Shortcode Buttons", "chat-help"), free: true, pro: true },
  { feature: __("WooCommerce Buttons", "chat-help"), free: true, pro: true },
  { feature: __("WooCommerce Buttons Style", "chat-help"), free: "2", pro: "3" },
  { feature: __("Single Product Button Positions", "chat-help"), free: "4", pro: "14" },
  { feature: __("Gutenberg Button Blocks", "chat-help"), free: true, pro: true },
];

const PRO_PLUGINS = [
  {
    name: __("WhatsApp ChatHelp - Chat Support Plugin For WordPress", "chat-help"),
    desc: __("Add a WhatsApp chat button to your WordPress site so visitors can reach you instantly. Unlock multi-agent layouts, unlimited form fields, and full traffic analytics with Pro.", "chat-help"),
    url: "https://wpchathelp.com/pricing/",
    icon: img("chat-logo.png"),
  },
  {
    name: __("Darkify - WordPress Dark Mode Plugin", "chat-help"),
    desc: __("Darkify – is an extremely advanced dark mode plugin for any WordPress website. The plugin has the option to enable a dark mode switcher for the front end and also WordPress admin.", "chat-help"),
    url: "https://darkifywp.com/pricing/",
    icon: asset("dark-sun.svg"),
  },
  {
    name: __("Eventful - Event Showcase Addon for The Events Calendar", "chat-help"),
    desc: __("With Eventful, you can effortlessly create intelligent layouts for The Events Calendar plugin, effectively addressing and resolving compatibility issues that may arise.", "chat-help"),
    url: "https://wpeventful.com/pricing/",
    icon: asset("eventful.webp"),
  },
  {
    name: __("WordPress Domain For Sale Plugin", "chat-help"),
    desc: __("Turn parked or for-sale domains into professional landing pages that capture buyer offers, with built-in analytics and escrow-ready workflows.", "chat-help"),
    url: "https://wpdomainforsale.com/pricing",
    icon: asset("domain-for-sale-icon.webp"),
  },
  {
    name: __("Better Chat Support - WordPress Chat Plugin", "chat-help"),
    desc: __("Add a Facebook Messenger live chat button to your WordPress site and connect with visitors in real time to turn them into loyal customers.", "chat-help"),
    url: "https://betterchatsupport.com/",
    icon: asset("messenger.webp"),
  },
  {
    name: __("GreetPlayer – Video Player, Video Bubble, Audio Player & Lead Capture", "chat-help"),
    desc: __("Video and audio player, floating video bubble and playlists with call-to-action buttons and built-in analytics.", "chat-help"),
    url: "https://greetplayer.com/pricing/",
    icon: asset("greet-logo.webp"),
  },
];

const TESTIMONIALS = [
  {
    name: "Mohsin Alam",
    title: __("Awesome Plugin for WhatsApp Floating Chat & WooCommerce Order", "chat-help"),
    url: "https://wordpress.org/support/plugin/chat-help/reviews/",
    text: __("This plugin worked great for my website, Order Via WhatsApp. It also provides a floating chat icon, which is helpful as well. Thanks", "chat-help"),
    avatar: "mohsin-alam.png",
  },
  {
    name: "Uomiguel",
    title: __("The plugin works perfectly and the team is very professional", "chat-help"),
    url: "https://wordpress.org/support/plugin/chat-help/reviews/",
    text: __("I purchased the Pro version and the experience has been excellent. The plugin works perfectly and the team is very professional. I requested a couple of new features and they developed them without any issues and in a short time. Support is fast, helpful, and truly listens to customers. Highly recommended.", "chat-help"),
    avatar: "user_image.jpg",
  },
  {
    name: "Crowandravener",
    title: __("Great admin UI and responsive support", "chat-help"),
    url: "https://wordpress.org/support/plugin/chat-help/reviews/",
    text: __("The plugin is really easy to use for it's good admin UI also the support is very responsive. I got my answer with solution within few hours.", "chat-help"),
    avatar: "user_image.jpg",
  },
];

const TABS = [
  { key: "get-start", label: __("Get Started", "chat-help") },
  { key: "recommended", label: __("Recommended", "chat-help") },
  { key: "lite-to-pro", label: __("Lite Vs Pro", "chat-help") },
  { key: "pro-plugins", label: __("Pro Plugins", "chat-help") },
];


// ── Pro Promo Card ───────────────────────────────────────────────────────────
function ProPromoCard({ demoUrl, onSeeComparison }) {
  return (
    <aside className="overflow-hidden rounded-xl border border-border bg-card ">
      <div className="bg-gradient-to-b from-primary/5 to-card px-6 pb-6 pt-6">
        <h3 className="m-0 text-[15px] font-extrabold leading-snug text-foreground">
          {__("Go Pro & Unlock More!", "chat-help")} 🚀
        </h3>
        <p className="mb-0 mt-2 text-sm leading-relaxed text-muted-foreground">
          {__("Unlock the full potential of WhatsApp Chat Help to convert visitors into customers.", "chat-help")}
        </p>
        <ul className="m-0 mt-5 list-none space-y-3 p-0">
          {PRO_FEATURES.map((feat, i) => (
            <li key={i} className="flex items-start gap-2.5 text-sm font-medium text-foreground">
              <span className="mt-px shrink-0 text-base leading-none text-primary">✦</span>
              <span>{feat.text}{feat.hot ? " 🔥" : ""}</span>
            </li>
          ))}
        </ul>
        <div className="mt-6 flex flex-wrap items-center gap-4">
          <a
            href={`${demoUrl}pricing/?ref=1`}
            target="_blank"
            rel="noreferrer"
            style={{ backgroundColor: BRAND }}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg px-4 py-2.5 text-sm font-bold text-white bg-primary no-underline transition-opacity hover:text-white hover:opacity-90"
          >
            👑 {__("Upgrade to Pro", "chat-help")}
          </a>
          <button
            type="button"
            onClick={onSeeComparison}
            className="text-sm font-semibold text-muted-foreground underline decoration-border underline-offset-2 transition-colors hover:text-foreground"
          >
            {__("Lite vs Pro", "chat-help")}
          </button>
        </div>
      </div>
    </aside>
  );
}

// ── Reviews Showcase ─────────────────────────────────────────────────────────
function ReviewCard({ review }) {
  return (
    <article className="relative flex h-full flex-col rounded-xl border border-border bg-card p-5 ">
      <span className="absolute right-4 top-4 text-[32px] leading-none text-border">❝</span>
      <div className="flex text-amber-400">
        {Array.from({ length: 5 }).map((_, i) => (
          <Star key={i} className="size-[13px]" fill="currentColor" />
        ))}
      </div>
      <a
        href={review.url}
        target="_blank"
        rel="noreferrer"
        className="relative z-10 mb-1.5 mt-3 block text-sm font-bold leading-snug text-foreground no-underline hover:text-primary"
      >
        {review.title}
      </a>
      <p className="relative z-10 m-0 line-clamp-4 text-sm leading-relaxed text-muted-foreground">{review.text}</p>
      <div className="mt-5 flex items-center gap-3 border-t border-border/50 pt-4">
        <img
          src={img(review.avatar)}
          alt={review.name}
          className="h-9 w-9 rounded-full bg-muted object-cover"
        />
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold text-foreground">{review.name}</div>
          <a
            href="https://wordpress.org/support/plugin/chat-help/reviews/"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-[11px] font-medium text-primary no-underline hover:underline"
          >
            {__("Verified on WordPress.org", "chat-help")} <ExternalLink size={10} />
          </a>
        </div>
      </div>
    </article>
  );
}

function ReviewsShowcase() {
  return (
    <div>
      <div className="text-center">
        <h2 className="mb-0 mt-1 text-2xl font-bold text-foreground">
          {__("What our users are saying", "chat-help")}
        </h2>
        <div className="mt-2 flex items-center justify-center gap-2">
          <div className="flex text-amber-400">
            {Array.from({ length: 5 }).map((_, i) => (
              <Star key={i} className="size-4" fill="currentColor" />
            ))}
          </div>
          <span className="text-sm font-semibold text-foreground">5.0</span>
          <span className="text-sm text-muted-foreground">{__("from 9 reviews", "chat-help")}</span>
        </div>
      </div>
      {/* Measured against the column these sit in, not the window: that column
          is ~770px on a 1500px screen once the WP menu, the settings rail and
          the sidebar have taken their share, so a 64rem threshold never fired
          and three reviews stayed stacked 2 + 1. */}
      <div className="mt-6 grid gap-4 @xl:grid-cols-2 @3xl:grid-cols-3">
        {TESTIMONIALS.map((t) => (
          <ReviewCard key={t.name} review={t} />
        ))}
      </div>
      <div className="mt-5 text-center">
        <a
          href="https://wordpress.org/support/plugin/chat-help/reviews/"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-4 py-2 text-xs font-semibold text-muted-foreground no-underline transition-colors hover:border-border hover:bg-muted/50"
        >
          {__("Read all reviews", "chat-help")} <ArrowRight className="size-3.5" />
        </a>
      </div>
    </div>
  );
}

// ── Feature Cell (Lite vs Pro table) ─────────────────────────────────────────
function FeatureCell({ value }) {
  if (value === true) return <Check className="mx-auto size-5 text-green-600" />;
  if (value === false) return <X className="mx-auto size-5 text-red-400" />;
  return <span className="font-semibold">{value}</span>;
}

// ── Feature badges (Hot / New pills, from the classic Help page) ─────────────
function FeatureBadges({ row }) {
  if (!row.hot && !row.isNew) return null;
  return (
    <span className="ml-2 inline-flex items-center gap-1 align-middle">
      {row.isNew && (
        <span
          style={{ backgroundColor: BRAND }}
          className="rounded px-1.5 py-0.5 text-[10px] font-bold uppercase leading-none tracking-wide text-white bg-primary"
        >
          {__("New", "chat-help")}
        </span>
      )}
      {row.hot && (
        <span className="rounded bg-red-500 px-1.5 py-0.5 text-[10px] font-bold uppercase leading-none tracking-wide text-white">
          {__("Hot", "chat-help")}
        </span>
      )}
    </span>
  );
}

// ── Star Rating (plugin cards) ───────────────────────────────────────────────
function StarRating({ rating, count }) {
  const stars = Math.round((rating || 0) / 20);
  return (
    <span className="inline-flex items-center gap-1">
      <span className="inline-flex text-amber-500">
        {Array.from({ length: 5 }).map((_, i) => (
          <Star key={i} className="size-3.5" fill={i < stars ? "currentColor" : "none"} />
        ))}
      </span>
      {count != null && (
        <span className="text-xs text-muted-foreground">({count})</span>
      )}
    </span>
  );
}

function timeSince(ts) {
  const seconds = Math.floor(Date.now() / 1000 - ts);
  const intervals = [
    [31536000, "year"],
    [2592000, "month"],
    [604800, "week"],
    [86400, "day"],
  ];
  for (const [s, label] of intervals) {
    const count = Math.floor(seconds / s);
    if (count >= 1) return `${count} ${label}${count > 1 ? "s" : ""} ago`;
  }
  return "just now";
}

// ── Recommended Plugins ──────────────────────────────────────────────────────
function RecommendedPlugins() {
  const [plugins, setPlugins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionStatus, setActionStatus] = useState({});
  const cfg = helpCfg();

  const fetchPlugins = useCallback(() => {
    if (!cfg.restUrl) { setLoading(false); return; }
    fetch(`${cfg.restUrl}/help/recommended-plugins`, {
      headers: { "X-WP-Nonce": cfg.nonce },
      credentials: "same-origin",
    })
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => { setPlugins(data); setLoading(false); })
      .catch(() => setLoading(false));
  }, [cfg.restUrl, cfg.nonce]);

  useEffect(() => { fetchPlugins(); }, [fetchPlugins]);

  const installPlugin = useCallback(
    async (slug) => {
      setActionStatus((prev) => ({ ...prev, [slug]: "installing" }));
      try {
        const res = await fetch(`${cfg.restUrl}/help/install-plugin`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-WP-Nonce": cfg.nonce },
          body: JSON.stringify({ slug }),
        });
        const data = await res.json();
        if (!res.ok || !data.success) throw new Error(data.message || "Install failed");
        setPlugins((prev) => prev.map((p) => (p.slug === slug ? { ...p, is_installed: true } : p)));
        setActionStatus((prev) => ({ ...prev, [slug]: null }));
      } catch {
        setActionStatus((prev) => ({ ...prev, [slug]: "error" }));
      }
    },
    [cfg.restUrl, cfg.nonce],
  );

  const activatePlugin = useCallback(
    async (slug) => {
      setActionStatus((prev) => ({ ...prev, [slug]: "activating" }));
      try {
        const res = await fetch(`${cfg.restUrl}/help/activate-plugin`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-WP-Nonce": cfg.nonce },
          body: JSON.stringify({ slug }),
        });
        const data = await res.json();
        if (!res.ok || !data.success) throw new Error(data.message || "Activate failed");
        setPlugins((prev) => prev.map((p) => (p.slug === slug ? { ...p, is_active: true } : p)));
        setActionStatus((prev) => ({ ...prev, [slug]: null }));
      } catch {
        setActionStatus((prev) => ({ ...prev, [slug]: "error" }));
      }
    },
    [cfg.restUrl, cfg.nonce],
  );

  if (loading) {
    return (
      <div className="@container grid gap-4 @3xl:grid-cols-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="animate-pulse rounded-xl border border-border bg-card p-5">
            <div className="flex gap-4">
              <div className="h-16 w-16 shrink-0 rounded-lg bg-muted" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-2/3 rounded bg-muted" />
                <div className="h-3 w-full rounded bg-muted" />
                <div className="h-3 w-4/5 rounded bg-muted" />
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (!plugins.length) {
    return (
      <p className="text-center text-muted-foreground">
        {__("No recommended plugins found.", "chat-help")}
      </p>
    );
  }

  return (
    <div className="@container grid gap-4 @3xl:grid-cols-2">
      {plugins.map((plugin) => (
        <div
          key={plugin.slug}
          className="flex flex-col overflow-hidden rounded-xl border border-border bg-card transition-all hover:border-border/80 "
        >
          <div className="flex gap-4 p-5">
            <img
              src={plugin.icon}
              alt={plugin.name}
              className="h-16 w-16 shrink-0 rounded-lg border border-border/50 bg-muted/50 object-cover"
              loading="lazy"
              onError={(e) => { e.currentTarget.style.display = "none"; }}
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-3">
                <a
                  href={plugin.details_url}
                  className="thickbox open-plugin-details-modal text-sm font-bold leading-snug text-foreground no-underline hover:text-primary"
                >
                  {plugin.name}
                </a>
                <div className="shrink-0">
                  {plugin.is_active ? (
                    <span className="inline-flex items-center gap-1.5 rounded-md border border-green-200 bg-green-50 px-3 py-1.5 text-xs font-semibold text-green-700">
                      <Check size={13} /> {__("Active", "chat-help")}
                    </span>
                  ) : plugin.is_installed ? (
                    <button
                      type="button"
                      disabled={actionStatus[plugin.slug] === "activating"}
                      onClick={() => activatePlugin(plugin.slug)}
                      style={{ backgroundColor: BRAND }}
                      className="inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60 bg-primary"
                    >
                      {actionStatus[plugin.slug] === "activating"
                        ? __("Activating…", "chat-help")
                        : __("Activate", "chat-help")}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={actionStatus[plugin.slug] === "installing"}
                      onClick={() => installPlugin(plugin.slug)}
                      className="inline-flex items-center gap-1.5 rounded-md border border-primary bg-card px-3.5 py-1.5 text-xs font-semibold text-primary transition-colors hover:bg-primary/10 disabled:opacity-60"
                    >
                      <Download size={12} />
                      {actionStatus[plugin.slug] === "installing"
                        ? __("Installing…", "chat-help")
                        : actionStatus[plugin.slug] === "error"
                          ? __("Retry", "chat-help")
                          : __("Install Now", "chat-help")}
                    </button>
                  )}
                </div>
              </div>
              <p className="mb-0 mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                {plugin.short_description}
              </p>
              <p className="mb-0 mt-0.5 text-[11px] text-muted-foreground">
                {__("By", "chat-help")}{" "}
                <a
                  href="https://themeatelier.net/"
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium text-muted-foreground no-underline hover:underline"
                >
                  ThemeAtelier
                </a>
              </p>
            </div>
          </div>
          <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-border/50 bg-muted/40 px-5 py-3 text-[11px] text-muted-foreground">
            <StarRating rating={plugin.rating} count={plugin.num_ratings} />
            {plugin.active_installs > 0 && (
              <span className="inline-flex items-center gap-1">
                <Download size={11} />
                {Number(plugin.active_installs).toLocaleString()}+{" "}
                {__("active", "chat-help")}
              </span>
            )}
            {plugin.version && <span>v{plugin.version}</span>}
            {plugin.last_updated && (
              <span className="inline-flex items-center gap-1">
                <Clock size={11} /> {timeSince(plugin.last_updated)}
              </span>
            )}
            <a
              href={plugin.details_url}
              className="thickbox open-plugin-details-modal ml-auto inline-flex items-center gap-0.5 font-medium text-primary no-underline hover:underline"
            >
              {__("More Details", "chat-help")} <ArrowUpRight size={12} />
            </a>
          </div>
        </div>
      ))}
    </div>
  );
}

const SOCIAL_LINKS = [
  {
    href: "https://www.facebook.com/ThemeAtelier/",
    label: "Facebook",
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" width="16" height="16" aria-hidden="true">
        <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
      </svg>
    ),
  },
  {
    href: "https://x.com/intent/follow?screen_name=themeatelier",
    label: "X (Twitter)",
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" width="15" height="15" aria-hidden="true">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.746l7.73-8.835L1.254 2.25H8.08l4.259 5.632L18.244 2.25zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77z" />
      </svg>
    ),
  },
  {
    href: "https://profiles.wordpress.org/themeatelier/#content-plugins",
    label: "WordPress",
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" fill="currentColor" width="16" height="16" aria-hidden="true"><path d="M256 8C119.3 8 8 119.2 8 256c0 136.7 111.3 248 248 248s248-111.3 248-248C504 119.2 392.7 8 256 8zM33 256c0-32.3 6.9-63 19.3-90.7l106.4 291.4C84.3 420.5 33 344.2 33 256zm223 223c-21.9 0-43-3.2-63-9.1l66.9-194.4 68.5 187.8c.5 1.1 1 2.1 1.6 3.1-23.1 8.1-48 12.6-74 12.6zm30.7-327.5c13.4-.7 25.5-2.1 25.5-2.1 12-1.4 10.6-19.1-1.4-18.4 0 0-36.1 2.8-59.4 2.8-21.9 0-58.7-2.8-58.7-2.8-12-.7-13.4 17.7-1.4 18.4 0 0 11.4 1.4 23.4 2.1l34.7 95.2L200.6 393l-81.2-241.5c13.4-.7 25.5-2.1 25.5-2.1 12-1.4 10.6-19.1-1.4-18.4 0 0-36.1 2.8-59.4 2.8-4.2 0-9.1-.1-14.4-.3C109.6 73 178.1 33 256 33c58 0 110.9 22.2 150.6 58.5-1-.1-1.9-.2-2.9-.2-21.9 0-37.4 19.1-37.4 39.6 0 18.4 10.6 33.9 21.9 52.3 8.5 14.8 18.4 33.9 18.4 61.5 0 19.1-7.3 41.2-17 72.1l-22.2 74.3-80.7-239.6zm81.4 297.2l68.1-196.9c12.7-31.8 17-57.2 17-79.9 0-8.2-.5-15.8-1.5-22.9 17.4 31.8 27.3 68.2 27.3 107 0 82.3-44.6 154.1-110.9 192.7z"></path></svg>
    ),
  },
  {
    href: "https://www.youtube.com/@themeatelier",
    label: "YouTube",
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" width="17" height="17" aria-hidden="true">
        <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
      </svg>
    ),
  },
];

// ── Help Footer ──────────────────────────────────────────────────────────────
function HelpFooter() {
  return (
    <footer className="border-t border-border bg-card pb-6">
      <div className="mx-auto flex max-w-[90rem] flex-col items-center gap-3 px-6 py-7 text-center">
        <p className="m-0 text-sm text-muted-foreground">
          {__("Made With", "chat-help")}{" "}
          <span className="text-red-500">❤</span>{" "}
          {__("By the Team", "chat-help")}{" "}
          <a
            href="https://themeatelier.net/"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-primary no-underline hover:underline"
          >
            ThemeAtelier
          </a>
        </p>
        <p className="m-0 text-xs text-muted-foreground">
          {__("Get connected with", "chat-help")}
        </p>
        <ul className="m-0 flex list-none items-center gap-3 p-0">
          {SOCIAL_LINKS.map((s) => (
            <li key={s.label}>
              <a
                href={s.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={s.label}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-muted text-muted-foreground no-underline transition-all"
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = BRAND;
                  e.currentTarget.style.color = "#fff";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = "";
                  e.currentTarget.style.color = "";
                }}
              >
                {s.icon}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}

// ── Main Help Component ──────────────────────────────────────────────────────
function HelpContent({ activeTab, setActiveTab }) {
  const [activeId, setActiveId] = useState(VIDEOS[0].id);

  const cfg = helpCfg();
  const demoUrl = cfg.demoUrl || "https://wpchathelp.com/";

  return (
    <div>

      {/* Main content */}
      <main className="@container mx-auto max-w-[90rem] px-4 py-8">

        {/* ── Get Started ─────────────────────────────────────────────────── */}
        {activeTab === "get-start" && (
          <div className="grid items-start gap-6 @5xl:grid-cols-[minmax(0,1fr)_320px] @7xl:grid-cols-[minmax(0,1fr)_400px]">
            {/* Left column (2 cols wide) */}
            <div className="@container flex min-w-0 flex-col gap-6">
              {/* Welcome card */}
              <section className="@container rounded-xl border border-border bg-card p-7 ">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <h1 className="m-0 flex flex-wrap items-center gap-x-2 gap-y-1 text-balance text-[26px] font-bold leading-tight text-foreground">
                      {__("Welcome to WhatsApp Chat Help!", "chat-help")}
                      {helpCfg().version && (
                        <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-bold text-muted-foreground">
                          {helpCfg().version}
                        </span>
                      )}
                    </h1>
                    <p className="m-0 mt-3 text-sm leading-relaxed text-muted-foreground">
                      {__("Thank you for installing WhatsApp Chat Help! These videos will help you get started with the plugin. Enjoy!", "chat-help")}
                    </p>
                  </div>
                  <a
                    href={`https://www.youtube.com/playlist?list=${LIST}`}
                    target="_blank"
                    rel="noreferrer"
                    className="hidden shrink-0 items-center gap-1.5 text-sm font-semibold text-muted-foreground no-underline hover:text-foreground @md:inline-flex"
                  >
                    <Clapperboard className="size-4" />
                    ThemeAtelier
                  </a>
                </div>

                <div className="mt-5 mb-5 border-b border-border" />

                <div className="grid gap-4 @3xl:grid-cols-[minmax(0,1fr)_280px]">
                  {/* iframe */}
                  <div className="relative bg-black rounded" style={{ paddingBottom: "56.25%", height: 0 }}>
                    <iframe
                      key={activeId}
                      className="absolute left-0 top-0 size-full border-0 rounded"
                      src={`https://www.youtube.com/embed/${activeId}?list=${LIST}`}
                      title={__("WhatsApp Chat Help Video", "chat-help")}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      referrerPolicy="strict-origin-when-cross-origin"
                      allowFullScreen
                    />
                  </div>

                  {/* Playlist */}
                  <div className="flex flex-col gap-1.5 bg-muted/20">
                    {VIDEOS.map((v) => {
                      const active = v.id === activeId;
                      return (
                        <button
                          key={v.id}
                          onClick={() => setActiveId(v.id)}
                          className={cn(
                            "flex w-full cursor-pointer items-start gap-3 rounded-lg p-2 text-left transition-all",
                            active
                              ? "bg-card ring-1 ring-primary/30"
                              : "hover:bg-card/70",
                          )}
                        >
                          <div className="relative h-[52px] w-[92px] shrink-0 overflow-hidden rounded-md bg-slate-800">
                            <img
                              src={`https://img.youtube.com/vi/${v.id}/mqdefault.jpg`}
                              alt={v.title}
                              className="block size-full object-cover"
                              onError={(e) => {
                                e.currentTarget.style.display = "none";
                              }}
                            />
                            <div
                              className={cn(
                                "absolute inset-0 flex items-center justify-center text-white transition-colors",
                                active ? "bg-primary/30" : "bg-black/40",
                              )}
                            >
                              <span className="flex size-6 items-center justify-center rounded-full bg-white/90 text-primary">
                                <Play className="size-3 fill-current" />
                              </span>
                            </div>
                            <span className="absolute bottom-1 right-1 rounded bg-black/75 px-1 text-[10px] font-medium text-white">
                              {v.duration}
                            </span>
                          </div>

                          <div className="min-w-0 flex-1 pt-0.5">
                            <p
                              className={cn(
                                "m-0 overflow-hidden text-xs font-semibold leading-snug",
                                active ? "text-primary" : "text-foreground",
                              )}
                              style={{
                                display: "-webkit-box",
                                WebkitLineClamp: 3,
                                WebkitBoxOrient: "vertical",
                              }}
                            >
                              {v.title}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </section>

              {/* Reviews */}
              <ReviewsShowcase />
            </div>

            {/* Right sidebar */}
            <div className="flex flex-col gap-4">
              <ProPromoCard
                demoUrl={demoUrl}
                onSeeComparison={() => setActiveTab("lite-to-pro")}
              />

              {/* Documentation */}
              <div className="rounded-xl border border-border bg-card p-5 ">
                <div className="mb-3 flex items-center gap-2.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <FileText size={20} />
                  </div>
                  <h3 className="m-0 text-[15px] font-bold text-foreground">
                    {__("Documentation", "chat-help")}
                  </h3>
                </div>
                <p className="mb-4 mt-0 text-sm text-muted-foreground">
                  {__("Explore WhatsApp Chat Help plugin capabilities in our enriched documentation.", "chat-help")}
                </p>
                <Button size="sm" variant="outline" asChild>
                  <a href={`${demoUrl}docs/?ref=1`} target="_blank" rel="noreferrer">
                    {__("Browse Now", "chat-help")}
                  </a>
                </Button>
              </div>

              {/* Technical Support */}
              <div className="rounded-xl border border-border bg-card p-5 ">
                <div className="mb-3 flex items-center gap-2.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-orange-50 text-orange-500">
                    <LifeBuoy size={20} />
                  </div>
                  <h3 className="m-0 text-[15px] font-bold text-foreground">
                    {__("Technical Support", "chat-help")}
                  </h3>
                </div>
                <p className="mb-4 mt-0 text-sm text-muted-foreground">
                  {__("For personalized assistance, reach out to our skilled support team for prompt help.", "chat-help")}
                </p>
                <Button size="sm" variant="outline" asChild>
                  <a href="https://wordpress.org/support/plugin/chat-help/" target="_blank" rel="noreferrer">
                    {__("Get Support", "chat-help")}
                  </a>
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* ── Recommended ─────────────────────────────────────────────────── */}
        {activeTab === "recommended" && (
          <div className="space-y-6">
            <div>
              <h2 className="m-0 text-xl font-bold text-foreground">
                {__("Enhance your Website with our Free Robust Plugins", "chat-help")}
              </h2>
              <p className="m-0 mt-1 text-sm text-muted-foreground">
                {__("Free, high-quality plugins by ThemeAtelier — install in one click.", "chat-help")}
              </p>
            </div>
            <RecommendedPlugins />
          </div>
        )}

        {/* ── Lite vs Pro ─────────────────────────────────────────────────── */}
        {activeTab === "lite-to-pro" && (
          <div className="space-y-8">
            {/* Header */}
            <div>
              <h2 className="m-0 text-xl font-bold text-foreground">
                {__("Lite vs Pro Comparison", "chat-help")}
              </h2>
              <p className="m-0 mt-1 text-sm text-muted-foreground">
                {__("Get WhatsApp Chat Help Pro today and unlock all the powerful features.", "chat-help")}
              </p>
            </div>

            {/* Comparison table */}
            <div className="overflow-hidden rounded-xl border border-border ">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-white bg-primary">
                      <th className="px-5 py-4 text-left text-xs font-semibold uppercase tracking-wide">
                        {__("Features", "chat-help")}
                      </th>
                      <th className="w-32 px-4 py-4 text-center text-sm font-semibold">
                        {__("Lite", "chat-help")}
                      </th>
                      <th className="w-32 px-4 py-4 text-center text-sm font-semibold">
                        🚀 {__("PRO", "chat-help")}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-card">
                    {LITE_VS_PRO.map((row, i) => (
                      <tr
                        key={i}
                        className="border-b border-border last:border-0 even:bg-primary/5"
                      >
                        <td className="px-5 py-5 text-foreground">
                          {row.feature}
                          <FeatureBadges row={row} />
                        </td>
                        <td className="px-4 py-5 text-center border-l border-r border-border"><FeatureCell value={row.free} /></td>
                        <td className="px-4 py-5 text-center"><FeatureCell value={row.pro} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Upgrade CTA */}
            <div className="rounded-xl border border-border bg-card p-8 text-center">
              <h3 className="m-0 mb-2 text-xl font-bold text-foreground">
                {__("Upgrade To PRO & Enjoy Advanced Features!", "chat-help")}
              </h3>
              <p className="m-0 mb-6 text-sm text-muted-foreground">
                {__("Over 50,000 websites already use WhatsApp ChatHelp to talk to their visitors. Join them!", "chat-help")}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <a
                  href={`${demoUrl}pricing/?ref=1`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg bg-primary px-6 py-3 text-sm font-bold text-primary-foreground no-underline transition-opacity hover:opacity-90 hover:text-primary-foreground"
                >
                  {__("Upgrade to Pro Now!", "chat-help")}
                </a>
                  <a className="inline-flex items-center gap-2 rounded-lg border border-primary px-6 py-3 text-sm font-bold text-primary no-underline transition-colors hover:bg-primary hover:text-primary-foreground" href={`${demoUrl}features?ref=1`} target="_blank" rel="noreferrer">
                    {__("See All Features", "chat-help")}
                  </a>
                  <a className="inline-flex items-center gap-2 rounded-lg border border-primary px-6 py-3 text-sm font-bold text-primary no-underline transition-colors hover:bg-primary hover:text-primary-foreground" href={`${demoUrl}#demo`} target="_blank" rel="noreferrer">
                    {__("Pro Live Demo", "chat-help")}
                  </a>
              </div>
              <p className="m-0 mt-3 text-xs text-muted-foreground">
                {__("14-Day No-Questions-Asked", "chat-help")}{" "}
                <a
                  href="https://themeatelier.net/refund-policy/"
                  target="_blank"
                  rel="noreferrer"
                  className="text-primary no-underline hover:underline"
                >
                  {__("Refund Policy", "chat-help")}
                </a>
              </p>
            </div>

            {/* Reviews */}
            <ReviewsShowcase />
          </div>
        )}

        {/* ── Pro Plugins ─────────────────────────────────────────────────── */}
        {activeTab === "pro-plugins" && (
          <div className="space-y-6">
            <h2 className="m-0 text-xl font-bold text-foreground mb-4">
              {__("Upgrade your Website with our High-quality Plugins!", "chat-help")}
            </h2>
            <div className="grid gap-5 @lg:grid-cols-2 @4xl:grid-cols-3">
              {PRO_PLUGINS.map((plugin) => (
                <a
                  key={plugin.name}
                  href={plugin.url}
                  target="_blank"
                  rel="noreferrer"
                  className="group flex h-full flex-col overflow-hidden rounded-xl border border-border bg-card p-6 no-underline transition-all hover:border-primary "
                >
                  <img
                    src={plugin.icon}
                    alt={plugin.name}
                    className="mb-4 h-16 w-16"
                    loading="lazy"
                  />
                  <h4 className="m-0 mb-2 text-[15px] font-bold leading-snug text-foreground group-hover:text-primary">
                    {plugin.name}
                  </h4>
                  <p className="m-0 line-clamp-3 text-sm text-muted-foreground">{plugin.desc}</p>
                  <div className="mt-auto pt-4">
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary">
                      {__("Learn More", "chat-help")} <ArrowUpRight size={12} />
                    </span>
                  </div>
                </a>
              ))}
            </div>
          </div>
        )}
      </main>

      <HelpFooter />
    </div>
  );
}

/**
 * Get Help, rendered INSIDE the settings shell — the section rail on the left,
 * a toolbar on top carrying this page's own tabs and the upgrade call to
 * action. "Get Help" is a row in that rail, so landing here without it would
 * strand the reader with no way back into the sections; choosing one navigates
 * into the settings routes.
 */
export default function Help() {
  const navigate = useNavigate();
  const cfg = helpCfg();
  const demoUrl = cfg.demoUrl || "https://wpchathelp.com/";
  const [activeTab, setActiveTab] = useState("get-start");
  const [schema, setSchema] = useState(() => getCachedSchema("ch_settings") || []);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, toggleCollapsed] = useResponsiveCollapse(
    "chp_settings_sidebar_collapsed_ch_settings",
  );

  useEffect(() => {
    let cancelled = false;
    fetch(restUrl(cfg.restUrl, "/settings/ch_settings"), {
      headers: { "X-WP-Nonce": cfg.nonce },
    })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error())))
      .then((d) => {
        if (cancelled) return;
        setSchema(d.schema || []);
        setCachedSchema("ch_settings", d.schema);
      })
      // The rail is navigation, not content: if the schema cannot be read the
      // page still shows its help, just without the section list.
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [cfg.restUrl, cfg.nonce]);

  const railNodes = useMemo(
    () =>
      buildModel(schema).rail.map((node) => ({
        ...node,
        icon: sectionTabIcon(node.title),
        iconClass: node.icon,
      })),
    [schema],
  );

  return (
    <Card className="relative overflow-clip rounded-none p-0">
      <div className="ch-settings-row flex items-start bg-muted dark:bg-background">
        {railNodes.length > 0 && (
          <SectionSidebar
            title={__("Settings", "chat-help")}
            rail={railNodes}
            active="help"
            onSelect={(id) => {
              setMobileOpen(false);
              if (id) navigate(`/settings?section=${id}`);
            }}
            collapsed={collapsed}
            onToggleCollapsed={toggleCollapsed}
            mobileOpen={mobileOpen}
            setMobileOpen={setMobileOpen}
            sticky
            showHelp
          />
        )}

        <div className="min-w-0 flex-1">
          {/* Toolbar — the settings toolbar's height and divider, carrying the
              page's tabs on the left and the upgrade CTA on the right. */}
          <div className="ch-below-header flex min-h-15.25 flex-wrap items-center justify-between gap-3 border-b bg-card px-4 py-2">
            <div className="flex min-w-0 items-center gap-2">
              {railNodes.length > 0 && (
                <button
                  type="button"
                  onClick={() => setMobileOpen((o) => !o)}
                  aria-expanded={mobileOpen}
                  aria-label={__("Open sections", "chat-help")}
                  className="flex cursor-pointer items-center text-muted-foreground transition-colors hover:text-foreground md:hidden"
                >
                  <PanelLeft className="size-5" />
                </button>
              )}
              <div
                role="tablist"
                className="flex min-w-0 items-center gap-6 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                {TABS.map((tab) => {
                  const active = activeTab === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveTab(tab.key)}
                      className={`-mb-px inline-flex shrink-0 cursor-pointer items-center whitespace-nowrap border-b-2 bg-transparent px-1 py-3 text-sm font-medium transition-colors ${
                        active
                          ? "border-primary text-primary"
                          : "border-transparent text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <a
              href={`${demoUrl}pricing/?ref=1`}
              target="_blank"
              rel="noreferrer"
              className="hidden shrink-0 items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground no-underline transition-opacity hover:opacity-90 sm:inline-flex"
            >
              🚀 {__("Upgrade To Pro!", "chat-help")}
            </a>
          </div>

          <HelpContent activeTab={activeTab} setActiveTab={setActiveTab} />
        </div>
      </div>
    </Card>
  );
}
