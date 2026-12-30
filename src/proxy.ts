import { NextResponse, type NextRequest } from "next/server";

export async function proxy(request: NextRequest) {
  const hasSession = Boolean(request.cookies.get("moallem_session")?.value);
  const path = request.nextUrl.pathname;
  if (path === "/api/cron/remind") {
  return NextResponse.next();
}
  const isLogin = path.startsWith("/login");

  if (!hasSession && !isLogin) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  if (hasSession && isLogin) {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|css|js|woff2?)).*)",
  ],
};