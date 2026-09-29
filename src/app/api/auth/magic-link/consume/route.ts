import { NextResponse } from "next/server";
import { SESSION_COOKIE } from "@/lib/constants";
import { issueSessionToken } from "@/server/auth/service";
import { verifyToken } from "@/lib/tokens";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const token = searchParams.get("token");

  if (!token) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  try {
    const payload = await verifyToken<Record<string, string>>(token);

    if (payload.purpose !== "magic-link" || !payload.sub || !payload.email) {
      throw new Error("Invalid magic link.");
    }

    const sessionToken = await issueSessionToken({
      userId: payload.sub,
      email: payload.email,
      name: payload.email,
      roles: ["member"],
      isPaid: false,
    });

    const response = NextResponse.redirect(new URL("/admin", request.url));
    response.cookies.set(SESSION_COOKIE, sessionToken, {
      httpOnly: true,
      path: "/",
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 24 * 14,
    });

    return response;
  } catch {
    return NextResponse.redirect(new URL("/login", request.url));
  }
}
