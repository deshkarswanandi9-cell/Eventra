import { supabase, isSupabaseConfigured } from '../lib/supabase';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Strips private/internal fields so the public registration page only receives
 * information intended for prospective student attendees.
 */
export function sanitizePublicEvent(evt) {
  if (!evt) return null;
  return {
    id: evt.id,
    dbId: evt.dbId || null,
    title: evt.title,
    category: evt.category,
    date: evt.date,
    endDate: evt.endDate || null,
    startTime: evt.startTime || '10:00 AM',
    duration: evt.duration || '2 Hours',
    venue: evt.venue,
    mode: evt.mode || 'Offline',
    organizingBody: evt.organizingBody || 'Department of Computer Engineering',
    academicYear: evt.academicYear || '',
    semester: evt.semester || '',
    speaker: {
      name: evt.speaker?.name || '',
      designation: evt.speaker?.designation || '',
      organization: evt.speaker?.organization || ''
    },
    participants: {
      targetYears: Array.isArray(evt.participants?.targetYears) ? evt.participants.targetYears : ['SE', 'TE', 'BE'],
      divisions: Array.isArray(evt.participants?.divisions) ? evt.participants.divisions : ['Div A', 'Div B']
    },
    objectives: Array.isArray(evt.objectives) ? evt.objectives : []
  };
}

export const registrationService = {
  async getPublicEventById(eventIdentifier) {
    const cleanId = decodeURIComponent(String(eventIdentifier || '')).trim();
    if (!cleanId) return null;

    if (!isSupabaseConfigured || !supabase) {
      throw new Error('Registration service is currently unavailable.');
    }

    const { data, error } = await supabase.rpc('get_public_event_details', {
      p_event_identifier: cleanId
    });
    if (error) {
      throw new Error('Unable to load activity details right now. Please try again later.');
    }

    return data ? sanitizePublicEvent(data) : null;
  },

  async registerForEvent(eventIdentifier, formData) {
    const cleanId = decodeURIComponent(String(eventIdentifier || '')).trim();
    const studentName = (formData.studentName || '').trim().slice(0, 120);
    const rollNumber = (formData.rollNumber || '').trim().toUpperCase().slice(0, 40);
    const email = (formData.email || '').trim().toLowerCase().slice(0, 150);
    const classYear = (formData.classYear || 'TE').trim();
    const division = (formData.division || 'Div A').trim();
    const phone = (formData.phone || '').trim().slice(0, 20);

    if (!studentName || !rollNumber || !email) {
      throw new Error('Please enter your name, roll number, and college email.');
    }
    if (!EMAIL_REGEX.test(email)) {
      throw new Error('Please enter a valid college email address.');
    }

    if (!isSupabaseConfigured || !supabase) {
      throw new Error('Registration service is currently unavailable. Please try again later.');
    }

    const { data, error } = await supabase.rpc('register_for_event', {
      p_event_identifier: cleanId,
      p_student_name: studentName,
      p_roll_number: rollNumber,
      p_email: email,
      p_class_year: classYear,
      p_division: division,
      p_phone: phone || null
    });

    if (error) {
      const msg = error.message || '';
      if (msg.toLowerCase().includes('already registered')) {
        throw new Error('You are already registered for this event.');
      }
      throw new Error('Could not save your registration. Please try again.');
    }

    return {
      id: data?.registrationId || `reg_${Date.now()}`,
      eventId: data?.eventId || cleanId,
      studentName,
      rollNumber,
      email,
      classYear,
      division,
      registeredAt: data?.registeredAt || new Date().toISOString()
    };
  },

  async getRegistrationsForEvent(event) {
    if (!isSupabaseConfigured || !supabase || !event?.dbId) {
      return [];
    }

    const { data, error } = await supabase
      .from('event_registrations')
      .select('id, student_name, student_roll_number, student_email, class_year, division, registered_at')
      .eq('event_id', event.dbId)
      .order('registered_at', { ascending: false });

    if (error) throw error;
    return data || [];
  }
};
