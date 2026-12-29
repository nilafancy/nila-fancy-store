import { isSupabaseConfigured } from "../supabase/server";
import { localDb } from "./local-engine";
import { supabaseDb } from "./supabase-engine";

export function getDatabaseEngineName(): "supabase" | "local" {
  return isSupabaseConfigured() ? "supabase" : "local";
}

export const db = isSupabaseConfigured() ? supabaseDb : localDb;
