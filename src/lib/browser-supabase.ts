export async function getSupabaseClient() {
  const module = await import("@/integrations/supabase/client");
  return module.supabase;
}