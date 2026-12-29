import React, { useEffect, useState } from "react";
import { Eye, EyeOff, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { __ } from "@/lib/i18n";
import moment from "moment";
import LeadDetail from "./LeadDetails";

const Lead = ({
  headers,
  lead,
  setShowModal,
  selected,
  toggleSelectLead,
  chatHelpStrings,
  formatLabel,
}) => {
  const fields = lead?.field ? Object.entries(lead.field) : [];

  const meta = lead?.meta;
  const agent_name = lead?.agent_name;
  const metaInfo = {
    ...meta,
    agent_name: agent_name,
  };

  const lead_resend_key = `lead-resend-${lead.id}`;

  // Load timer state from localStorage
  const getInitialResendState = () => {
    const saved = localStorage.getItem(lead_resend_key);
    if (saved) {
      try {
        const { time, resendActive, updatedAt } = JSON.parse(saved);
        const elapsed = Math.floor((Date.now() - updatedAt) / 1000);
        const remaining = Math.max(time - elapsed, 0);
        return {
          time: remaining,
          resendActive: remaining === 0 ? true : resendActive,
        };
      } catch {
        return { time: 0, resendActive: true };
      }
    }
    return { time: 0, resendActive: true };
  };

  const initial = getInitialResendState();
  const [time, setTime] = useState(initial.time);
  const [resendActive, setResendActive] = useState(initial.resendActive);

  const [showDetails, setShowDetails] = useState(false);
  const [showAllMeta, setShowAllMeta] = useState(false);

  const displayTime = moment(lead.created_at).calendar(null, {
    sameDay: "[Today at] h:mm A",
    lastDay: "[Yesterday at] h:mm A",
    lastWeek: "dddd [at] h:mm A",
    sameElse: "MMM D, YYYY [at] h:mm A",
  });

  useEffect(() => {
    let timer;
    if (!resendActive && time > 0) {
      timer = setInterval(() => {
        setTime((prev) => {
          const next = prev - 1;
          localStorage.setItem(
            lead_resend_key,
            JSON.stringify({
              time: next,
              resendActive: next === 0 ? true : false,
              updatedAt: Date.now(),
            }),
          );
          if (next === 0) {
            setResendActive(true);
            localStorage.removeItem(lead_resend_key);
            setTime(0);
            clearInterval(timer);
          }
          return next;
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [resendActive, time]);

  useEffect(() => {
    const handleStorageChange = (e) => {
      if (e.key === lead_resend_key && e.newValue === null) {
        // ✅ The key was removed (e.g. after delete)
        setResendActive(true);
        setTime(0);
      }
    };

    window.addEventListener("storage", handleStorageChange);
    return () => window.removeEventListener("storage", handleStorageChange);
  }, [lead_resend_key]);

  return (
    <>
      <tr
        className={`cursor-pointer border-b transition-colors data_table_row hover:bg-muted/30 ${
          showDetails ? "bg-muted/40" : ""
        }`}
        onClick={(e) => {
          if (e.target.type !== "checkbox") {
            setShowDetails((prev) => !prev);
          }
        }}
      >
        <td className="px-5 py-4 align-middle">
          <div className="max-w-16">
            <input
              className="size-4 align-middle accent-[var(--primary)]"
              type="checkbox"
              checked={selected}
              onChange={(e) => {
                e.stopPropagation();
                toggleSelectLead(lead.id);
              }}
            />
          </div>
        </td>

        {headers.slice(0, 4).map((header) => {
          let content = lead.field[header] || "-";
          // ✅ If proposal, limit to 8 words
          if (header === "message" && typeof content === "string") {
            const words = content.split(" ");
            content = words.slice(0, 10).join(" ");
            if (words.length > 10) {
              content += "..."; // add ellipsis if truncated
            }
          }

          return (
            <td key={header} className="max-w-75 px-5 py-4 align-middle">
              <div className="text-sm text-foreground">{content}</div>
            </td>
          );
        })}

        <td className="px-5 py-4 align-middle">
          <div className="max-w-42.5 text-sm text-muted-foreground">
            {displayTime}
          </div>
        </td>

        <td className="px-5 py-4 align-middle">
          <div className="flex items-center justify-end gap-2">
            <Button
              size="icon"
              variant="outline"
              title={
                showDetails
                  ? __("Hide details", "chat-help")
                  : __("View details", "chat-help")
              }
              aria-pressed={showDetails}
            >
              {showDetails ? <EyeOff /> : <Eye />}
            </Button>
            <Button
              size="icon"
              variant="outline"
              className="no-details border-destructive/40 text-destructive hover:bg-destructive hover:text-destructive-foreground"
              title={__("Delete", "chat-help")}
              onClick={(e) => {
                e.stopPropagation();
                setShowModal(lead.id);
              }}
            >
              <Trash2 />
            </Button>
          </div>
        </td>
      </tr>

      <LeadDetail
        showAllMeta={showAllMeta}
        setShowAllMeta={setShowAllMeta}
        showDetails={showDetails}
        metaInfo={metaInfo}
        fields={fields}
        chatHelpStrings={chatHelpStrings}
        formatLabel={formatLabel}
        displayTime={lead.created_at}
      />
    </>
  );
};

export default Lead;
