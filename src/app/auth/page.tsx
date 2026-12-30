import Link from "next/link";
import { AuthForm } from "@/components/auth-form";
import { isNeonAuthConfigured } from "@/lib/auth/server";

function safeRedirect(value: string | string[] | undefined) {
  return typeof value === "string" && value.startsWith("/") && !value.startsWith("//")
    ? value
    : "/";
}

export default async function AuthPage({ searchParams }: PageProps<"/auth">) {
  const params = await searchParams;
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 bg-[#F8F6F1] p-6">
      <div className="text-center">
        <p className="text-xs font-semibold tracking-wide text-[#2F5D50] uppercase">
          Orchidarium
        </p>
        <p className="mt-1 text-sm text-[#52605A]">
          Sign in to sync your orchids and bloom collection across devices.
        </p>
      </div>
      <AuthForm
        configured={isNeonAuthConfigured()}
        initialMode={params.mode === "sign-up" ? "sign-up" : "sign-in"}
        redirectTo={safeRedirect(params.redirect)}
      />
      <Link
        href="/"
        className="text-xs font-medium text-[#52605A] underline-offset-4 hover:text-[#1C2521] hover:underline"
      >
        Back to my conservatory
      </Link>
    </main>
  );
}
