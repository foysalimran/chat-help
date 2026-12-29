import {
  FileText,
  Paintbrush,
  Type as TypeIcon,
  Settings as SettingsIcon,
  Settings2,
  SlidersHorizontal,
  BarChart3,
  Webhook,
  Code2,
  KeyRound,
  LayoutTemplate,
  MousePointerClick,
  Layers,
  HardDrive,
  Store,
  Package,
  ShoppingCart,
  CreditCard,
  PartyPopper,
  Eye,
  Link2,
  Wrench,
  ArrowLeftRight,
} from "lucide-react";

/**
 * Best-effort lucide icon for a tab/section title. Used as the rail icon
 * whenever a schema's `icon` (an `icofont-*` class) is missing or no longer
 * exists in the current font subset — see isValidIcofontIcon in
 * data/icofontIcons.js — so a section never renders with no icon at all, and
 * distinct sections never end up sharing the same generic fallback glyph.
 */
export function sectionTabIcon(title = "") {
  const t = title.toLowerCase();
  if (t.includes("general")) return Settings2;
  if (t.includes("header") || t.includes("footer")) return LayoutTemplate;
  if (t.includes("button")) return MousePointerClick;
  if (t.includes("content")) return FileText;
  // "Appearance" and "Visibility" are the current tab names; "style" and
  // "other" are their former ones, kept so a schema that still uses the old
  // wording (or a translation that lands closer to it) keeps its own glyph
  // instead of dropping to the generic gear — which is what happened to both
  // tabs the moment they were renamed.
  if (t.includes("appearance") || t.includes("style")) return Paintbrush;
  if (t.includes("visibilit")) return Eye;
  if (t.includes("typograph")) return TypeIcon;
  if (t.includes("pagination") || t.includes("display")) return SlidersHorizontal;
  if (t.includes("other")) return Layers;
  if (t.includes("backup")) return HardDrive;
  if (t.includes("analytic")) return BarChart3;
  if (t.includes("webhook")) return Webhook;
  // "WhatsApp URL" and "Advanced" are the current names of the two sections
  // that used to be "Advanced Controls" and "Additional CSS & JS" — matched
  // ahead of the code rule so "Advanced" (which holds the code editors) still
  // lands on the code glyph rather than the generic gear.
  if (t.includes("import") || t.includes("export")) return ArrowLeftRight;
  if (t.includes("url")) return Link2;
  // "Advanced" holds the code editors AND the plugin-data switch, so a code
  // glyph named only half of it — and it read as a duplicate beside the other
  // code-ish sections.
  if (t.includes("advanced")) return Wrench;
  if (t.includes("css") || t.includes("js") || t.includes("code")) return Code2;
  if (t.includes("licen")) return KeyRound;
  if (t.includes("shop")) return Store;
  if (t.includes("product")) return Package;
  if (t.includes("cart")) return ShoppingCart;
  if (t.includes("checkout")) return CreditCard;
  if (t.includes("thank")) return PartyPopper;
  return SettingsIcon;
}
