import React from "react";
import { CalendarIcon, Loader2, Search, Trash2, Upload } from "lucide-react";
import { format } from "date-fns";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn, parseDateStr, formatDateStr } from "@/lib/utils";
import { __ } from "@/lib/i18n";

/* The Custom Chats list's toolbar, with this screen's own controls: filters on
   the left, search and actions on the right, all shadcn primitives. The bare
   `<select>` and the hand-rolled outline buttons this replaced were the only
   controls in the plugin that did not follow the rest. */
const FilterOptions = ({
  dateFrom,
  dateTo,
  searchQuery,
  setDateFrom,
  setDateTo,
  setSearchQuery,
  exportToCSV,
  selectedLeads,
  exporting,
  setShowModal,
  chatHelpStrings,
  agentFilter,
  setAgentFilter,
  agentOptions,
}) => {
  const ALL_AGENTS = "__all";

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3">
      <div className="flex flex-wrap items-center gap-2">
        <Select
          value={agentFilter || ALL_AGENTS}
          onValueChange={(v) => setAgentFilter(v === ALL_AGENTS ? "" : v)}
        >
          <SelectTrigger className="min-w-45">
            <SelectValue placeholder={chatHelpStrings.all_agents} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL_AGENTS}>{chatHelpStrings.all_agents}</SelectItem>
            {agentOptions.map((agent, index) => (
              <SelectItem key={index} value={agent}>
                {agent}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* shadcn/ui Date Picker — a from→to range that writes the same
            `YYYY-MM-DD` strings the filter logic already expects. */}
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className={cn(
                "justify-start text-left font-normal",
                !dateFrom && !dateTo && "text-muted-foreground",
              )}
            >
              <CalendarIcon className="mr-2 h-4 w-4" />
              {dateFrom && dateTo
                ? `${format(parseDateStr(dateFrom), "LLL d, y")} - ${format(parseDateStr(dateTo), "LLL d, y")}`
                : dateFrom
                  ? format(parseDateStr(dateFrom), "LLL d, y")
                  : __("Pick a date range", "chat-help")}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="range"
              selected={{ from: parseDateStr(dateFrom), to: parseDateStr(dateTo) }}
              onSelect={(range) => {
                setDateFrom(range?.from ? formatDateStr(range.from) : "");
                setDateTo(range?.to ? formatDateStr(range.to) : "");
              }}
              numberOfMonths={2}
              defaultMonth={parseDateStr(dateFrom)}
            />
            {(dateFrom || dateTo) && (
              <div className="flex justify-end border-t p-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setDateFrom("");
                    setDateTo("");
                  }}
                >
                  {__("Clear", "chat-help")}
                </Button>
              </div>
            )}
          </PopoverContent>
        </Popover>

        {(dateFrom || dateTo || agentFilter) && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setAgentFilter("");
              setDateFrom("");
              setDateTo("");
            }}
          >
            {__("Reset", "chat-help")}
          </Button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative">
          <Search className="pointer-events-none absolute !left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            placeholder={chatHelpStrings.search}
            className="w-full appearance-none !pl-9 sm:w-64 [&::-webkit-search-cancel-button]:appearance-none"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        {selectedLeads.length > 0 && (
          <Button variant="destructive" onClick={() => setShowModal(selectedLeads)}>
            <Trash2 />
            {selectedLeads.length}
          </Button>
        )}

        <Button variant="outline" onClick={exportToCSV} disabled={exporting}>
          {exporting ? <Loader2 className="animate-spin" /> : <Upload />}
          {chatHelpStrings.export}
          {selectedLeads.length > 0 ? ` (${selectedLeads.length})` : ""}
        </Button>
      </div>
    </div>
  );
};

export default FilterOptions;
