import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { normalizePhone, isValidE164 } from "@/lib/whatsapp/phone-utils";
import { EDNEX_COURSES } from "@/lib/ednex/courses";
import { runAutomationsForTrigger } from "@/lib/automations/engine";

// Admin client bypassing RLS for incoming external webhooks
function getAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );
}

export async function POST(req: Request) {
  try {
    const url = new URL(req.url);
    const authHeader = req.headers.get("authorization") || req.headers.get("x-webhook-secret");
    const querySecret = url.searchParams.get("secret");

    const expectedSecret =
      process.env.GOOGLE_WEBHOOK_SECRET ||
      process.env.SUPABASE_SERVICE_ROLE_KEY;

    const providedSecret =
      authHeader?.replace(/^Bearer\s+/i, "") || querySecret;

    if (!providedSecret || providedSecret !== expectedSecret) {
      return NextResponse.json(
        { error: "Unauthorized: Invalid or missing webhook secret" },
        { status: 401 }
      );
    }

    const body = await req.json().catch(() => null);
    if (!body || !body.phone) {
      return NextResponse.json(
        { error: "Bad Request: 'phone' is required" },
        { status: 400 }
      );
    }

    const supabase = getAdminClient();

    // 1. Resolve Account
    // Pick the explicitly provided account_id, or default to the primary account
    let accountId = body.account_id;
    let ownerUserId = null;

    if (!accountId) {
      const { data: primaryAccount } = await supabase
        .from("accounts")
        .select("id, owner_user_id")
        .order("created_at", { ascending: true })
        .limit(1)
        .single();

      if (!primaryAccount) {
        return NextResponse.json(
          { error: "No active account found to assign lead" },
          { status: 500 }
        );
      }
      accountId = primaryAccount.id;
      ownerUserId = primaryAccount.owner_user_id;
    }

    // 2. Normalize Phone Number
    const rawPhone = String(body.phone).trim();
    const phone = normalizePhone(rawPhone);

    const name = body.name?.trim() || "New Student Enquiry";
    const email = body.email?.trim() || null;
    const course = body.course?.trim() || null;
    const source = body.source?.trim() || "Google Form";
    const notes = body.notes?.trim() || null;

    // 3. Find or Create Contact
    let contactId: string | null = null;
    const { data: existingContact } = await supabase
      .from("contacts")
      .select("id, name, email")
      .eq("account_id", accountId)
      .eq("phone", phone)
      .maybeSingle();

    if (existingContact) {
      contactId = existingContact.id;
      // Update missing info if present
      const updates: Record<string, unknown> = {};
      if (!existingContact.name && name) updates.name = name;
      if (!existingContact.email && email) updates.email = email;
      if (Object.keys(updates).length > 0) {
        await supabase.from("contacts").update(updates).eq("id", contactId);
      }
    } else {
      const { data: newContact, error: insertError } = await supabase
        .from("contacts")
        .insert({
          account_id: accountId,
          user_id: ownerUserId,
          phone,
          name,
          email,
          company: "Ednex Academy",
        })
        .select("id")
        .single();

      if (insertError || !newContact) {
        throw new Error(insertError?.message || "Failed to create contact");
      }
      contactId = newContact.id;
    }

    // 4. Tag Association
    // Identify tags to apply: "New Leads", plus course-specific tag
    const tagsToApply = ["New Leads"];

    if (course) {
      const matchedCourse = EDNEX_COURSES.find(
        (c) =>
          c.name.toLowerCase().includes(course.toLowerCase()) ||
          course.toLowerCase().includes(c.name.toLowerCase()) ||
          course.toLowerCase().includes(c.shortCode.toLowerCase())
      );
      if (matchedCourse) {
        tagsToApply.push(matchedCourse.categoryTag);
      }
    }

    if (source.toLowerCase().includes("webinar")) {
      tagsToApply.push("Webinar Registrations");
    }

    for (const tagName of tagsToApply) {
      const { data: tagRow } = await supabase
        .from("tags")
        .select("id")
        .eq("account_id", accountId)
        .eq("name", tagName)
        .maybeSingle();

      if (tagRow) {
        await supabase
          .from("contact_tags")
          .upsert({ contact_id: contactId, tag_id: tagRow.id }, { onConflict: "contact_id,tag_id" });
      }
    }

    // 5. Store Custom Field Values (Course, Source)
    if (course) {
      const { data: courseField } = await supabase
        .from("custom_fields")
        .select("id")
        .eq("account_id", accountId)
        .eq("field_name", "Interested Course")
        .maybeSingle();

      if (courseField) {
        await supabase.from("contact_custom_values").upsert({
          contact_id: contactId,
          custom_field_id: courseField.id,
          value: course,
        }, { onConflict: "contact_id,custom_field_id" });
      }
    }

    if (source) {
      const { data: sourceField } = await supabase
        .from("custom_fields")
        .select("id")
        .eq("account_id", accountId)
        .eq("field_name", "Lead Source")
        .maybeSingle();

      if (sourceField) {
        await supabase.from("contact_custom_values").upsert({
          contact_id: contactId,
          custom_field_id: sourceField.id,
          value: source,
        }, { onConflict: "contact_id,custom_field_id" });
      }
    }

    // 6. Save Enquiry Note
    if (notes) {
      await supabase.from("contact_notes").insert({
        contact_id: contactId,
        user_id: ownerUserId,
        account_id: accountId,
        note_text: `[${source}] ${notes}`,
      });
    }

    // 7. Deal Creation in Student Admissions Pipeline
    let dealId: string | null = null;
    const { data: pipeline } = await supabase
      .from("pipelines")
      .select("id")
      .eq("account_id", accountId)
      .limit(1)
      .maybeSingle();

    if (pipeline) {
      const { data: stage } = await supabase
        .from("pipeline_stages")
        .select("id")
        .eq("pipeline_id", pipeline.id)
        .order("position", { ascending: true })
        .limit(1)
        .maybeSingle();

      if (stage) {
        const dealTitle = `${name} — ${course || "New Enquiry"}`;
        const { data: newDeal } = await supabase
          .from("deals")
          .insert({
            account_id: accountId,
            user_id: ownerUserId,
            pipeline_id: pipeline.id,
            stage_id: stage.id,
            contact_id: contactId,
            title: dealTitle,
            value: 0,
            notes: notes || `Enquiry from ${source}`,
          })
          .select("id")
          .single();

        dealId = newDeal?.id || null;
      }
    }

    // 8. Trigger Automations (e.g. Welcome WhatsApp message)
    try {
      await runAutomationsForTrigger({
        triggerType: "new_contact_created",
        contactId,
        accountId,
      });
    } catch (autoErr) {
      console.warn("[google-lead] automation trigger warning:", autoErr);
    }

    return NextResponse.json({
      success: true,
      message: "Lead successfully ingested into Ednex Academy CRM",
      data: {
        contact_id: contactId,
        phone,
        name,
        email,
        course,
        deal_id: dealId,
        tags_applied: tagsToApply,
      },
    });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Internal Server Error";
    console.error("[google-lead] error:", err);
    return NextResponse.json({ error: errorMsg }, { status: 500 });
  }
}
