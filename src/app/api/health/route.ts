import { NextResponse } from "next/server";
import { getDatabaseEngineName } from "@/lib/db";
import { isSupabaseConfigured, getSupabaseAdmin } from "@/lib/supabase/server";
import { isCloudinaryConfigured } from "@/lib/cloudinary";

export const dynamic = "force-dynamic";

export async function GET() {
  const supabaseConfigured = isSupabaseConfigured();
  const cloudinaryConfigured = isCloudinaryConfigured();
  const hasSessionSecret = Boolean(process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16);
  const database = getDatabaseEngineName();
  let dbReachable = false;
  let dbError: string | null = null;

  if (supabaseConfigured) {
    try {
      const { error } = await getSupabaseAdmin().from("store_settings").select("id").limit(1);
      if (error) dbError = error.message;
      else dbReachable = true;
    } catch (err) {
      dbError = err instanceof Error ? err.message : "Database check failed";
    }
  } else {
    dbError = "NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is missing in environment variables.";
  }

  return NextResponse.json({
    ok: supabaseConfigured && dbReachable,
    database,
    supabaseConfigured,
    dbReachable,
    cloudinaryConfigured,
    hasSessionSecret,
    dbError,
  });
}
