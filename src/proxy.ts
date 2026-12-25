import { NextResponse, type NextRequest } from "next/server";
import { isLocale } from "@/lib/locale";

/** Arabic is the default. French is used when the visitor chose it or the browser asks for it first. */
export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (isLocale(pathname.split("/")[1])) return NextResponse.next();

  const saved = req.cookies.get("hz_lang")?.value;
  const asked = (req.headers.get("accept-language") ?? "")
    .toLowerCase()
    .split(",")
    .map((l) => l.trim().slice(0, 2));
  const locale = isLocale(saved) ? saved : (asked.find(isLocale) ?? "ar");
  const url = req.nextUrl.clone();
  url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!api|q/|_next|.*\\..*).*)"],
};
