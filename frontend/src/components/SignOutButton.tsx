"use client";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { signOut } from "@/lib/auth-client";

export default function SignOutButton() {
  const router = useRouter();
  const handle = async () => { await signOut(); router.push("/login"); router.refresh(); };
  return (
    <button onClick={handle} className="inline-flex items-center gap-1.5 text-xs text-gray-400 hover:text-gray-700 transition">
      <LogOut size={13} /> Sign out
    </button>
  );
}
