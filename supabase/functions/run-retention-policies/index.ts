import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient, SupabaseClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface RetentionResult {
  policy_id: string;
  execution_id: string;
  status: string;
  records_deleted: number;
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

// Allows the scheduler (service role key) or a signed-in admin.
async function authorize(req: Request, supabase: SupabaseClient, serviceKey: string): Promise<Response | null> {
  const token = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return json({ success: false, error: "Unauthorized" }, 401);
  if (token === serviceKey) return null;

  const { data: { user }, error } = await supabase.auth.getUser(token);
  if (error || !user) return json({ success: false, error: "Unauthorized" }, 401);

  const { data: profile } = await supabase.from("users").select("role").eq("id", user.id).maybeSingle();
  if (!profile || !["admin", "super_admin"].includes(profile.role)) {
    return json({ success: false, error: "Forbidden" }, 403);
  }
  return null;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const denied = await authorize(req, supabase, supabaseServiceKey);
    if (denied) return denied;

    const { data: results, error } = await supabase.rpc("run_scheduled_retention_policies");

    if (error) {
      console.error("Error running retention policies:", error);
      return json({ success: false, error: "Retention run failed" }, 500);
    }

    const typedResults = (results ?? []) as RetentionResult[];

    const summary = {
      success: true,
      policies_executed: typedResults.length,
      total_records_deleted: typedResults.reduce(
        (sum: number, r: RetentionResult) => sum + (r.records_deleted || 0),
        0
      ),
      executions: typedResults,
      timestamp: new Date().toISOString(),
    };

    console.log("Retention policies executed:", summary);
    return json(summary);
  } catch (error) {
    console.error("Unexpected error:", error);
    return json({ success: false, error: "Internal server error" }, 500);
  }
});
