import { NextResponse, type NextRequest } from "next/server";
import { EDITOR_COOKIE, safeEqual, sessionToken } from "@/lib/session";

export async function proxy(request: NextRequest) {
  const password = process.env.CPFORM_ADMIN_PASSWORD;
  if (!password) return NextResponse.next();

  const { pathname } = request.nextUrl;
  if (
    pathname.startsWith("/f/") ||
    pathname === "/login" ||
    pathname.startsWith("/_next") ||
    pathname === "/favicon.ico" ||
    pathname === "/icon.svg"
  ) {
    return NextResponse.next();
  }

  const token = request.cookies.get(EDITOR_COOKIE)?.value;
  const expected = await sessionToken(password);
  if (token && safeEqual(token, expected)) return NextResponse.next();

  const url = request.nextUrl.clone();
  url.pathname = "/login";
  url.search = "";
  url.searchParams.set("from", pathname);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.svg$).*)"],
};
