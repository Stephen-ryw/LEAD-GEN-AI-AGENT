"use client";

import { useState, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { startSearch, openStream, updateSearchStatus } from "@/lib/api";
import type { Lead, LogEntry, SearchStatus, SearchFormData } from "@/types";

export function useLeadSearch(userId: string) {
  const router = useRouter();
  const [status,   setStatus]   = useState<SearchStatus>("idle");
  const [logs,     setLogs]     = useState<LogEntry[]>([]);
  const [leads,    setLeads]    = useState<Lead[]>([]);
  const [error,    setError]    = useState<string | null>(null);
  const [searchId, setSearchId] = useState<string | null>(null);
  const esRef = useRef<EventSource | null>(null);

  const addLog = (type: LogEntry["type"], message: string) =>
    setLogs((p) => [...p, { type, message, ts: Date.now() }]);

  const search = useCallback(async (formData: SearchFormData) => {
    setStatus("running");
    setLogs([]);
    setLeads([]);
    setError(null);

    try {
      // 1. Create search record in Postgres via Next.js API
      const res = await fetch("/api/searches", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify(formData),
      });
      if (!res.ok) throw new Error("Failed to create search record");
      const record = await res.json();
      const sid    = record.id as string;
      setSearchId(sid);

      // 2. Start agent run on Render backend
      const { run_id } = await startSearch(formData, sid);

      // 3. Navigate to live search page
      router.push(`/search/${sid}`);

      // 4. Open SSE stream
      const es = openStream(run_id, async (event) => {
        const type = event.type as string;
        switch (type) {
          case "status":   addLog("status",   event.message as string); break;
          case "thinking": addLog("thinking", event.message as string); break;
          case "search":   addLog("search",   event.message as string); break;
          case "lead": {
            const lead = event.lead as Lead;
            setLeads((p) => [...p, lead]);
            addLog("lead", `Found: ${lead.name} @ ${lead.company}`);
            break;
          }
          case "error":
            setError(event.message as string);
            setStatus("error");
            await updateSearchStatus(sid, "error");
            es.close();
            break;
          case "done":
            setStatus("completed");
            await updateSearchStatus(sid, "completed");
            es.close();
            break;
        }
      });
      esRef.current = es;
    } catch (err) {
      setError((err as Error).message);
      setStatus("error");
    }
  }, [userId, router]);

  return { status, logs, leads, error, searchId, search };
}
