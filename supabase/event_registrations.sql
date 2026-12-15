-- ====================================================================
-- EVENTRA: Public Event Registration Schema & Secure RPC Functions
-- Run in Supabase SQL Editor after schema.sql
-- ====================================================================

CREATE TABLE IF NOT EXISTS public.event_registrations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    student_name TEXT NOT NULL,
    student_roll_number TEXT NOT NULL,
    student_email TEXT NOT NULL,
    class_year TEXT NOT NULL,
    division TEXT NOT NULL,
    phone TEXT,
    registered_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW()),
    CONSTRAINT unique_event_registration_roll UNIQUE (event_id, student_roll_number),
    CONSTRAINT unique_event_registration_email UNIQUE (event_id, student_email)
);

CREATE INDEX IF NOT EXISTS idx_event_registrations_event_id
    ON public.event_registrations(event_id);

ALTER TABLE public.event_registrations ENABLE ROW LEVEL SECURITY;

-- Only authenticated coordinators and admins can view student registration records
DROP POLICY IF EXISTS "Authenticated coordinators can view event registrations" ON public.event_registrations;
CREATE POLICY "Authenticated coordinators can view event registrations"
ON public.event_registrations FOR SELECT
TO authenticated
USING (
    public.get_current_user_role() IN ('admin', 'activity_coordinator') OR
    EXISTS (
        SELECT 1 FROM public.events e
        WHERE e.id = event_id AND e.faculty_coordinator_id = auth.uid()
    )
);

-- Public lookup returning ONLY non-confidential event details for QR registration pages
CREATE OR REPLACE FUNCTION public.get_public_event_details(p_event_identifier TEXT)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_event public.events%ROWTYPE;
BEGIN
    SELECT *
    INTO v_event
    FROM public.events
    WHERE id::text = p_event_identifier
       OR event_code = p_event_identifier
    LIMIT 1;

    IF NOT FOUND THEN
        RETURN NULL;
    END IF;

    RETURN jsonb_build_object(
        'dbId', v_event.id,
        'id', COALESCE(v_event.event_code, v_event.id::text),
        'title', v_event.title,
        'category', v_event.category,
        'date', v_event.event_date,
        'endDate', v_event.end_date,
        'startTime', COALESCE(v_event.start_time, '10:00 AM'),
        'duration', COALESCE(v_event.duration, '2 Hours'),
        'venue', v_event.venue,
        'mode', v_event.mode,
        'organizingBody', v_event.organizing_body,
        'academicYear', v_event.academic_year,
        'semester', v_event.semester,
        'speaker', jsonb_build_object(
            'name', v_event.speaker_name,
            'designation', v_event.speaker_designation,
            'organization', v_event.speaker_organization
        ),
        'participants', jsonb_build_object(
            'targetYears', COALESCE(v_event.participant_years, '["TE","BE"]'::jsonb),
            'divisions', COALESCE(v_event.participant_divisions, '["Div A","Div B"]'::jsonb)
        ),
        'objectives', COALESCE(v_event.objectives, '[]'::jsonb)
    );
END;
$$;

REVOKE ALL ON FUNCTION public.get_public_event_details(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_event_details(TEXT) TO anon, authenticated;

-- Public registration RPC with duplicate protection and no direct table read exposure
CREATE OR REPLACE FUNCTION public.register_for_event(
    p_event_identifier TEXT,
    p_student_name TEXT,
    p_roll_number TEXT,
    p_email TEXT,
    p_class_year TEXT,
    p_division TEXT,
    p_phone TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_event_id UUID;
    v_reg_id UUID;
    v_clean_roll TEXT := UPPER(TRIM(COALESCE(p_roll_number, '')));
    v_clean_email TEXT := LOWER(TRIM(COALESCE(p_email, '')));
    v_clean_name TEXT := TRIM(COALESCE(p_student_name, ''));
BEGIN
    IF v_clean_name = '' OR v_clean_roll = '' OR v_clean_email = '' THEN
        RAISE EXCEPTION 'Name, roll number, and email are required.';
    END IF;

    SELECT id INTO v_event_id
    FROM public.events
    WHERE id::text = p_event_identifier
       OR event_code = p_event_identifier
    LIMIT 1;

    IF v_event_id IS NULL THEN
        RAISE EXCEPTION 'Event not found.';
    END IF;

    IF EXISTS (
        SELECT 1 FROM public.event_registrations
        WHERE event_id = v_event_id
          AND (student_roll_number = v_clean_roll OR student_email = v_clean_email)
    ) THEN
        RAISE EXCEPTION 'You are already registered for this event.';
    END IF;

    INSERT INTO public.event_registrations (
        event_id,
        student_name,
        student_roll_number,
        student_email,
        class_year,
        division,
        phone
    )
    VALUES (
        v_event_id,
        v_clean_name,
        v_clean_roll,
        v_clean_email,
        TRIM(COALESCE(p_class_year, 'TE')),
        TRIM(COALESCE(p_division, 'Div A')),
        NULLIF(TRIM(COALESCE(p_phone, '')), '')
    )
    RETURNING id INTO v_reg_id;

    RETURN jsonb_build_object(
        'registrationId', v_reg_id,
        'eventId', v_event_id,
        'registeredAt', TIMEZONE('utc'::text, NOW())
    );
END;
$$;

REVOKE ALL ON FUNCTION public.register_for_event(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.register_for_event(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT) TO anon, authenticated;
