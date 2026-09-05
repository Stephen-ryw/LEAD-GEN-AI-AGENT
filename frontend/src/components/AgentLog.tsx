"use client";
import { useEffect, useRef } from "react";
import { Search, Brain, Info, UserCheck } from "lucide-react";
import clsx from "clsx";
import type { LogEntry } from "@/types";

interface Props { logs: LogEntry[]; isRunning: boolean; }

const CFG = {
  status:   { Icon: Info,      row: "border-l-gray-300 bg-gray-50",     text: "text-gray-500"   },
  thinking: { Icon: Brain,     row: "border-l-violet-400 bg-violet-50", text: "text-violet-700" },
  search:   { Icon: Search,    row: "border-l-blue-400 bg-blue-50",     text: "text-blue-700"   },
  lead:     { Icon: UserCheck, row: "border-l-green-400 bg-green-50",   text: "text-green-700"  },
} as const;

export default function AgentLog({ logs, isRunning }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { ref.current?.scrollIntoView({ behavior: "smooth" }); }, [logs]);

  return (
    <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
      <div className="px-5 py-3 border-b border-gray-200 bg-gray-50 flex items-center gap-2">
        {isRunning && <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />}
        <span className="text-xs font-bold text-gray-500 uppercase tracking-wide">Agent Activity</span>
        {isRunning && <span className="text-xs text-gray-400 ml-auto">LangGraph running…</span>}
      </div>
      <div className="max-h-72 overflow-y-auto py-2">
        {logs.length === 0
          ? <p className="text-center text-sm text-gray-400 py-6">Agent steps will stream here in real time.</p>
          : logs.map((log, i) => {
              const cfg = CFG[log.type] ?? CFG.status;
              const { Icon } = cfg;
              return (
                <div key={i} className={clsx("flex items-start gap-2 px-5 py-2 border-l-4 mb-0.5", cfg.row)}>
                  <Icon size={13} className={clsx("mt-0.5 shrink-0", cfg.text)} />
                  <span className={clsx("text-xs leading-relaxed", cfg.text)}>{log.message}</span>
                </div>
              );
            })}
        <div ref={ref} />
      </div>
    </div>
  );
}
