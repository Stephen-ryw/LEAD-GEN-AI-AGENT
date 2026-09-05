import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import DashboardClient from "./DashboardClient";

export default async function DashboardPage() {
  const session = await auth.api.getSession({ headers: headers() });
  return <DashboardClient userId={session!.user.id} />;
}
