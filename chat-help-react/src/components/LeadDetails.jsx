import React, { useEffect, useState } from "react";
const metaFields = [
  { label: "Date", key: "date" },
  { label: "IP", key: "ip" },
  { label: "Device", key: "device" },
  { label: "Browser", key: "browser" },
  { label: "Platform", key: "platform" },
  { label: "Screen", key: "screen" },
  { label: "Language", key: "language" },
  { label: "Vendor", key: "vendor" },
  { label: "URL", key: "url" },
  { label: "Referrer", key: "referrer" },
  { label: "Country_Code", key: "country_code" },
  { label: "Country", key: "country", flag: "country_flag" },
  { label: "City", key: "city" },
  { label: "Region", key: "region" },
  { label: "Timezone", key: "timezone" },
  { label: "Currency", key: "currency" },
  { label: "Latitude", key: "latitude" },
  { label: "Longitude", key: "longitude" },
  { label: "ISP", key: "isp" },
  { label: "Organization", key: "org" },
  { label: "User_ID", key: "wp_user_id" },
  { label: "User_First_Name", key: "wp_first_name" },
  { label: "User_Last_Name", key: "wp_last_name" },
  { label: "User_Email", key: "wp_email" },
  { label: "To Agent", key: "agent_name" },
];

const LeadDetail = ({
  showAllMeta,
  setShowAllMeta,
  showDetails,
  metaInfo,
  fields,
  formatLabel,
  chatHelpStrings,
  displayTime,
}) => {  
  const metaInfoData = {
    date: displayTime,
    ...metaInfo,
  };  
  const metaToShow = showAllMeta ? metaFields : metaFields.slice(0, 7);
  const [chatHelp, setChatHelp] = useState({ width: 0, height: 0 });
  const [copiedForm, setCopiedForm] = useState("");
  const [copiedOthers, setCopiedOthers] = useState("");
  const copyToClipboard = (text) => {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    } else {
      const textArea = document.createElement("textarea");
      textArea.value = text;
      textArea.style.position = "fixed";
      textArea.style.left = "-9999px";
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();

      return new Promise((resolve, reject) => {
        try {
          document.execCommand("copy");
          resolve();
        } catch (err) {
          reject(err);
        } finally {
          document.body.removeChild(textArea);
        }
      });
    }
  };

  const copyFormData = () => {
    if (!fields) return;

    // Convert object into a list of "Label: Value"
    const text = fields
      .map(([key, value]) => {
        return `${formatLabel(key)}: ${value}`;
      })
      .join("\n"); // each field in a new line

    copyToClipboard(text).then(() => {
      setCopiedForm("✅ Copied!");
      setTimeout(() => setCopiedForm(""), 1000);
    });
  };

  const copyMetaData = () => {
    const text = metaFields
      .filter(
        (item) =>
          metaInfoData[item.key] !== "" &&
          metaInfoData[item.key] !== null &&
          metaInfoData[item.key] !== undefined,
      )
      .map((item) => `${item.label}: ${metaInfoData[item.key]}`)
      .join("\n");

    copyToClipboard(text).then(() => {
      setCopiedOthers("✅ Copied!");
      setTimeout(() => setCopiedOthers(""), 1000);
    });
  };

  // Chat Help main wrapper

  useEffect(() => {
    const element = document.getElementById("lead_data_table");

    if (element) {
      const updateSize = () => {
        const rect = element.getBoundingClientRect();
        setChatHelp({
          width: rect.width,
          height: rect.height,
        });
      };

      // Run once on mount
      updateSize();

      // Listen for window resize
      window.addEventListener("resize", updateSize);

      return () => window.removeEventListener("resize", updateSize);
    }
  }, []);

  return (
    <>
      {showDetails && (
        <tr
          className={`overflow-hidden transition-all duration-500 ease-in-out ${
            showDetails ? "slide-enter-active " : "slide-leave-active"
          }`}
        >
          <td colSpan="9" className="p-0">
            <div className="bg-muted/40 dark:bg-background" style={{ width: Math.round(chatHelp.width - 20) }}>
              <div className="overflow-x-auto overscroll-x-contain px-5 pb-5">
                <table className="border-spacing-x-12 border-separate table is-hoverable w-full text-left text-xs-plus rtl:text-right [&_.table-td]:py-2">
                  <thead>
                    <tr>
                      <th className="py-4 text-sm font-semibold text-foreground">
                        {chatHelpStrings.form_submitted_data}
                      </th>
                      <th className="py-4 text-sm font-semibold text-foreground">
                        {chatHelpStrings.others_information}
                      </th>
                    </tr>
                  </thead>

                  <tbody>
                    <tr>
                      <td className="relative h-full rounded-lg border border-border bg-card px-6 py-5 align-top">
                        <span
                          onClick={copyFormData}
                          className="absolute right-4 top-4 flex items-center gap-2 cursor-pointer transition text-muted-foreground hover:text-foreground"
                        >
                          <svg
                            className="text-xl"
                            stroke="currentColor"
                            fill="currentColor"
                            strokeWidth="0"
                            viewBox="0 0 24 24"
                            height="1em"
                            width="1em"
                            xmlns="http://www.w3.org/2000/svg"
                          >
                            <path fill="none" d="M0 0h24v24H0z"></path>
                            <path d="M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z"></path>
                          </svg>
                          {copiedForm && (
                            <div className="absolute px-2 py-1 rounded shadow-lg z-[999] transition right-7 -top-1 w-[84px] text-green-600">
                              {copiedForm}
                            </div>
                          )}
                        </span>

                        {fields.map(([key, value]) => (
                          <div
                            key={key}
                            className="flex gap-4 w-full items-start mb-2 last:mb-0 text-[14px] 24 font-normal text-muted-foreground"
                          >
                            <span className="capitalize whitespace-nowrap w-32 text-right">
                              {formatLabel(key)}
                            </span>
                            :
                            <span className="w-full text-foreground [&>a]:text-primary [&>a]:ring-0 [&>a]:hover:text-primary [&>a]:hover:underline [&>a]:transition-all [&>a]:cursor-pointer">
                              <span>{value}</span>
                            </span>
                          </div>
                        ))}
                      </td>
                      <td className="relative h-full w-3/6 rounded-lg border border-border bg-card p-6 align-top">
                        {" "}
                        <div className="">
                          <span
                            onClick={copyMetaData}
                            className="absolute right-4 top-4 flex items-center gap-2 cursor-pointer transition text-muted-foreground hover:text-foreground"
                          >
                            <svg
                              className="text-xl"
                              stroke="currentColor"
                              fill="currentColor"
                              strokeWidth="0"
                              viewBox="0 0 24 24"
                              height="1em"
                              width="1em"
                              xmlns="http://www.w3.org/2000/svg"
                            >
                              <path fill="none" d="M0 0h24v24H0z"></path>
                              <path d="M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z"></path>
                            </svg>
                            {copiedOthers && (
                              <div className="absolute px-2 py-1 rounded shadow-lg z-[999] transition right-7 -top-1 w-[84px] text-green-600">
                                {copiedOthers}
                              </div>
                            )}
                          </span>
                          {metaToShow.map(
                            (item) =>
                              metaInfoData[item.key] && (
                                <div
                                  key={item.key}
                                  className="flex gap-4 w-full items-start mb-2 last:mb-0 text-[14px] font-normal text-muted-foreground"
                                >
                                  <span className="capitalize whitespace-nowrap w-32 text-right">
                                    {item.label}
                                  </span>
                                  :
                                  <span className="w-full text-foreground tracking-wide flex items-center gap-3 flex-wrap [&>img]:w-auto [&>img]:h-5 [&>img]:rounded">
                                    {item.label === "IP" ? (
                                      <a
                                        href={`https://ipinfo.io/${metaInfoData[item.key]}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-blue-500 hover:underline"
                                      >
                                        {metaInfoData[item.key]}
                                      </a>
                                    ) : (
                                      metaInfoData[item.key]
                                    )}

                                    {item.label === "Country" &&
                                      metaInfoData[item.flag] && (
                                        <img
                                          src={metaInfoData[item.flag]}
                                          alt={metaInfoData[item.key]}
                                        />
                                      )}
                                  </span>
                                </div>
                              ),
                          )}
                          <div className="pl-10 mt-6 text-sm">
                            <button
                              className="text-primary hover:text-primary transition cursor-pointer"
                              onClick={() => setShowAllMeta((prev) => !prev)}
                            >
                              {showAllMeta
                                ? `- ${chatHelpStrings.show_less}`
                                : `+ ${chatHelpStrings.show_more}`}
                            </button>
                          </div>
                        </div>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </td>
        </tr>
      )}
    </>
  );
};

export default LeadDetail;
