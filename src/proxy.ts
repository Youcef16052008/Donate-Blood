import { NextResponse, type NextRequest } from "next/server";
import { isLocale } from "@/lib/locale";

/** Arabic is the default for new visitors. Saved preference wins; no browser-language guessing. */
export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (isLocale(pathname.split("/")[1])) return NextResponse.next();

  const saved = req.cookies.get("NEXT_LOCALE")?.value ?? req.cookies.get("hz_lang")?.value;
  const locale = isLocale(saved) ? saved : "ar";
  const url = req.nextUrl.clone();
  url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!api|q/|_next|.*\\..*).*)"],
};
