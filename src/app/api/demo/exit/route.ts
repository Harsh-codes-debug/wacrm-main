import { NextResponse } from "next/server";
import { DEMO_COOKIE_NAME } from "@/lib/demo/mode";

export async function POST() {
  const res = NextResponse.json({ ok: true, demoMode: false });
  res.cookies.set({
    name: DEMO_COOKIE_NAME,
    value: "",
    path: "/",
    sameSite: "lax",
    httpOnly: false,
    secure: process.env.NODE_ENV === "production",
    maxAge: 0,
  });
  return res;
}
