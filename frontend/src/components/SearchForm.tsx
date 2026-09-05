"use client";
import { useState } from "react";
import { Search, Loader2 } from "lucide-react";
import type { SearchFormData } from "@/types";

interface Props { onSearch: (d: SearchFormData) => void; isRunning: boolean; }

const SIZES = ["Any", "1–10", "11–50", "51–200", "201–500", "500+"];
const inp = "w-full px-3 py-2 text-sm border border-gray-300 rounded-md bg-white text-gray-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition";
const lbl = "block text-xs font-semibold text-gray-600 mb-1 uppercase tracking-wide";

export default function SearchForm({ onSearch, isRunning }: Props) {
  const [form, setForm] = useState<SearchFormData>({ industry:"", job_title:"", location:"", company_size:"", keywords:"", num_leads:10, max_iterations:5 });
  const set = (k: keyof SearchFormData) => (e: React.ChangeEvent<HTMLInputElement|HTMLSelectElement>) => setForm(f => ({ ...f, [k]: e.target.value }));

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-6">
      <h2 className="text-sm font-bold text-gray-900 mb-1">Search Parameters</h2>
      <p className="text-xs text-gray-400 mb-5">Define your target profile. The LangGraph agent will search via MCP.</p>
      <div className="grid grid-cols-2 gap-4">
        <div><label className={lbl}>Industry <span className="text-red-500">*</span></label>
          <input className={inp} placeholder="e.g. SaaS, Fintech" value={form.industry} onChange={set("industry")} /></div>
        <div><label className={lbl}>Job Title <span className="text-red-500">*</span></label>
          <input className={inp} placeholder="e.g. CTO, VP Engineering" value={form.job_title} onChange={set("job_title")} /></div>
        <div><label className={lbl}>Location</label>
          <input className={inp} placeholder="e.g. New York, UK" value={form.location} onChange={set("location")} /></div>
        <div><label className={lbl}>Company Size</label>
          <select className={inp} value={form.company_size} onChange={set("company_size")}>
            {SIZES.map(s => <option key={s} value={s === "Any" ? ""}>{s}</option>)}
          </select></div>
        <div className="col-span-2"><label className={lbl}>Keywords</label>
          <input className={inp} placeholder="e.g. Series A, open source, hiring" value={form.keywords} onChange={set("keywords")} /></div>
        <div><label className={lbl}>Number of Leads</label>
          <input className={inp} type="number" min={1} max={50} value={form.num_leads} onChange={set("num_leads")} /></div>
        <div><label className={lbl}>Max Iterations</label>
          <input className={inp} type="number" min={1} max={10} value={form.max_iterations} onChange={set("max_iterations")} /></div>
      </div>
      <div className="mt-5 flex items-center gap-3">
        <button onClick={() => { if (!isRunning && form.industry && form.job_title) onSearch(form); }} disabled={isRunning}
          className="inline-flex items-center gap-2 px-5 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white text-sm font-semibold rounded-md transition">
          {isRunning ? <Loader2 size={14} className="animate-spin" /> : <Search size={14} />}
          {isRunning ? "Agent Running…" : "Run Search"}
        </button>
        <span className="text-xs text-gray-400">* Required</span>
      </div>
    </div>
  );
}
