import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import BrandLogo from "@/components/BrandLogo";
import ResetPasswordForm from "@/components/auth/ResetPasswordForm";
import { buildPageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata = buildPageMetadata({
  title: "Reset Password",
  description: "Choose a new password for your cylrcDM Studio account.",
  path: "/reset-password",
  noIndex: true,
});

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const params = await searchParams;
  const token = typeof params?.token === "string" ? params.token.trim() : "";

  return (
    <div
      data-theme="light"
      className="bg-blueprint-grid flex min-h-[100dvh] flex-col bg-[#f5f5f5] px-4 py-8 text-[#0f0f0f]"
    >
      <div className="mx-auto flex w-full max-w-[440px] items-center justify-between">
        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center gap-2 text-[#0f0f0f]"
        >
          <BrandLogo size={28} priority className="rounded-full" />
          <span className="font-display text-base font-bold">cylrcDM</span>
        </Link>
        <Link
          href="/login"
          className="inline-flex min-h-[44px] items-center gap-1.5 font-mono text-xs font-bold uppercase text-[#525252] hover:text-[#0f0f0f]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Log In
        </Link>
      </div>

      <main className="mx-auto flex w-full max-w-[440px] flex-1 items-center py-8">
        <div className="w-full">
          <ResetPasswordForm token={token} />
        </div>
      </main>
    </div>
  );
}
