import { useNavigate } from "react-router-dom";
import { MapPin, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { __, sprintf } from "@/lib/i18n";

/** How many placements are named in the row before the rest collapse into a count. */
const INLINE = 2;

/**
 * Where a chat is placed, in the chats list.
 *
 * A chat that is not assigned anywhere never shows on the site, and that was
 * invisible from this screen — the list said "Published" for a chat nobody
 * could see. Unassigned rows now say so and offer the way to fix it; assigned
 * rows name the first placements and put the rest behind a count, so a chat on
 * forty pages does not turn its row into a paragraph.
 */
export default function AssignmentCell({ item }) {
  const navigate = useNavigate();
  const assignments = Array.isArray(item.assignments) ? item.assignments : [];

  // Opens the chat with its Assignment tab already selected.
  const openAssignment = () =>
    navigate(`/widgets/${item.id}`, { state: { section: "__assign" } });

  if (assignments.length === 0) {
    return (
      <Button
        variant="ghost"
        size="sm"
        onClick={openAssignment}
        className="-ml-2 h-8 gap-1.5 text-muted-foreground hover:text-foreground"
      >
        <Plus className="size-3.5" />
        {__("Assign", "chat-help")}
      </Button>
    );
  }

  const shown = assignments.slice(0, INLINE);
  const rest = assignments.length - shown.length;

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {shown.map((a, i) => (
        <button
          key={`${a.label}-${i}`}
          type="button"
          onClick={openAssignment}
          title={a.label}
          className="inline-flex max-w-40 cursor-pointer items-center gap-1 rounded-md border border-border bg-muted/50 px-2 py-0.5 text-xs font-medium text-muted-foreground transition-colors hover:border-ring hover:text-foreground"
        >
          <MapPin className="size-3 shrink-0" />
          <span className="truncate">{a.label}</span>
        </button>
      ))}

      {rest > 0 && (
        <Popover>
          <PopoverTrigger asChild>
            <button
              type="button"
              className="inline-flex cursor-pointer items-center rounded-md border border-border bg-muted/50 px-2 py-0.5 text-xs font-medium text-muted-foreground transition-colors hover:border-ring hover:text-foreground"
            >
              {sprintf(__("+%d more", "chat-help"), rest)}
            </button>
          </PopoverTrigger>
          {/* The full list, rather than a tooltip: it can be long, and it is
              worth being able to read and scroll it. */}
          <PopoverContent align="start" className="max-h-64 w-64 overflow-y-auto p-2">
            <p className="m-0 px-2 pb-2 text-xs font-semibold text-foreground">
              {__("Assigned to", "chat-help")}
            </p>
            <ul className="m-0 flex list-none flex-col gap-0.5 p-0">
              {assignments.map((a, i) => (
                <li
                  key={`${a.label}-all-${i}`}
                  className="flex items-center gap-1.5 rounded px-2 py-1 text-sm text-muted-foreground"
                >
                  <MapPin className="size-3 shrink-0" />
                  <span className="truncate" title={a.label}>{a.label}</span>
                </li>
              ))}
            </ul>
            <Button
              variant="ghost"
              size="sm"
              onClick={openAssignment}
              className="mt-1 w-full justify-start"
            >
              {__("Edit assignment", "chat-help")}
            </Button>
          </PopoverContent>
        </Popover>
      )}
    </div>
  );
}
