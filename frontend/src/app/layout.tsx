import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "LeadGen Agent",
  description: "AI lead generation — LangGraph + MCP + OpenRouter",
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
