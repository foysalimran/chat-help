import { cn } from "@/lib/utils";

/**
 * Thin indeterminate progress bar — a short segment sweeping across a track.
 *
 * For a REFRESH, where the screen already shows real data: blanking it back to
 * skeletons on every filter change loses the numbers the reader was comparing
 * against, and reads as a page reload. A skeleton is for a first load, when
 * there is nothing to keep.
 *
 * Reuses the animation the Live Preview's in-place refresh already ships
 * (`.ch-preview-progress-bar` in index.css) so there is one such motion.
 */
export function ProgressBar({ className }) {
  return (
    <div
      role="progressbar"
      aria-busy="true"
      className={cn(
        "relative h-0.5 w-full overflow-hidden rounded-full bg-muted",
        className,
      )}
    >
      <span className="ch-preview-progress-bar" />
    </div>
  );
}
