-- ====================================================================
-- EVENTRA: Additive Security & RLS Hardening Script (Coordinate with DBA)
-- Purpose: Address role-escalation, audit/notification spoofing, and
--          overly permissive storage/document policies identified in audit.
-- Note: Does NOT drop existing tables or delete any existing data.
-- ====================================================================

-- 1. CRITICAL: Prevent self-signup role escalation in handle_new_user()
-- Previously read raw_user_meta_data->>'role' directly from client signUp().
-- All self-registered users are now strictly initialized as 'faculty_coordinator'.
-- Elevated roles ('admin', 'activity_coordinator') must be assigned in Supabase by an Admin.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (
        id,
        full_name,
        email,
        role,
        department,
        designation,
        avatar_url
    )
    VALUES (
        NEW.id,
        COALESCE(NULLIF(TRIM(NEW.raw_user_meta_data->>'full_name'), ''), split_part(NEW.email, '@', 1)),
        NEW.email,
        'faculty_coordinator',
        COALESCE(NULLIF(TRIM(NEW.raw_user_meta_data->>'department'), ''), 'Computer Engineering'),
        COALESCE(NULLIF(TRIM(NEW.raw_user_meta_data->>'designation'), ''), 'Assistant Professor'),
        NEW.raw_user_meta_data->>'avatar_url'
    )
    ON CONFLICT (id) DO UPDATE SET
        email = EXCLUDED.email;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 2. HIGH: Scope document INSERT permissions to event owner / Admin / Activity Coordinator
DROP POLICY IF EXISTS "Manage documents" ON public.documents;
CREATE POLICY "Manage documents"
ON public.documents FOR INSERT
TO authenticated
WITH CHECK (
    public.get_current_user_role() IN ('admin', 'activity_coordinator') OR
    EXISTS (
        SELECT 1 FROM public.events e
        WHERE e.id = event_id AND e.faculty_coordinator_id = auth.uid()
    )
);

-- 3. HIGH: Prevent audit log impersonation (enforce caller auth.uid() match)
DROP POLICY IF EXISTS "Users can insert audit logs" ON public.audit_logs;
CREATE POLICY "Users can insert audit logs"
ON public.audit_logs FOR INSERT
TO authenticated
WITH CHECK (user_id = auth.uid());

-- 4. HIGH: Scope notification creation to Admin / Activity Coordinator or event owner
DROP POLICY IF EXISTS "Create notifications" ON public.notifications;
CREATE POLICY "Create notifications"
ON public.notifications FOR INSERT
TO authenticated
WITH CHECK (
    public.get_current_user_role() IN ('admin', 'activity_coordinator') OR
    (
        target_role = 'activity_coordinator' AND
        EXISTS (
            SELECT 1 FROM public.events e
            WHERE e.id = event_id AND e.faculty_coordinator_id = auth.uid()
        )
    )
);

-- 5. HIGH: Restrict Storage object modifications to authorized coordinator/admin roles
DROP POLICY IF EXISTS "Authenticated users can upload event assets" ON storage.objects;
CREATE POLICY "Authenticated users can upload event assets"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
    bucket_id IN ('event-flyers', 'event-documents', 'event-photos') AND
    public.get_current_user_role() IN ('admin', 'activity_coordinator', 'faculty_coordinator')
);

DROP POLICY IF EXISTS "Coordinators and Admins can update/delete event assets" ON storage.objects;
CREATE POLICY "Coordinators and Admins can update/delete event assets"
ON storage.objects FOR UPDATE
TO authenticated
USING (
    bucket_id IN ('event-flyers', 'event-documents', 'event-photos') AND
    public.get_current_user_role() IN ('admin', 'activity_coordinator', 'faculty_coordinator')
);
