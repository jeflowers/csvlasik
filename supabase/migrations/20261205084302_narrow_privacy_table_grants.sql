/*
# Narrow access on the four privacy tables to exactly what the app uses

## Plain-English summary
Visitors and signed-in users previously held add/edit/delete rights on every
privacy table at the access level, relying only on row rules to stop misuse.
This migration removes every right the app does not actually use.

## What the app uses (audited in the frontend; no edge functions touch these)
1. `privacy_policy_versions`  - read only (version list, current version)
2. `privacy_policy_content`   - read only
3. `privacy_policy_sections`  - read only
4. `user_policy_acknowledgments` - add a new acknowledgment; read own records

## Modified tables
- All four: REVOKE ALL from `anon`, `authenticated`; then:
  - three policy tables: GRANT SELECT to `anon`, `authenticated`
  - `user_policy_acknowledgments`: GRANT SELECT, INSERT to `anon`, `authenticated`
- `service_role` is untouched.

## Policy changes
1. Removed the catch-all (FOR ALL) admin policies on the three policy tables.
   Everyone can already read published policy text; writes are no longer granted.
2. Replaced the catch-all admin policy on `user_policy_acknowledgments` with a
   SELECT-only admin policy, so admins can still review acknowledgments but
   nobody can edit or delete them through the app's connection.

## Important notes
1. Editing policy text or acknowledgments through the app connection is now
   impossible for any role. The app has no such feature; changes must be made
   by the database owner.
2. Safe to re-run; no data is changed.
*/

REVOKE ALL ON public.privacy_policy_versions FROM anon, authenticated;
REVOKE ALL ON public.privacy_policy_content FROM anon, authenticated;
REVOKE ALL ON public.privacy_policy_sections FROM anon, authenticated;
REVOKE ALL ON public.user_policy_acknowledgments FROM anon, authenticated;

GRANT SELECT ON public.privacy_policy_versions TO anon, authenticated;
GRANT SELECT ON public.privacy_policy_content TO anon, authenticated;
GRANT SELECT ON public.privacy_policy_sections TO anon, authenticated;
GRANT SELECT, INSERT ON public.user_policy_acknowledgments TO anon, authenticated;

DROP POLICY IF EXISTS "Admins manage privacy policy versions" ON public.privacy_policy_versions;
DROP POLICY IF EXISTS "Admins manage privacy policy content" ON public.privacy_policy_content;
DROP POLICY IF EXISTS "Admins manage policy sections" ON public.privacy_policy_sections;

DROP POLICY IF EXISTS "Admins view all acknowledgments" ON public.user_policy_acknowledgments;
CREATE POLICY "Admins view all acknowledgments"
ON public.user_policy_acknowledgments FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.users
    WHERE users.id = (select auth.uid())
      AND users.role = ANY (ARRAY['admin'::text, 'super_admin'::text])
  )
);