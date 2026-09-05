"use client";
import { useState } from "react";
import { ExternalLink, Download, ChevronUp, ChevronDown } from "lucide-react";
import clsx from "clsx";
import type { Lead } from "@/types";

const COLS = [
  { key: "name",             label: "Contact"        },
  { key: "role",             label: "Role"           },
  { key: "website",          label: "Website"        },
  { key: "relevance_reason", label: "Why They Match" },
  { key: "confidence",       label: "Confidence"     },
] as const;
type ColKey = typeof COLS[number]["key"];
const CONF: Lead["confidence"][] = ["high", "medium", "low"];

const badge = (c: Lead["confidence"]) => clsx(
  "inline-block px-2 py-0.5 rounded text-xs font-bold uppercase border",
  c === "high"   && "bg-green-50 text-green-700 border-green-200",
  c === "medium" && "bg-blue-50 text-blue-700 border-blue-200",
  c === "low"    && "bg-orange-50 text-orange-600 border-orange-200",
);

function exportCSV(leads: Lead[]) {
  const hdr  = ["Name","Company","Role","Website","LinkedIn","Why They Match","Confidence"];
  const rows = leads.map(l => [l.name,l.company,l.role,l.website,l.linkedin_url??"",l.relevance_reason,l.confidence]);
  const csv  = [hdr,...rows].map(r => r.map(c => `"${String(c).replace(/"/g,'""')}"`).join(",")).join("\n");
  Object.assign(document.createElement("a"),{href:URL.createObjectURL(new Blob([csv],{type:"text/csv"})),download:"leads.csv"}).click();
}

export default function LeadsTable({ leads }: { leads: Lead[] }) {
  const [sortKey, setSortKey] = useState<ColKey>("confidence");
  const [sortDir, setSortDir] = useState<"asc"|"desc">("asc");

  const handleSort = (k: ColKey) => { if (sortKey===k) setSortDir(d => d==="asc"?"desc":"asc"); else { setSortKey(k); setSortDir("asc"); } };

  const sorted = [...leads].sort((a,b) => {
    if (sortKey==="confidence") { const d=CONF.indexOf(a.confidence)-CONF.indexOf(b.confidence); return sortDir==="asc"?d:-d; }
    const av=(a[sortKey]??"").toLowerCase(), bv=(b[sortKey]??"").toLowerCase();
    return sortDir==="asc"?av.localeCompare(bv):bv.localeCompare(av);
  });

  return (
    <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
      <div className="px-5 py-3 border-b border-gray-200 bg-gray-50 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-gray-500 uppercase tracking-wide">Results</span>
          <span className="text-xs font-bold text-blue-600">{leads.length} leads</span>
        </div>
        {leads.length > 0 && (
          <button onClick={() => exportCSV(leads)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-gray-300 rounded text-xs font-semibold text-gray-600 hover:bg-gray-50 transition">
            <Download size={12} /> Export CSV
          </button>
        )}
      </div>
      {leads.length === 0 ? (
        <p className="text-center text-sm text-gray-400 py-12">No leads yet. Run a search above.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                {COLS.map(col => (
                  <th key={col.key} onClick={() => handleSort(col.key)}
                    className="px-4 py-2.5 text-left text-xs font-bold text-gray-500 uppercase tracking-wide cursor-pointer select-none whitespace-nowrap hover:bg-gray-100 transition">
                    <span className="inline-flex items-center gap-1">{col.label}
                      {sortKey===col.key && (sortDir==="asc"?<ChevronUp size={11}/>:<ChevronDown size={11}/>)}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sorted.map((lead, i) => (
                <tr key={i} className={clsx("border-b border-gray-100 hover:bg-gray-50 transition", i%2===0?"bg-white":"bg-gray-50/50")}>
                  <td className="px-4 py-3 align-top">
                    <div className="font-semibold text-gray-900">{lead.name}</div>
                    <div className="text-xs text-gray-500 mt-0.5">{lead.company}</div>
                    {lead.linkedin_url && (
                      <a href={lead.linkedin_url} target="_blank" rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-[#0077b5] mt-1 hover:underline">
                        LinkedIn <ExternalLink size={9}/>
                      </a>
                    )}
                  </td>
                  <td className="px-4 py-3 align-top text-gray-700">{lead.role}</td>
                  <td className="px-4 py-3 align-top">
                    <a href={lead.website.startsWith("http")?lead.website:`https://${lead.website}`}
                      target="_blank" rel="noreferrer"
                      className="inline-flex items-center gap-1 text-blue-600 hover:underline text-xs">
                      {lead.website.replace(/^https?:\/\//,"").split("/")[0]}<ExternalLink size={10}/>
                    </a>
                  </td>
                  <td className="px-4 py-3 align-top max-w-xs">
                    <span className="text-xs text-gray-500 leading-relaxed">{lead.relevance_reason}</span>
                  </td>
                  <td className="px-4 py-3 align-top"><span className={badge(lead.confidence)}>{lead.confidence}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
