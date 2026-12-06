import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { EDITOR_COOKIE, safeEqual, sessionToken } from "@/lib/session";

export function passwordConfigured(): boolean {
  return Boolean(process.env.CPFORM_ADMIN_PASSWORD);
}

export async function editorAuthorized(): Promise<boolean> {
  const password = process.env.CPFORM_ADMIN_PASSWORD;
  if (!password) return true;
  const jar = await cookies();
  const token = jar.get(EDITOR_COOKIE)?.value;
  if (!token) return false;
  const expected = await sessionToken(password);
  return safeEqual(token, expected);
}

export async function assertEditor(): Promise<void> {
  if (!(await editorAuthorized())) redirect("/login");
}

export async function signIn(password: string): Promise<boolean> {
  const expectedPassword = process.env.CPFORM_ADMIN_PASSWORD;
  if (!expectedPassword) return true;
  const given = await sessionToken(password);
  const expected = await sessionToken(expectedPassword);
  if (!safeEqual(given, expected)) return false;
  const jar = await cookies();
  jar.set(EDITOR_COOKIE, expected, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return true;
}
