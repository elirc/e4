"use client";

import { useState } from "react";

export function LoginForm() {
  const [message, setMessage] = useState<string | null>(null);

  async function handleSubmit(formData: FormData) {
    const response = await fetch("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({
        email: formData.get("email"),
        password: formData.get("password"),
      }),
      headers: {
        "content-type": "application/json",
      },
    });

    const payload = (await response.json()) as { ok?: boolean; error?: string; redirectTo?: string };

    if (!response.ok || !payload.ok) {
      setMessage(payload.error ?? "Unable to sign in.");
      return;
    }

    window.location.assign(payload.redirectTo ?? "/admin");
  }

  async function handleMagicLink(formData: FormData) {
    const response = await fetch("/api/auth/magic-link", {
      method: "POST",
      body: JSON.stringify({
        email: formData.get("email"),
      }),
      headers: {
        "content-type": "application/json",
      },
    });

    const payload = (await response.json()) as { magicLink?: string; error?: string };
    setMessage(payload.magicLink ?? payload.error ?? "Magic link request sent.");
  }

  return (
    <div className="space-y-8 rounded-[2rem] border border-stone-300 bg-white/70 p-6 shadow-sm">
      <form
        action={async (formData) => {
          await handleSubmit(formData);
        }}
        className="space-y-5"
      >
        <div className="space-y-2">
          <label htmlFor="email" className="text-sm font-medium text-stone-700">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            defaultValue="owner@example.com"
            className="w-full rounded-2xl border border-stone-300 bg-white px-4 py-3"
          />
        </div>
        <div className="space-y-2">
          <label htmlFor="password" className="text-sm font-medium text-stone-700">
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            required
            defaultValue="owner-demo-password"
            className="w-full rounded-2xl border border-stone-300 bg-white px-4 py-3"
          />
        </div>
        <button className="w-full rounded-full bg-stone-950 px-5 py-3 font-medium text-stone-50">
          Sign in
        </button>
      </form>

      <form
        action={async (formData) => {
          await handleMagicLink(formData);
        }}
        className="space-y-4 border-t border-stone-200 pt-5"
      >
        <button className="w-full rounded-full border border-stone-400 px-5 py-3 font-medium text-stone-900">
          Send magic link
        </button>
      </form>

      {message ? <p className="rounded-2xl bg-stone-100 px-4 py-3 text-sm text-stone-700">{message}</p> : null}
    </div>
  );
}
