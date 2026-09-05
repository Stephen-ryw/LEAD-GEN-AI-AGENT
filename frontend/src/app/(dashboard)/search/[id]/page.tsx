"use client";
import { useEffect, useState, useRef } from "react";
import { useParams } from "next/navigation";
import { ArrowLeft, AlertTriangle, Loader2 } from "lucide-react";
import AgentLog from "@/components/AgentLog";
import LeadsTable from "@/components/LeadsTable";
import ErrorBoundary from "@/components/ErrorBoundary";
import LoadingSkeleton from "@/components/LoadingSkeleton";
import type { Search, Lead, LogEntry } from "@/types";

const BACKEND = process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://localhost:8000";

const pill = (s: string) =>
  s === "completed" ? "bg-green-50 text-green-700 border-green-200" :
  s === "running"   ? "bg-blue-50 text-blue-600 border-blue-200" :
                      "bg-red-50 text-red-500 border-red-200";

export default function SearchPage() {
  const { id }  = useParams<{ id: string }>();
  const [search,  setSearch]  = useState<Search | null>(null);
  const [leads,   setLeads]   = useState<Lead[]>([]);
  const [logs,    setLogs]    = useState<LogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState<string | null>(null);
  const esRef = useRef<EventSource | null>(null);

  const addLog = (type: LogEntry["type"], message: string) =>
    setLogs(p => [...p, { type, message, ts: Date.now() }]);

  useEffect(() => {
    if (!id) return;
    fetch(`/api/searches/${id}`)
      .then(r => { if (!r.ok) throw new Error("Not found"); return r.json(); })
      .then((d: Search) => { setSearch(d); setLeads(d.leads ?? []); })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (!search || search.status !== "running") return;
    const es = new EventSource(`${BACKEND}/api/stream-by-search/${id}`);
    es.onmessage = e => {
      try {
        const ev = JSON.parse(e.data) as Record<string, unknown>;
        switch (ev.type as string) {
          case "status":   addLog("status",   ev.message as string); break;
          case "thinking": addLog("thinking", ev.message as string); break;
          case "search":   addLog("search",   ev.message as string); break;
          case "lead":
            setLeads(p => [...p, ev.lead as Lead]);
            addLog("lead", `Found: ${(ev.lead as Lead).name} @ ${(ev.lead as Lead).company}`);
            break;
          case "done":
            setSearch(s => s ? { ...s, status: "completed" } : s);
            es.close();
            break;
          case "error":
            setError(ev.message as string);
            setSearch(s => s ? { ...s, status: "error" } : s);
            es.close();
            break;
        }
      } catch { /* ignore */ }
    };
    es.onerror = () => es.close();
    esRef.current = es;
    return () => es.close();
  }, [search?.status, id]);

  if (loading) return <div className="max-w-5xl mx-auto px-6 py-8"><LoadingSkeleton /></div>;
  if (error && !search) return (
    <div className="max-w-5xl mx-auto px-6 py-8">
      <div className="bg-red-50 border border-red-200 rounded-lg p-6 flex items-center gap-3">
        <AlertTriangle size={18} className="text-red-400" />
        <p className="text-sm text-red-700">{error}</p>
        <a href="/dashboard" className="ml-auto text-xs text-blue-600 hover:underline">← Back</a>
      </div>
    </div>
  );
  if (!search) return null;

  return (
    <ErrorBoundary>
      <div className="flex items-start gap-3 flex-wrap">
        <a href="/dashboard" className="inline-flex items-center gap-1.5 text-xs text-gray-400 hover:text-gray-700 transition mt-1">
          <ArrowLeft size={13} /> Back
        </a>
        <div className="flex-1 min-w-0">
          <h1 className="text-lg font-bold text-gray-900 truncate">{search.job_title} · {search.industry}</h1>
          <p className="text-xs text-gray-400 mt-0.5">
            {search.location && `${search.location} · `}
            {new Date(search.created_at).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}
          </p>
        </div>
        <span className={`text-xs font-semibold px-2.5 py-1 rounded border flex items-center gap-1.5 ${pill(search.status)}`}>
          {search.status === "running" && <Loader2 size={11} className="animate-spin" />}
          {search.status}
        </span>
      </div>

      <div className="bg-white border border-gray-200 rounded-lg px-5 py-4 flex flex-wrap gap-x-8 gap-y-3">
        {[
          ["Industry",     search.industry],
          ["Job Title",    search.job_title],
          ["Location",     search.location     || "Any"],
          ["Company Size", search.company_size  || "Any"],
          ["Keywords",     search.keywords      || "—"],
          ["Target Leads", String(search.num_leads)],
        ].map(([label, value]) => (
          <div key={label}>
            <div className="text-xs font-semibold text-gray-400 uppercase tracking-wide">{label}</div>
            <div className="text-sm text-gray-800 mt-0.5">{value}</div>
          </div>
        ))}
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-sm text-red-600 flex items-center gap-2">
          <AlertTriangle size={14} /> {error}
        </div>
      )}

      {(logs.length > 0 || search.status === "running") && (
        <AgentLog logs={logs} isRunning={search.status === "running"} />
      )}

      <LeadsTable leads={leads} />
    </ErrorBoundary>
  );
}
