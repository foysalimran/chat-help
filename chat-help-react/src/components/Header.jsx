import React from "react";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";

/* Table head styled like the Custom Chats list: a muted rule-bottomed row of
   plain labels, each a sort button carrying the same three-state arrow. */
const Header = ({
  paginatedLeads,
  selectedLeads,
  setSelectedLeads,
  setSortConfig,
  sortConfig,
  headers,
  formatLabel,
  chatHelpStrings,
}) => {
  const toggleSelectAll = () => {
    if (selectedLeads.length === paginatedLeads.length) {
      setSelectedLeads([]);
    } else {
      setSelectedLeads(paginatedLeads.map((lead) => lead.id));
    }
  };

  const handleSort = (key) => {
    let direction = "desc";
    if (sortConfig.key === key && sortConfig.direction === "desc") {
      direction = "asc";
    }
    setSortConfig({ key, direction });
  };

  const SortIcon = ({ col }) => {
    if (sortConfig.key !== col) return <ArrowUpDown className="size-3.5 opacity-40" />;
    return sortConfig.direction === "asc" ? (
      <ArrowUp className="size-3.5" />
    ) : (
      <ArrowDown className="size-3.5" />
    );
  };

  const SortButton = ({ col, children }) => (
    <button
      type="button"
      onClick={() => handleSort(col)}
      className="inline-flex cursor-pointer items-center gap-1 transition-colors hover:text-foreground"
    >
      {children}
      <SortIcon col={col} />
    </button>
  );

  return (
    <thead>
      <tr className="border-b bg-muted/40 text-muted-foreground">
        <th className="px-5 py-3.5 text-left font-medium">
          <input
            type="checkbox"
            className="size-4 align-middle accent-[var(--primary)]"
            checked={
              paginatedLeads.length > 0 &&
              selectedLeads.length === paginatedLeads.length
            }
            onChange={toggleSelectAll}
          />
        </th>

        {headers.slice(0, 4).map((header) => (
          <th key={header} className="px-5 py-3.5 text-left font-medium">
            <SortButton col={`field.${header}`}>{formatLabel(header)}</SortButton>
          </th>
        ))}

        <th className="px-5 py-3.5 text-left font-medium">
          <SortButton col="created_at">{chatHelpStrings.date}</SortButton>
        </th>

        <th className="px-5 py-3.5 text-right font-medium">
          {chatHelpStrings.action}
        </th>
      </tr>
    </thead>
  );
};

export default Header;
