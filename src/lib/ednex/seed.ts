import { SupabaseClient } from "@supabase/supabase-js";
import {
  EDNEX_SEGMENTATION_TAGS,
  EDNEX_CUSTOM_FIELDS,
  EDNEX_PIPELINE_STAGES,
} from "./courses";

/**
 * Ensures that the given account has all Ednex Academy default tags,
 * custom student fields, and the Student Admissions Pipeline properly seeded.
 */
export async function seedEdnexDefaultsForAccount(
  supabase: SupabaseClient,
  accountId: string,
  userId: string
) {
  // 1. Seed Tags
  for (const tag of EDNEX_SEGMENTATION_TAGS) {
    const { data: existing } = await supabase
      .from("tags")
      .select("id")
      .eq("account_id", accountId)
      .eq("name", tag.name)
      .maybeSingle();

    if (!existing) {
      await supabase.from("tags").insert({
        account_id: accountId,
        user_id: userId,
        name: tag.name,
        color: tag.color,
      });
    }
  }

  // 2. Seed Custom Fields
  for (const field of EDNEX_CUSTOM_FIELDS) {
    const { data: existing } = await supabase
      .from("custom_fields")
      .select("id")
      .eq("account_id", accountId)
      .eq("field_name", field.fieldName)
      .maybeSingle();

    if (!existing) {
      await supabase.from("custom_fields").insert({
        account_id: accountId,
        user_id: userId,
        field_name: field.fieldName,
        field_type: field.fieldType,
        field_options: field.fieldOptions ? JSON.stringify(field.fieldOptions) : null,
      });
    }
  }

  // 3. Seed Pipeline
  const { data: existingPipelines } = await supabase
    .from("pipelines")
    .select("id")
    .eq("account_id", accountId)
    .limit(1);

  if (!existingPipelines || existingPipelines.length === 0) {
    const { data: newPipeline } = await supabase
      .from("pipelines")
      .insert({
        account_id: accountId,
        user_id: userId,
        name: "Student Admissions Pipeline",
      })
      .select("id")
      .single();

    if (newPipeline) {
      const stageInserts = EDNEX_PIPELINE_STAGES.map((s) => ({
        pipeline_id: newPipeline.id,
        name: s.name,
        position: s.position,
        color: s.color,
      }));
      await supabase.from("pipeline_stages").insert(stageInserts);
    }
  }

  return { success: true };
}

