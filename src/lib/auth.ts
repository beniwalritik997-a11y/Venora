import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { prisma } from "./prisma";
import type { UserRole } from "./engines/booking-state";

export const SESSION_COOKIE_NAME = "venora_session";

function getSecretKey() {
  const raw = process.env.AUTH_SECRET || "venora-local-dev-secret-key-2026-delhi-ncr";
  return new TextEncoder().encode(raw);
}

export interface SessionPayload {
  userId: string;
  email: string;
  role: UserRole;
  fullName: string;
}

export async function signSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecretKey());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (!payload.userId || !payload.email || !payload.role) return null;
    return {
      userId: String(payload.userId),
      email: String(payload.email),
      role: String(payload.role) as UserRole,
      fullName: String(payload.fullName || payload.email),
    };
  } catch {
    return null;
  }
}

export async function setSessionCookie(payload: SessionPayload) {
  const token = await signSessionToken(payload);
  const store = await cookies();
  store.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSessionCookie() {
  const store = await cookies();
  store.delete(SESSION_COOKIE_NAME);
}

export async function getSessionUser() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const parsed = await verifySessionToken(token);
  if (!parsed) return null;

  const user = await prisma.user.findUnique({
    where: { id: parsed.userId },
    include: { profile: true, company: true },
  });

  if (!user || user.status === "SUSPENDED") return null;
  return user;
}

export async function requireRole(allowedRoles: UserRole[]) {
  const user = await getSessionUser();
  if (!user) {
    return { error: "Unauthorized. Please sign in.", status: 401 as const, user: null };
  }
  if (!allowedRoles.includes(user.role as UserRole)) {
    return { error: "Forbidden for your account role.", status: 403 as const, user: null };
  }
  return { error: null, status: 200 as const, user };
}
