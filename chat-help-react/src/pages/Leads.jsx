import { useEffect, useMemo, useState } from "react";
import Lead from "../components/Lead";
import DeleteModal from "../components/DeleteModal";
import Pagination from "../components/Pagination";
import FilterOptions from "../components/FilterOptions";
import { Link } from "react-router-dom";
import { __ } from "@/lib/i18n";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import Header from "../components/Header";

/** Convert a data key to a human label (e.g. "chat_help_full_name" → "Full Name"). */
function formatLabel(key) {
  return key
    .split(".")
    .slice(-1)[0]
    .replace(/^chat_help_/, "")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

/** Recursively extract all nested keys from an object (dot notation for deep paths). */
function extractKeys(obj, parentKey = "") {
  let keys = [];
  for (const key in obj) {
    const newKey = parentKey ? `${parentKey}.${key}` : key;
    if (typeof obj[key] === "object" && obj[key] !== null) {
      keys = keys.concat(extractKeys(obj[key], newKey));
    } else {
      keys.push(newKey);
    }
  }
  return keys;
}

function Leads() {
  const [leads, setLeads] = useState([]);
  const [columns, setColumns] = useState([]);
  const [headers, setHeaders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [shoModal, setShowModal] = useState(null);
  const [notice, setNoticeText] = useState("");
  const [noticeType, setNoticeType] = useState("success");
  const [exporting, setExporting] = useState(false);

  // Toast helper. Callers that pass only text (DeleteModal) get a success
  // toast; export failures pass "error" for the red variant.
  const setNotice = (text, type = "success") => {
    setNoticeText(text);
    setNoticeType(type);
  };
  const [currentPage, setCurrentPage] = useState(1);
  const [perPage, setPerPage] = useState(20);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedLeads, setSelectedLeads] = useState([]);
  const [sortConfig, setSortConfig] = useState({
    key: "created_at",
    direction: "desc",
  });
  const [agentFilter, setAgentFilter] = useState("");

  const agentOptions = useMemo(() => {
    const agents = leads.map((lead) => lead.agent_name).filter(Boolean);
    return [...new Set(agents)];
  }, [leads]);

  const chatHelpStrings = window.chatHelpString;

  /**
   * Fetch offers data from API on mount.
   * Sets table headers and columns dynamically based on data.
   */
  useEffect(() => {
    const { restUrl, nonce } = window.chatHelp || {};

    const url = `${restUrl}/leads`;
    (async () => {
      try {
        const res = await fetch(url, {
          headers: { "X-WP-Nonce": nonce },
          credentials: "same-origin", // sends logged-in cookies
        });

        if (!res.ok) throw new Error(`HTTP ${res.status}`);

        const payload = await res.json();
        const items = Array.isArray(payload) ? payload : payload?.data || [];

        setLeads(items);

        if (items.length > 0) {
          const lastItem = items[items.length - 1];
          const keys = extractKeys(lastItem);
          const cols = keys?.map((k) => ({
            label: formatLabel(k),
            key: k,
          }));

          setColumns(cols);

          setHeaders(Object.keys(lastItem.field));
        }
      } catch (err) {
        console.error("Error fetching leads:", err);
      } finally {
        setLoading(false);
      }
    })();
    // Fetch once on mount. `extractKeys`/`formatLabel` are stable module-scope
    // helpers now, so this no longer re-runs every render (which previously
    // caused an infinite refetch/re-render loop that made the UI — including the
    // date picker — feel unreliable).
  }, []);

  const getValueByPath = (obj, path) => {
    return path.split(".").reduce((acc, part) => acc?.[part], obj) ?? "";
  };

  const exportToCSV = async () => {
    if (exporting) return;

    const dataToExport =
      selectedLeads.length > 0
        ? leads.filter((lead) => selectedLeads.includes(lead.id))
        : leads;

    if (!dataToExport || dataToExport.length === 0) {
      setNotice(chatHelpStrings.no_leads_to_export, "error");
      setTimeout(() => setNotice(""), 3000);
      return;
    }

    setExporting(true);
    // Yield a frame so the button's loading state paints before the
    // (synchronous) CSV build starts on large datasets.
    await new Promise((resolve) => setTimeout(resolve, 50));

    try {
      const headersRow = columns?.map((col) => col.label).join(",");

      const rows = dataToExport.map((lead) =>
        columns
          .map((col) => {
            const value = getValueByPath(lead, col.key);
            return `"${String(value).replace(/"/g, '""').replace(/\n/g, " ")}"`;
          })
          .join(","),
      );

      const csvContent = [headersRow, ...rows].join("\n");

      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute(
        "download",
        selectedLeads.length > 0
          ? `${selectedLeads.length}_leads.csv`
          : "leads.csv",
      );
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      setNotice(`${dataToExport.length} lead(s) exported successfully!`);
    } catch (err) {
      console.error("Error exporting leads:", err);
      setNotice("Export failed!", "error");
    } finally {
      setExporting(false);
      setTimeout(() => setNotice(""), 3000);
    }
  };

  const filteredLeads = leads.filter((lead) => {
    if (dateFrom && new Date(lead.created_at) < new Date(dateFrom)) {
      return false;
    }
    if (dateTo && new Date(lead.created_at) > new Date(dateTo)) {
      return false;
    }

    if (agentFilter && lead.agent_name !== agentFilter) {
      return false;
    }

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const fieldValues = Object.values(lead.field);
      const firstFour = fieldValues.slice(0, 4);
      const haystack = firstFour.join(" ").toLowerCase();

      if (!haystack.includes(q)) {
        return false;
      }
    }

    return true;
  });

  const toggleSelectLead = (id) => {
    setSelectedLeads((prev) =>
      prev.includes(id)
        ? prev.filter((leadId) => leadId !== id)
        : [...prev, id],
    );
  };

  const totalPages =
    perPage === "all" ? 1 : Math.ceil(filteredLeads.length / perPage);

  const sortedLeads = useMemo(() => {
    const sorted = [...filteredLeads];

    sorted.sort((a, b) => {
      const getValue = (obj, path) =>
        path.split(".").reduce((acc, part) => acc?.[part], obj);

      const valueA = getValue(a, sortConfig.key);
      const valueB = getValue(b, sortConfig.key);

      let result = 0;

      if (sortConfig.key === "created_at") {
        const dateA = new Date(valueA);
        const dateB = new Date(valueB);
        result = dateA - dateB;
      } else if (!isNaN(parseFloat(valueA)) && !isNaN(parseFloat(valueB))) {
        result = parseFloat(valueA) - parseFloat(valueB);
      } else {
        result = String(valueA).localeCompare(String(valueB));
      }

      return sortConfig.direction === "asc" ? result : -result;
    });

    return sorted;
  }, [filteredLeads, sortConfig]);

  const paginatedLeads =
    perPage === "all"
      ? sortedLeads
      : sortedLeads.slice((currentPage - 1) * perPage, currentPage * perPage);

  // A skeleton in the shape of the table that is coming, inside the same card
  // — the spinner-and-word this replaced said "wait" without saying what for,
  // and the page jumped from one line of text to a full table.
  if (loading)
    return (
      <div className="mx-auto w-full max-w-[1350px] px-4 pt-4 pb-14 sm:px-6 sm:pt-6 min-[1920px]:max-w-[1600px]">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h1 className="m-0 text-xl font-semibold text-foreground">
            {chatHelpStrings.leads}
          </h1>
        </div>

        <Card className="gap-0 overflow-hidden rounded-xl border-border p-0 shadow-none">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <Skeleton className="h-9 w-45 rounded" />
              <Skeleton className="h-9 w-44 rounded" />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Skeleton className="h-9 w-64 rounded" />
              <Skeleton className="h-9 w-28 rounded" />
            </div>
          </div>

          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b bg-muted/40">
                <th className="px-5 py-3.5"><Skeleton className="size-4" /></th>
                <th className="px-5 py-3.5"><Skeleton className="h-3 w-16" /></th>
                <th className="px-5 py-3.5"><Skeleton className="h-3 w-20" /></th>
                <th className="px-5 py-3.5"><Skeleton className="h-3 w-16" /></th>
                <th className="px-5 py-3.5"><Skeleton className="ml-auto h-3 w-12" /></th>
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: 6 }).map((_, i) => (
                <tr key={i} className="border-b last:border-0">
                  <td className="px-5 py-4"><Skeleton className="size-4" /></td>
                  <td className="px-5 py-4"><Skeleton className="h-4 w-28" /></td>
                  <td className="px-5 py-4"><Skeleton className="h-4 w-56" /></td>
                  <td className="px-5 py-4"><Skeleton className="h-4 w-32" /></td>
                  <td className="px-5 py-4">
                    <div className="flex items-center justify-end gap-2">
                      <Skeleton className="size-9 rounded-md" />
                      <Skeleton className="size-9 rounded-md" />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>
    );

  // First run: nothing has ever been captured and no filter is narrowing the
  // list. A toolbar over an empty table only offers ways to search nothing, so
  // the screen collapses to one card that says why it is empty and where lead
  // capture is turned on. A filtered-empty list keeps the toolbar (see
  // `no_leads_found` below) so the filters can be cleared.
  const isFirstRun =
    leads.length === 0 && !agentFilter && !dateFrom && !dateTo && !searchQuery;

  if (isFirstRun) {
    return (
      <div className="mx-auto w-full max-w-[1350px] px-4 pt-4 pb-14 sm:px-6 sm:pt-6 min-[1920px]:max-w-[1600px]">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h1 className="m-0 text-xl font-semibold text-foreground">
            {chatHelpStrings.leads}
          </h1>
        </div>

        <Card className="rounded-xl border-border px-6 py-16 text-center shadow-none">
          <h2 className="m-0 text-xl font-semibold text-foreground">
            {__("No leads yet", "chat-help")}
          </h2>
          <p className="mx-auto mt-2 mb-0 max-w-xl text-base text-muted-foreground">
            {__(
              "A lead is saved when a visitor submits the chat form. Any chat can capture them — it needs a form layout (Form Chat or Pre-Chat Message) with “Leads (Form Submissions)” turned on.",
              "chat-help",
            )}
          </p>
          {/* Lead capture is a per-chat setting, so the empty state points at
              both places a chat can live — pointing only at Global Chat sent
              anyone using a Custom Chat to the wrong screen. */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
            <Link
              to="/global"
              className="text-sm font-medium text-foreground underline underline-offset-4 hover:text-primary"
            >
              {__("Set it up in Global Chat › General", "chat-help")}
            </Link>
            <Link
              to="/widgets"
              className="text-sm font-medium text-foreground underline underline-offset-4 hover:text-primary"
            >
              {__("…or in one of your Custom Chats", "chat-help")}
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[1350px] px-4 pt-4 pb-14 sm:px-6 sm:pt-6 min-[1920px]:max-w-[1600px]">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="m-0 text-xl font-semibold text-foreground">
          {chatHelpStrings.leads}
        </h1>
      </div>

      {/* Toolbar and table share one card — the Custom Chats arrangement: they
          are one control surface, and splitting them left a strip of page
          showing between the filters and the rows they filter. */}
      <Card className="gap-0 overflow-hidden rounded-xl border-border p-0 shadow-none">
        <FilterOptions
          dateFrom={dateFrom}
          dateTo={dateTo}
          searchQuery={searchQuery}
          setDateFrom={setDateFrom}
          setDateTo={setDateTo}
          setSearchQuery={setSearchQuery}
          exportToCSV={exportToCSV}
          selectedLeads={selectedLeads}
          chatHelpStrings={chatHelpStrings}
          exporting={exporting}
          setShowModal={setShowModal}
          agentFilter={agentFilter}
          setAgentFilter={setAgentFilter}
          agentOptions={agentOptions}
        />
        {paginatedLeads.length !== 0 ? (
          <div id="lead_data_table" className="table-wrapper overflow-x-auto">
            <table className="w-full min-w-max border-collapse text-left text-sm">
              <Header
                paginatedLeads={paginatedLeads}
                selectedLeads={selectedLeads}
                setSelectedLeads={setSelectedLeads}
                setSortConfig={setSortConfig}
                sortConfig={sortConfig}
                headers={headers}
                chatHelpStrings={chatHelpStrings}
                formatLabel={formatLabel}
              />
              <tbody>
                {paginatedLeads?.map((lead) => (
                  <Lead
                    headers={headers}
                    lead={lead}
                    key={lead.id}
                    setShowModal={setShowModal}
                    selected={selectedLeads.includes(lead.id)}
                    toggleSelectLead={toggleSelectLead}
                    chatHelpStrings={chatHelpStrings}
                    formatLabel={formatLabel}
                  />
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-12 text-center text-base text-muted-foreground">
            {chatHelpStrings.no_leads_found}
          </div>
        )}
      </Card>

      {paginatedLeads.length !== 0 && (
          <Pagination
            perPage={perPage}
            leads={leads}
            currentPage={currentPage}
            paginatedLeads={paginatedLeads}
            setCurrentPage={setCurrentPage}
            setPerPage={setPerPage}
            totalPages={totalPages}
          chatHelpStrings={chatHelpStrings}
        />
      )}

      {shoModal && (
        <DeleteModal
          setLeads={setLeads}
          setShowModal={setShowModal}
          shoModal={shoModal}
          setNotice={setNotice}
          setSelectedLeads={setSelectedLeads}
          chatHelpStrings={chatHelpStrings}
        />
      )}
      {notice && (
        <div
          className={`fixed bottom-6 right-6 text-white px-6 py-3 rounded shadow-lg z-[999] transition ${
            noticeType === "error" ? "bg-red-600" : "bg-green-600"
          }`}
        >
          {notice}
        </div>
      )}
    </div>
  );
}

export default Leads;
