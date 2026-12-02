import { type NextRequest, NextResponse } from "next/server";
import { pickLocale } from "@/lib/showcase/i18n";

/** Sends the bare site root to the language the browser asks for. */
export function proxy(request: NextRequest) {
  const locale = pickLocale(request.headers.get("accept-language"));
  return NextResponse.redirect(new URL(`/${locale}`, request.url));
}

export const config = { matcher: "/" };
