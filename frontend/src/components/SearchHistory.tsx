"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Clock, CheckCircle, XCircle, Loader2, ChevronRight } from "lucide-react";
import clsx from "clsx";
import type { Search } from "@/types";

export default function SearchHistory() {
  const router = useRouter();
  const [searches, setSearches] = useState<Search[]>([]);
  const [loading,  setLoading]  = useState(true);

  useEffect(() => {
    fetch("/api/searches").then(r => r.json()).then(d => setSearches(Array.isArray(d) ? d : [])).finally(() => setLoading(false));
  }, []);

  return (
    <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
      <div className="px-5 py-3 border-b border-gray-200 bg-gray-50 flex items-center gap-2">
        <Clock size={13} className="text-gray-400" />
        <span className="text-xs font-bold text-gray-500 uppercase tracking-wide">Recent Searches</span>
      </div>
      {loading ? (
        <div className="flex items-center gap-2 px-5 py-4 text-sm text-gray-400">
          <Loader2 size={14} className="animate-spin" /> Loading…
        </div>
      ) : searches.length === 0 ? (
        <p className="text-center text-sm text-gray-400 py-8">No searches yet. Run your first search above.</p>
      ) : (
        <ul className="divide-y divide-gray-100">
          {searches.map(s => (
            <li key={s.id} onClick={() => router.push(`/search/${s.id}`)}
              className="flex items-center gap-3 px-5 py-3 hover:bg-gray-50 cursor-pointer transition group">
              {s.status === "running"   && <Loader2 size={14} className="text-blue-500 animate-spin shrink-0" />}
              {s.status === "completed" && <CheckCircle size={14} className="text-green-500 shrink-0" />}
              {s.status === "error"     && <XCircle size={14} className="text-red-400 shrink-0" />}
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-gray-800 truncate">{s.job_title} · {s.industry}</div>
                <div className="text-xs text-gray-400 mt-0.5">
                  {s.location && `${s.location} · `}
                  {new Date(s.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                </div>
              </div>
              <span className={clsx("text-xs font-semibold px-2 py-0.5 rounded border",
                s.status === "completed" && "bg-green-50 text-green-700 border-green-200",
                s.status === "running"   && "bg-blue-50 text-blue-600 border-blue-200",
                s.status === "error"     && "bg-red-50 text-red-500 border-red-200",
              )}>{s.status}</span>
              <ChevronRight size={14} className="text-gray-300 group-hover:text-gray-500 transition" />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
