import SetupView from "@/components/workspace/SetupView";

export const dynamic = "force-dynamic";

export default function SetupPage() {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  return <SetupView appUrl={appUrl} />;
}
