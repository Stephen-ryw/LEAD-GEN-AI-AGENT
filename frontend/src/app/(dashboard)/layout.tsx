import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { Zap } from "lucide-react";
import SignOutButton from "@/components/SignOutButton";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await auth.api.getSession({ headers: headers() });
  if (!session) redirect("/login");

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 px-8 h-14 flex items-center">
        <a href="/dashboard" className="flex items-center gap-2 hover:opacity-80 transition">
          <Zap size={18} className="text-blue-600" />
          <span className="text-sm font-bold text-gray-900 tracking-tight">LeadGen Agent</span>
        </a>
        <div className="w-px h-5 bg-gray-200 mx-4" />
        <span className="text-xs text-gray-400">LangGraph · MCP · OpenRouter</span>
        <div className="ml-auto flex items-center gap-4">
          <span className="text-xs text-gray-500">{session.user.email}</span>
          <SignOutButton />
        </div>
      </header>
      <main className="max-w-5xl mx-auto px-6 py-8 flex flex-col gap-5">{children}</main>
    </div>
  );
}
