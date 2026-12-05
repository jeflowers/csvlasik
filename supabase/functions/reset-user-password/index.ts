import { createClient } from 'jsr:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

function isStrongPassword(value: unknown): value is string {
  return typeof value === 'string' &&
    value.length >= 12 && value.length <= 128 &&
    /[a-z]/.test(value) && /[A-Z]/.test(value) &&
    /\d/.test(value) && /[^A-Za-z0-9]/.test(value);
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      { auth: { autoRefreshToken: false, persistSession: false } }
    );

    const token = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '');
    if (!token) return json({ error: 'Unauthorized' }, 401);

    const { data: { user: requestingUser }, error: authError } = await supabaseClient.auth.getUser(token);
    if (authError || !requestingUser) return json({ error: 'Unauthorized' }, 401);

    const { data: adminCheck } = await supabaseClient
      .from('users')
      .select('role')
      .eq('id', requestingUser.id)
      .maybeSingle();

    if (!adminCheck || !['admin', 'super_admin'].includes(adminCheck.role)) {
      return json({ error: 'Forbidden' }, 403);
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return json({ error: 'Invalid request' }, 400);
    }

    const { id, newPassword } = (body ?? {}) as { id?: unknown; newPassword?: unknown };
    if (typeof id !== 'string' || !UUID_RE.test(id)) {
      return json({ error: 'Invalid request' }, 400);
    }
    if (!isStrongPassword(newPassword)) {
      return json({
        error: 'Password must be 12-128 characters and include upper and lower case letters, a number, and a symbol',
      }, 400);
    }

    const { data: target } = await supabaseClient
      .from('users')
      .select('role')
      .eq('id', id)
      .maybeSingle();
    if (!target) return json({ error: 'User not found' }, 404);
    if (target.role === 'super_admin' && adminCheck.role !== 'super_admin') {
      return json({ error: 'Forbidden' }, 403);
    }

    const { error: resetError } = await supabaseClient.auth.admin.updateUserById(id, {
      password: newPassword,
    });

    if (resetError) {
      console.error('Password reset failed:', resetError);
      return json({ error: 'Could not reset password' }, 500);
    }

    return json({ success: true });
  } catch (error) {
    console.error('Unexpected error in reset-user-password:', error);
    return json({ error: 'Internal server error' }, 500);
  }
});
