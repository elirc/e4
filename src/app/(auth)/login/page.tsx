import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/login-form";
import { SiteShell } from "@/components/site-shell";
import { getSessionUser } from "@/server/auth/service";

export default async function LoginPage() {
  const session = await getSessionUser();

  if (session) {
    redirect("/admin");
  }

  return (
    <SiteShell>
      <div className="mx-auto grid max-w-5xl gap-8 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="space-y-4">
          <p className="text-sm uppercase tracking-[0.28em] text-stone-500">Authentication</p>
          <h1 className="font-serif text-5xl leading-tight text-stone-950">Login with a password or generate a magic link.</h1>
          <p className="text-lg leading-8 text-stone-700">
            Admin and member access both use the same session system. Invite, unsubscribe, and magic-link flows are all signed.
          </p>
          <div className="rounded-[2rem] border border-stone-300/70 bg-white/70 p-6">
            <p className="text-sm text-stone-700">
              Looking for a public entry point instead? Start from the <Link href="/" className="font-medium underline">homepage</Link>.
            </p>
          </div>
        </div>
        <LoginForm />
      </div>
    </SiteShell>
  );
}
