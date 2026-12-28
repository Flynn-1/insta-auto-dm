import DashboardClient from "@/components/DashboardClient";

export default function HomePage() {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  return <DashboardClient appUrl={appUrl} />;
}
