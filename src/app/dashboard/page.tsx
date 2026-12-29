import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import HomeView from "@/components/workspace/HomeView";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const firstName = user.name.trim().split(/\s+/)[0] || "there";
  return <HomeView firstName={firstName} />;
}
