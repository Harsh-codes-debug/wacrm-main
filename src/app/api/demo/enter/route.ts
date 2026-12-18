import { NextResponse } from "next/server";
import { DEMO_COOKIE_NAME, isDemoModeEnabledByEnv } from "@/lib/demo/mode";

export async function POST() {
  if (!isDemoModeEnabledByEnv()) {
    return NextResponse.json(
      {
        error:
          "Demo Mode is disabled on this server. Set NEXT_PUBLIC_DEMO_MODE=true to enable the isolated client presentation environment.",
      },
      { status: 403 },
    );
  }

  const res = NextResponse.json({
    ok: true,
    demoMode: true,
    message: "Entered isolated Demo Mode. Outbound messaging is disabled.",
  });

  res.cookies.set({
    name: DEMO_COOKIE_NAME,
    value: "1",
    path: "/",
    sameSite: "lax",
    httpOnly: false,
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 7,
  });

  return res;
}
