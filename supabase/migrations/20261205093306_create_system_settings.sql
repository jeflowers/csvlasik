/*
# Create system settings (single row)

1. New Tables
- `system_settings`: exactly one row (id is always true) holding the admin settings page values.
  - site_name, site_description, admin_email (text)
  - maintenance_mode, registration_enabled, email_notifications, security_alerts (boolean)
  - max_upload_size (MB, 1-100), session_timeout (hours, 1-168)
  - backup_frequency (hourly/daily/weekly/monthly)
  - updated_at, updated_by (set automatically on every change)
2. Security
- RLS enabled. Only admins / super admins (internal.is_current_user_admin()) can read or update.
- No insert or delete for anyone: the single row is seeded here.
- GRANT SELECT, UPDATE to authenticated only; nothing for anon.
3. Notes
1. A trigger stamps updated_at and updated_by on every update.
*/

CREATE TABLE IF NOT EXISTS public.system_settings (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  site_name text NOT NULL DEFAULT 'Atelier CMS' CHECK (length(btrim(site_name)) BETWEEN 1 AND 120),
  site_description text NOT NULL DEFAULT 'Revolutionary Vision Care Content Management' CHECK (length(site_description) <= 500),
  admin_email text NOT NULL DEFAULT 'admin@atelierlasik.com' CHECK (admin_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  maintenance_mode boolean NOT NULL DEFAULT false,
  registration_enabled boolean NOT NULL DEFAULT false,
  max_upload_size integer NOT NULL DEFAULT 50 CHECK (max_upload_size BETWEEN 1 AND 100),
  session_timeout integer NOT NULL DEFAULT 24 CHECK (session_timeout BETWEEN 1 AND 168),
  backup_frequency text NOT NULL DEFAULT 'daily' CHECK (backup_frequency IN ('hourly','daily','weekly','monthly')),
  email_notifications boolean NOT NULL DEFAULT true,
  security_alerts boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid
);

INSERT INTO public.system_settings (id) VALUES (true) ON CONFLICT (id) DO NOTHING;

CREATE OR REPLACE FUNCTION internal.stamp_system_settings()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  NEW.id := true;
  NEW.updated_at := now();
  NEW.updated_by := auth.uid();
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION internal.stamp_system_settings() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS stamp_system_settings ON public.system_settings;
CREATE TRIGGER stamp_system_settings
BEFORE UPDATE ON public.system_settings
FOR EACH ROW EXECUTE FUNCTION internal.stamp_system_settings();

ALTER TABLE public.system_settings ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.system_settings FROM anon, authenticated;
GRANT SELECT ON public.system_settings TO authenticated;
GRANT UPDATE (site_name, site_description, admin_email, maintenance_mode, registration_enabled,
  max_upload_size, session_timeout, backup_frequency, email_notifications, security_alerts)
  ON public.system_settings TO authenticated;

DROP POLICY IF EXISTS "Admins can read system settings" ON public.system_settings;
CREATE POLICY "Admins can read system settings"
ON public.system_settings FOR SELECT
TO authenticated
USING (internal.is_current_user_admin());

DROP POLICY IF EXISTS "Admins can update system settings" ON public.system_settings;
CREATE POLICY "Admins can update system settings"
ON public.system_settings FOR UPDATE
TO authenticated
USING (internal.is_current_user_admin())
WITH CHECK (internal.is_current_user_admin());
