import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Pipette } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { __ } from "@/lib/i18n";
import {
  clamp,
  hsvToRgb,
  parseColor,
  parseColorSafe,
  FALLBACK_HSVA,
  hsvaToHex,
  formatColor,
  detectFormat,
} from "@/lib/color";

/**
 * A composable HSV/alpha color picker (gradient area + hue/alpha sliders +
 * eyedropper + a format-aware text field) — the standard shadcn-ecosystem
 * "Color Picker" block, vendored as local source the same way every other
 * primitive in `components/ui/` is.
 *
 * Value in/out is a single CSS color string. It accepts and emits HEX
 * (`#rrggbb` / `#rrggbbaa`), RGB (`rgb()` / `rgba()`) and HSL (`hsl()` /
 * `hsla()`); the format is chosen by the output selector and defaults to the
 * format of the incoming value (HEX for anything unrecognised). Because every
 * color field stores whatever string this emits and the frontend applies it
 * straight into a CSS custom property — where all three formats are valid —
 * this stays fully backward compatible: an existing `#rrggbb` value loads,
 * displays and (if untouched) re-saves as the exact same hex.
 */

const ColorPickerContext = createContext(null);

function useColorPickerContext() {
  const ctx = useContext(ColorPickerContext);
  if (!ctx) {
    throw new Error(
      "ColorPicker.* components must be rendered inside <ColorPicker>",
    );
  }
  return ctx;
}

/** Root — owns HSVA + output-format state, converting to/from the `value`
 *  string at the boundary. */
function ColorPicker({ value, onChange, className, children }) {
  const [hsva, setHsvaState] = useState(() => parseColorSafe(value));
  const [format, setFormatState] = useState(() => detectFormat(value));

  // `setHsva()` round-trips through `onChange` -> the parent updates `value`
  // -> this effect fires again. Without this guard, that echo re-parses our
  // OWN just-emitted string and clobbers the in-progress drag state with a
  // lossy reparse (hue/alpha quantise on the way out and back in).
  const lastEmitted = useRef(value);
  // Read inside setHsva without stale-closing over `format`.
  const formatRef = useRef(format);

  useEffect(() => {
    if (value === lastEmitted.current) return;
    lastEmitted.current = value;
    setHsvaState(parseColorSafe(value));
    // An externally-changed value may be in a different format (e.g. a saved
    // `rgba(...)` loading into the picker) — follow it so the selector and
    // text field show the format the stored value is actually in.
    const nextFormat = detectFormat(value);
    formatRef.current = nextFormat;
    setFormatState(nextFormat);
  }, [value]);

  const emit = useCallback(
    (nextHsva, nextFormat) => {
      const out = formatColor(nextHsva, nextFormat);
      lastEmitted.current = out;
      onChange?.(out);
    },
    [onChange],
  );

  const setHsva = useCallback(
    (patch) => {
      setHsvaState((prev) => {
        const next = { ...prev, ...patch };
        emit(next, formatRef.current);
        return next;
      });
    },
    [emit],
  );

  const setFormat = useCallback(
    (next) => {
      formatRef.current = next;
      setFormatState(next);
      // Re-emit the current color in the newly-chosen format, so switching the
      // selector rewrites the stored value (e.g. HEX -> RGB) without changing
      // the color itself.
      setHsvaState((prev) => {
        emit(prev, next);
        return prev;
      });
    },
    [emit],
  );

  const ctx = useMemo(
    () => ({ hsva, setHsva, format, setFormat }),
    [hsva, setHsva, format, setFormat],
  );

  return (
    <ColorPickerContext.Provider value={ctx}>
      <div className={cn("w-full space-y-3", className)}>{children}</div>
    </ColorPickerContext.Provider>
  );
}

/** Shared 1-D drag/keyboard track used by both the hue and alpha sliders. */
function PointerTrack({
  value,
  max,
  onChange,
  className,
  trackStyle,
  thumbStyle,
  label,
}) {
  const ref = useRef(null);
  const [dragging, setDragging] = useState(false);

  const updateFromClientX = useCallback(
    (clientX) => {
      if (!ref.current) return;
      const rect = ref.current.getBoundingClientRect();
      const x = clamp(clientX - rect.left, 0, rect.width);
      onChange((x / rect.width) * max);
    },
    [onChange, max],
  );

  useEffect(() => {
    if (!dragging) return undefined;
    const onMove = (e) => updateFromClientX(e.clientX);
    const onUp = () => setDragging(false);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  }, [dragging, updateFromClientX]);

  const pct = max && Number.isFinite(value) ? (value / max) * 100 : 0;

  return (
    <div
      ref={ref}
      role="slider"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Number.isFinite(value) ? Math.round(value) : 0}
      tabIndex={0}
      className={cn(
        "relative h-3 w-full cursor-pointer rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
        className,
      )}
      style={trackStyle}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        setDragging(true);
        updateFromClientX(e.clientX);
      }}
      onKeyDown={(e) => {
        const step = max / 100;
        if (e.key === "ArrowRight" || e.key === "ArrowUp") {
          e.preventDefault();
          onChange(clamp(value + step, 0, max));
        } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
          e.preventDefault();
          onChange(clamp(value - step, 0, max));
        }
      }}
    >
      <div
        className="pointer-events-none absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.25)]"
        style={{ left: `${pct}%`, ...thumbStyle }}
      />
    </div>
  );
}

/** 2-D saturation/value gradient area with a draggable thumb. */
function ColorPickerSelection({ className }) {
  const { hsva, setHsva } = useColorPickerContext();
  const ref = useRef(null);
  const [dragging, setDragging] = useState(false);

  const updateFromPoint = useCallback(
    (clientX, clientY) => {
      if (!ref.current) return;
      const rect = ref.current.getBoundingClientRect();
      const x = clamp(clientX - rect.left, 0, rect.width);
      const y = clamp(clientY - rect.top, 0, rect.height);
      setHsva({ s: (x / rect.width) * 100, v: 100 - (y / rect.height) * 100 });
    },
    [setHsva],
  );

  useEffect(() => {
    if (!dragging) return undefined;
    const onMove = (e) => updateFromPoint(e.clientX, e.clientY);
    const onUp = () => setDragging(false);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  }, [dragging, updateFromPoint]);

  return (
    <div
      ref={ref}
      role="application"
      aria-label={__("Saturation and brightness", "chat-help")}
      className={cn("relative h-44 w-full cursor-crosshair rounded-md", className)}
      style={{
        backgroundImage:
          "linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, transparent)",
        backgroundColor: `hsl(${hsva.h}, 100%, 50%)`,
      }}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        setDragging(true);
        updateFromPoint(e.clientX, e.clientY);
      }}
    >
      <div
        className="pointer-events-none absolute size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.25)]"
        style={{ left: `${hsva.s}%`, top: `${100 - hsva.v}%` }}
      />
    </div>
  );
}

/** Rainbow hue slider (0–360°). */
function ColorPickerHue({ className }) {
  const { hsva, setHsva } = useColorPickerContext();
  return (
    <PointerTrack
      className={className}
      label={__("Hue", "chat-help")}
      value={hsva.h}
      max={360}
      onChange={(h) => setHsva({ h })}
      trackStyle={{
        backgroundImage:
          "linear-gradient(to right, #f00 0%, #ff0 17%, #0f0 33%, #0ff 50%, #00f 67%, #f0f 83%, #f00 100%)",
      }}
      thumbStyle={{ backgroundColor: `hsl(${hsva.h}, 100%, 50%)` }}
    />
  );
}

/** Alpha slider (0–100%), over a checkerboard so transparency is visible. */
function ColorPickerAlpha({ className }) {
  const { hsva, setHsva } = useColorPickerContext();
  const [r, g, b] = hsvToRgb(hsva.h, hsva.s, hsva.v);
  return (
    <PointerTrack
      className={className}
      label={__("Opacity", "chat-help")}
      value={hsva.a * 100}
      max={100}
      onChange={(pct) => setHsva({ a: pct / 100 })}
      trackStyle={{
        backgroundImage: `linear-gradient(to right, transparent, rgb(${r}, ${g}, ${b})), repeating-conic-gradient(#8886 0% 25%, transparent 0% 50%)`,
        backgroundSize: "100% 100%, 10px 10px",
      }}
      thumbStyle={{ backgroundColor: `rgba(${r}, ${g}, ${b}, ${hsva.a})` }}
    />
  );
}

/** Native EyeDropper API trigger (Chromium-based browsers only; disabled elsewhere). */
function ColorPickerEyeDropper({ className }) {
  const { setHsva } = useColorPickerContext();
  const supported = typeof window !== "undefined" && "EyeDropper" in window;

  const pick = async () => {
    if (!supported) return;
    try {
      const eyeDropper = new window.EyeDropper();
      const result = await eyeDropper.open();
      const parsed = parseColor(result.sRGBHex);
      if (parsed) setHsva({ h: parsed.h, s: parsed.s, v: parsed.v });
    } catch {
      /* user cancelled the pick — nothing to do */
    }
  };

  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      className={cn("size-8 shrink-0", className)}
      onClick={pick}
      disabled={!supported}
      title={__("Pick color from screen", "chat-help")}
      aria-label={__("Pick color from screen", "chat-help")}
    >
      <Pipette className="size-3.5" />
    </Button>
  );
}

/**
 * Default swatch strip — the one-click shortcuts for the picks people actually
 * make most (the neutrals at both ends of a light/dark pair, then one step
 * around the hue wheel). Deliberately kept to a single row so the popover
 * doesn't grow taller.
 */
const DEFAULT_SWATCHES = [
  "#000000",
  "#ffffff",
  "#64748b",
  "#ef4444",
  "#f59e0b",
  "#eab308",
  "#22c55e",
  "#3b82f6",
  "#8b5cf6",
];

/**
 * Preset swatch row. Clicking one applies its hue/saturation/value but leaves
 * the current opacity alone — same rule the eyedropper follows, so picking a
 * preset never silently resets an alpha the user set on purpose.
 */
function ColorPickerSwatches({ colors = DEFAULT_SWATCHES, className }) {
  const { hsva, setHsva } = useColorPickerContext();
  const currentHex = hsvaToHex({ ...hsva, a: 1 }).toLowerCase();

  return (
    <div className={cn("flex flex-wrap items-center gap-1.5", className)}>
      {colors.map((color) => {
        const parsed = parseColor(color);
        if (!parsed) return null;
        const hex = hsvaToHex({ ...parsed, a: 1 });
        const selected = hex.toLowerCase() === currentHex;
        return (
          <button
            key={color}
            type="button"
            onClick={() => setHsva({ h: parsed.h, s: parsed.s, v: parsed.v })}
            title={hex}
            aria-label={hex}
            aria-pressed={selected}
            // The inset ring is a colour-agnostic hairline so a swatch matching
            // the popover surface (white on light, black on dark) still reads as
            // a control; the outer ring marks the active one.
            className={cn(
              "size-5 cursor-pointer rounded ring-1 ring-inset ring-foreground/20 transition-transform hover:scale-110",
              selected && "outline-2 outline-offset-2 outline-ring",
            )}
            style={{ backgroundColor: hex }}
          />
        );
      })}
    </div>
  );
}

const FORMAT_LABELS = { hex: "HEX", rgb: "RGB", hsl: "HSL" };

/** Output-format selector (HEX / RGB / HSL). Switching it rewrites the stored
 *  value into the chosen format. */
function ColorPickerOutput({ className }) {
  const { format, setFormat } = useColorPickerContext();
  return (
    <Select value={format} onValueChange={setFormat}>
      <SelectTrigger
        className={cn("h-8 min-w-0 gap-1 px-2 text-xs", className)}
        size="sm"
        aria-label={__("Color format", "chat-help")}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent align="start">
        <SelectItem value="hex">{__("HEX", "chat-help")}</SelectItem>
        <SelectItem value="rgb">{__("RGB", "chat-help")}</SelectItem>
        <SelectItem value="hsl">{__("HSL", "chat-help")}</SelectItem>
      </SelectContent>
    </Select>
  );
}

/**
 * Format-aware color text field + an alpha percent field.
 *
 * The text field shows the current color's *base* (no alpha) in the selected
 * format — `#RRGGBB`, `rgb(r, g, b)` or `hsl(h, s%, l%)` — while the `%` field
 * owns opacity across every format, so alpha editing stays consistent. Typing
 * accepts ANY supported format (HEX / RGB(A) / HSL(A)); a value that carries
 * its own alpha (e.g. `rgba(…, .5)`) also updates the `%` field. Invalid input
 * snaps back and shows a short message rather than saving a broken color.
 */
function ColorPickerFormat({ className }) {
  const { hsva, setHsva, format } = useColorPickerContext();

  // Base (opaque) color in the active format — the alpha lives in the % field.
  const base = formatColor({ ...hsva, a: 1 }, format);
  const [draft, setDraft] = useState(base);
  const [invalid, setInvalid] = useState(false);

  useEffect(() => {
    setDraft(base);
    setInvalid(false);
  }, [base]);

  const commit = (raw) => {
    const parsed = parseColor(raw);
    if (!parsed) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    // Apply the typed base color; only adopt its alpha if it carried one, so
    // editing just the base doesn't reset the opacity set via the % field.
    setHsva(
      parsed.hasAlpha
        ? { h: parsed.h, s: parsed.s, v: parsed.v, a: parsed.a }
        : { h: parsed.h, s: parsed.s, v: parsed.v },
    );
  };

  return (
    <div className={cn("min-w-0 flex-1", className)}>
      <div className="flex items-center gap-2">
        <Input
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            if (invalid) setInvalid(false);
          }}
          onBlur={(e) => commit(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") commit(e.currentTarget.value);
          }}
          className={cn(
            "h-8 min-w-0 flex-1 font-mono text-xs",
            invalid && "border-destructive focus-visible:ring-destructive/40",
          )}
          aria-label={__("Color value", "chat-help")}
          aria-invalid={invalid}
        />
        <div className="flex h-8 shrink-0 items-center gap-0.5 rounded-md border border-input px-2 text-xs text-muted-foreground">
          <input
            type="number"
            min={0}
            max={100}
            value={Number.isFinite(hsva.a) ? Math.round(hsva.a * 100) : 100}
            onChange={(e) =>
              setHsva({ a: clamp(Number(e.target.value) || 0, 0, 100) / 100 })
            }
            aria-label={__("Opacity percent", "chat-help")}
            className="w-7 bg-transparent text-right outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none !p-0 !h-8 border-0"
          />
          <span>%</span>
        </div>
      </div>
      {invalid && (
        <p className="mt-1 text-[11px] leading-tight text-destructive">
          {__("Enter a valid HEX, RGB(A) or HSL(A) color.", "chat-help")}
        </p>
      )}
    </div>
  );
}

export {
  ColorPicker,
  ColorPickerSelection,
  ColorPickerHue,
  ColorPickerAlpha,
  ColorPickerSwatches,
  ColorPickerEyeDropper,
  ColorPickerOutput,
  ColorPickerFormat,
};
