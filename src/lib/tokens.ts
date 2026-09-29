import { SignJWT, jwtVerify } from "jose";
import { createHash } from "node:crypto";
import { env } from "@/lib/env";

function getSecret() {
  return new TextEncoder().encode(env.SESSION_SECRET);
}

export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function signToken(payload: Record<string, string>, expiresIn: string) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(getSecret());
}

export async function verifyToken<T extends Record<string, unknown>>(token: string) {
  const result = await jwtVerify(token, getSecret());
  return result.payload as T;
}
