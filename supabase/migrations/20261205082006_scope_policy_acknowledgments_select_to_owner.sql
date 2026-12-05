/*
# Restrict policy acknowledgments to their owner

## Summary
Visitors could previously read every privacy policy acknowledgment row
(the old anon SELECT policy only checked that user_identifier was non-empty).
Now a visitor may only read acknowledgments that belong to them, proven by
the visitor ID sent in the `x-visitor-id` request header or by the signed-in
user's id. Admins keep full access through their existing policy.

## Modified tables
1. `user_policy_acknowledgments`
   - Removed policy "Anon can view own acknowledgments" (exposed all rows).
   - Added policy "Owner can view own policy acknowledgments" (SELECT, anon +
     authenticated, owner-only).
   - Added index on `user_identifier` for fast ownership lookups.

## Unchanged
1. "Admins view all acknowledgments" policy.
2. Both INSERT policies (visitors and signed-in users can still acknowledge).

## Notes
1. No data is deleted or altered.
2. Rows stored with the identifier 'anonymous' are no longer readable by
   visitors (admins can still read them).
3. Safe to re-run.
*/

DROP POLICY IF EXISTS "Anon can view own acknowledgments" ON public.user_policy_acknowledgments;
DROP POLICY IF EXISTS "Owner can view own policy acknowledgments" ON public.user_policy_acknowledgments;

CREATE POLICY "Owner can view own policy acknowledgments" ON public.user_policy_acknowledgments
  FOR SELECT TO anon, authenticated
  USING (user_identifier = public.request_visitor_id() OR user_identifier = (select auth.uid())::text);

CREATE INDEX IF NOT EXISTS user_policy_acknowledgments_user_identifier_idx
  ON public.user_policy_acknowledgments(user_identifier);
