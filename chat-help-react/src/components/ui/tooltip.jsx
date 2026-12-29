import * as React from "react"
import * as TooltipPrimitive from "@radix-ui/react-tooltip"

import { cn } from "@/lib/utils"

/**
 * The single, shared tooltip for the whole admin (shadcn/ui + Radix).
 *
 * - Always centered on its trigger (`align="center"`) with an arrow.
 * - Collision-aware: Radix flips the side and shifts the panel so it never
 *   overflows or gets clipped by the viewport (`collisionPadding`).
 * - Hoverable content is enabled (Provider default), so interactive panels —
 *   e.g. the field info-help with "Live Demo" / "Open Docs" buttons — stay open
 *   while the pointer travels from the trigger onto the panel.
 * - Consistent dark panel in both light and dark mode, matching the design.
 *
 * `variant`:
 *   "default" — compact hint (icons, collapsed sidebar labels).
 *   "rich"    — wider padded panel for description text + action buttons/images.
 */
function TooltipProvider({ delayDuration = 150, ...props }) {
  return <TooltipPrimitive.Provider delayDuration={delayDuration} {...props} />
}

function Tooltip({ ...props }) {
  return <TooltipPrimitive.Root {...props} />
}

function TooltipTrigger({ ...props }) {
  return <TooltipPrimitive.Trigger {...props} />
}

const TOOLTIP_VARIANTS = {
  default: "max-w-xs px-3 py-1.5 text-xs",
  rich: "max-w-[300px] px-4 py-3 text-[13px] leading-relaxed",
}

function TooltipContent({
  className,
  side = "right",
  sideOffset = 6,
  variant = "default",
  children,
  ...props
}) {
  return (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Content
        side={side}
        sideOffset={sideOffset}
        collisionPadding={10}
        className={cn(
          "z-[999999] rounded-md bg-[#0c1924] text-white shadow-lg",
          "animate-in fade-in-0 zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95",
          "data-[side=bottom]:slide-in-from-top-1 data-[side=top]:slide-in-from-bottom-1 data-[side=left]:slide-in-from-right-1 data-[side=right]:slide-in-from-left-1",
          TOOLTIP_VARIANTS[variant] ?? TOOLTIP_VARIANTS.default,
          className,
        )}
        {...props}
      >
        {children}
        <TooltipPrimitive.Arrow
          className="fill-[#0c1924]"
          width={11}
          height={6}
        />
      </TooltipPrimitive.Content>
    </TooltipPrimitive.Portal>
  )
}

export { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider }
