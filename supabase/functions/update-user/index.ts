import { createClient } from 'jsr:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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
    const isSuperAdmin = adminCheck.role === 'super_admin';

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return json({ error: 'Invalid request' }, 400);
    }

    const { id, updates } = (body ?? {}) as { id?: unknown; updates?: Record<string, unknown> };
    if (typeof id !== 'string' || !UUID_RE.test(id) || !updates || typeof updates !== 'object') {
      return json({ error: 'Invalid request' }, 400);
    }

    const allowed: Record<string, unknown> = {};

    if (updates.name !== undefined) {
      if (typeof updates.name !== 'string' || !updates.name.trim() || updates.name.length > 200) {
        return json({ error: 'Invalid name' }, 400);
      }
      allowed.name = updates.name.trim();
    }
    if (updates.email !== undefined) {
      if (typeof updates.email !== 'string' || updates.email.length > 254 || !EMAIL_RE.test(updates.email)) {
        return json({ error: 'Invalid email' }, 400);
      }
      allowed.email = updates.email.trim().toLowerCase();
    }
    if (updates.is_active !== undefined) {
      if (typeof updates.is_active !== 'boolean') return json({ error: 'Invalid status' }, 400);
      allowed.is_active = updates.is_active;
    }
    if (updates.password !== undefined && !isStrongPassword(updates.password)) {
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
    if (target.role === 'super_admin' && !isSuperAdmin) return json({ error: 'Forbidden' }, 403);

    let roleId: string | null = null;
    if (updates.role !== undefined) {
      if (typeof updates.role !== 'string') return json({ error: 'Invalid role' }, 400);
      if (updates.role === 'super_admin' && !isSuperAdmin) return json({ error: 'Forbidden' }, 403);

      const { data: roleData } = await supabaseClient
        .from('roles')
        .select('id')
        .eq('name', updates.role)
        .maybeSingle();
      if (!roleData) return json({ error: 'Invalid role' }, 400);

      roleId = roleData.id;
      allowed.role = updates.role;
    }

    if (typeof updates.password === 'string') {
      const { error: passwordError } = await supabaseClient.auth.admin.updateUserById(id, {
        password: updates.password,
      });
      if (passwordError) {
        console.error('Password update failed:', passwordError);
        return json({ error: 'Could not update user' }, 500);
      }
    }

    if (roleId) {
      await supabaseClient.from('user_roles').delete().eq('user_id', id);
      const { error: roleError } = await supabaseClient
        .from('user_roles')
        .insert({ user_id: id, role_id: roleId });
      if (roleError) {
        console.error('Role assignment failed:', roleError);
        return json({ error: 'Could not update user' }, 500);
      }
    }

    let query = supabaseClient.from('users').select().eq('id', id);
    if (Object.keys(allowed).length > 0) {
      query = supabaseClient.from('users').update(allowed).eq('id', id).select();
    }
    const { data: userData, error: updateError } = await query.single();

    if (updateError) {
      console.error('User update failed:', updateError);
      return json({ error: 'Could not update user' }, 500);
    }

    return json(userData);
  } catch (error) {
    console.error('Unexpected error in update-user:', error);
    return json({ error: 'Internal server error' }, 500);
  }
});
