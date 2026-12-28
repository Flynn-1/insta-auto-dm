import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import WorkspaceShell from "@/components/workspace/WorkspaceShell";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  return <WorkspaceShell user={user}>{children}</WorkspaceShell>;
}
