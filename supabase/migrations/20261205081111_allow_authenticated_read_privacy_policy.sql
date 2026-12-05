/*
# Let signed-in patients read the privacy policy and acknowledge it

Visitors who are not signed in could already read the privacy policy (versions,
content, sections) and record an acknowledgment. Signed-in patients had no rule
allowing either, so the version history appeared empty and the Acknowledge button
failed for them. This migration gives signed-in patients the same read access and
lets them record an acknowledgment under their own account only.

1. Modified Tables
- `privacy_policy_versions`: new SELECT policy for authenticated users.
- `privacy_policy_content`: new SELECT policy for authenticated users.
- `privacy_policy_sections`: new SELECT policy for authenticated users.
- `user_policy_acknowledgments`: new INSERT policy for authenticated users.

2. Security
- The three policy tables are intentionally public (anon can already read them),
  so the new SELECT policies use USING (true).
- The acknowledgment INSERT policy requires user_identifier = auth.uid()::text,
  so a signed-in user can only record an acknowledgment for themselves.
- No anon policies and no admin policies are changed.

3. Notes
1. Existing table grants already cover these operations; no grant changes needed.
2. Signed-in users still cannot read acknowledgments (the page never reads them).
*/

DROP POLICY IF EXISTS "Authenticated can view privacy policy versions" ON privacy_policy_versions;
CREATE POLICY "Authenticated can view privacy policy versions"
ON privacy_policy_versions FOR SELECT
TO authenticated
USING (true);

DROP POLICY IF EXISTS "Authenticated can view privacy policy content" ON privacy_policy_content;
CREATE POLICY "Authenticated can view privacy policy content"
ON privacy_policy_content FOR SELECT
TO authenticated
USING (true);

DROP POLICY IF EXISTS "Authenticated can view policy sections" ON privacy_policy_sections;
CREATE POLICY "Authenticated can view policy sections"
ON privacy_policy_sections FOR SELECT
TO authenticated
USING (true);

DROP POLICY IF EXISTS "Users can create own policy acknowledgments" ON user_policy_acknowledgments;
CREATE POLICY "Users can create own policy acknowledgments"
ON user_policy_acknowledgments FOR INSERT
TO authenticated
WITH CHECK (user_identifier = auth.uid()::text AND version_id IS NOT NULL);