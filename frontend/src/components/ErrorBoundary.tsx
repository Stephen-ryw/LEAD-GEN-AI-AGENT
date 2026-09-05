"use client";
import { Component, ReactNode } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";

interface Props { children: ReactNode; }
interface State { hasError: boolean; message: string; }

export default class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) { super(props); this.state = { hasError: false, message: "" }; }
  static getDerivedStateFromError(e: Error): State { return { hasError: true, message: e.message }; }
  reset = () => this.setState({ hasError: false, message: "" });
  render() {
    if (this.state.hasError) return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-6 flex flex-col items-center gap-3 text-center">
        <AlertTriangle size={20} className="text-red-400" />
        <div>
          <p className="text-sm font-semibold text-red-700">Something went wrong</p>
          <p className="text-xs text-red-500 mt-1">{this.state.message}</p>
        </div>
        <button onClick={this.reset} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-red-600 border border-red-300 rounded hover:bg-red-100 transition">
          <RefreshCw size={12} /> Try again
        </button>
      </div>
    );
    return this.props.children;
  }
}
