import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { seedEdnexDefaultsForAccount } from "@/lib/ednex/seed";

export async function POST() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("account_id")
      .eq("user_id", user.id)
      .single();

    if (!profile?.account_id) {
      return NextResponse.json(
        { error: "No account found for user" },
        { status: 400 }
      );
    }

    await seedEdnexDefaultsForAccount(supabase, profile.account_id, user.id);

    return NextResponse.json({ success: true, message: "Ednex Academy defaults seeded." });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

