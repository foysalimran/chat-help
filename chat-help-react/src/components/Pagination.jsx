import React from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { __ } from "@/lib/i18n";

/* The Custom Chats list's footer: rows-per-page on the left, range and
   prev/next on the right, outside the card. */
const Pagination = ({
  perPage,
  leads,
  currentPage,
  paginatedLeads,
  setCurrentPage,
  setPerPage,
  totalPages,
  chatHelpStrings,
}) => {
  const shown =
    perPage === "all"
      ? leads.length
      : paginatedLeads.length + (currentPage - 1) * perPage;

  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
      <div className="flex items-center gap-3">
        <span>{chatHelpStrings.per_page}:</span>
        <Select
          value={String(perPage)}
          onValueChange={(v) => {
            setPerPage(v === "all" ? "all" : Number(v));
            setCurrentPage(1); // reset to page 1 when perPage changes
          }}
        >
          <SelectTrigger size="sm" className="w-28">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {[20, 50, 100, 200].map((n) => (
              <SelectItem key={n} value={String(n)}>
                {n}
              </SelectItem>
            ))}
            <SelectItem value="all">{chatHelpStrings.all}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="flex items-center gap-3">
        <span>
          {shown} / {leads.length}
        </span>
        <Button
          variant="outline"
          size="sm"
          disabled={currentPage === 1}
          onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
        >
          <ArrowLeft /> {__("Previous", "chat-help")}
        </Button>
        <span className="flex size-8 items-center justify-center rounded-md bg-primary/10 font-medium text-primary">
          {currentPage}
        </span>
        <Button
          variant="outline"
          size="sm"
          disabled={currentPage === totalPages || totalPages === 1}
          onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
        >
          {__("Next", "chat-help")} <ArrowRight />
        </Button>
      </div>
    </div>
  );
};

export default Pagination;
