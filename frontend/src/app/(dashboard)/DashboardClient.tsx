"use client";
import SearchForm from "@/components/SearchForm";
import SearchHistory from "@/components/SearchHistory";
import ErrorBoundary from "@/components/ErrorBoundary";
import { useLeadSearch } from "@/hooks/useLeadSearch";

export default function DashboardClient({ userId }: { userId: string }) {
  const { status, search } = useLeadSearch(userId);
  return (
    <ErrorBoundary>
      <div>
        <h1 className="text-lg font-bold text-gray-900">Lead Search</h1>
        <p className="text-sm text-gray-400 mt-0.5">LangGraph agent with MCP-powered web search.</p>
      </div>
      <SearchForm onSearch={search} isRunning={status === "running"} />
      <SearchHistory />
    </ErrorBoundary>
  );
}
