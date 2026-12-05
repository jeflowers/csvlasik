import { createClient, SupabaseClient } from 'npm:@supabase/supabase-js@2.58.0';
import { SMTPClient } from 'npm:emailjs@4.0.3';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

interface EmailQueueItem {
  id: string;
  to_email: string;
  from_email: string | null;
  subject: string;
  html_body: string;
  text_body: string | null;
  reply_to: string | null;
  status: string;
  attempts: number;
  max_attempts: number;
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

// Allows the scheduler (service role key) or a signed-in admin.
async function authorize(req: Request, supabase: SupabaseClient, serviceKey: string): Promise<Response | null> {
  const token = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '');
  if (!token) return json({ success: false, error: 'Unauthorized' }, 401);
  if (token === serviceKey) return null;

  const { data: { user }, error } = await supabase.auth.getUser(token);
  if (error || !user) return json({ success: false, error: 'Unauthorized' }, 401);

  const { data: profile } = await supabase.from('users').select('role').eq('id', user.id).maybeSingle();
  if (!profile || !['admin', 'super_admin'].includes(profile.role)) {
    return json({ success: false, error: 'Forbidden' }, 403);
  }
  return null;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const denied = await authorize(req, supabase, supabaseKey);
    if (denied) return denied;

    const gmailUser = Deno.env.get('GMAIL_SMTP_USER');
    const gmailPassword = Deno.env.get('GMAIL_SMTP_PASSWORD');

    if (!gmailUser || !gmailPassword) {
      console.error('Email sending is not configured: SMTP credentials missing');
      return json({ success: false, error: 'Email service unavailable' }, 503);
    }

    const { data: fetched, error: fetchError } = await supabase
      .from('email_queue')
      .select('*')
      .eq('status', 'pending')
      .lte('scheduled_for', new Date().toISOString())
      .order('created_at', { ascending: true })
      .limit(25);

    if (fetchError) {
      console.error('Error fetching emails:', fetchError);
      return json({ success: false, error: 'Could not read email queue' }, 500);
    }

    const emails = ((fetched ?? []) as EmailQueueItem[])
      .filter((email) => email.attempts < email.max_attempts)
      .slice(0, 10);

    if (emails.length === 0) {
      return json({ success: true, message: 'No emails to process', processed: 0 });
    }

    const client = new SMTPClient({
      user: gmailUser,
      password: gmailPassword,
      host: 'smtp.gmail.com',
      port: 587,
      tls: true,
    });

    const results = [];

    for (const email of emails) {
      try {
        await supabase
          .from('email_queue')
          .update({ status: 'processing', attempts: email.attempts + 1 })
          .eq('id', email.id);

        await client.sendAsync({
          from: email.from_email || gmailUser,
          to: email.to_email,
          subject: email.subject,
          text: email.text_body || '',
          attachment: [
            { data: email.html_body, alternative: true },
          ],
          ...(email.reply_to && { 'reply-to': email.reply_to }),
        });

        await supabase
          .from('email_queue')
          .update({ status: 'sent', sent_at: new Date().toISOString() })
          .eq('id', email.id);

        results.push({ id: email.id, status: 'sent' });
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        console.error(`Failed to send email ${email.id}:`, errorMessage);

        const newAttempts = email.attempts + 1;
        const isFailed = newAttempts >= email.max_attempts;

        await supabase
          .from('email_queue')
          .update({
            status: isFailed ? 'failed' : 'pending',
            error_message: errorMessage,
            attempts: newAttempts,
          })
          .eq('id', email.id);

        results.push({ id: email.id, status: 'error', error: 'send_failed' });
      }
    }

    return json({ success: true, processed: results.length, results });
  } catch (error) {
    console.error('Error processing email queue:', error);
    return json({ success: false, error: 'Internal server error' }, 500);
  }
});
