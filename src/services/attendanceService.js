import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { resolveSupabaseEventId } from './eventsService';

export const attendanceService = {
  isConfigured: isSupabaseConfigured,

  async fetchAttendanceForEvent(eventId) {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error('Attendance service is unavailable. Please verify backend configuration.');
    }

    const dbEventId = await resolveSupabaseEventId(eventId);
    if (!dbEventId) return [];

    const { data, error } = await supabase
      .from('attendance')
      .select('*')
      .eq('event_id', dbEventId)
      .order('student_roll_number', { ascending: true });

    if (error) throw error;
    return data || [];
  },

  async saveAttendance(eventId, records) {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error('Attendance service is unavailable. Please verify backend configuration.');
    }

    const dbEventId = await resolveSupabaseEventId(eventId);
    if (!dbEventId) {
      throw new Error('Could not find the activity in the database.');
    }

    const rows = records.map((r) => ({
      event_id: dbEventId,
      student_roll_number: String(r.rollNo || '').trim().toUpperCase(),
      student_name: String(r.name || '').trim(),
      class_year: String(r.year || 'TE').trim(),
      division: String(r.division || 'Div A').trim(),
      attendance_status: Boolean(r.status)
    }));

    if (rows.length === 0) {
      throw new Error('Add at least one student before saving attendance.');
    }

    const { error } = await supabase
      .from('attendance')
      .upsert(rows, { onConflict: 'event_id,student_roll_number' });

    if (error) throw error;

    const presentCount = rows.filter((r) => r.attendance_status).length;
    const { error: countErr } = await supabase
      .from('events')
      .update({ actual_participants: presentCount })
      .eq('id', dbEventId);

    if (countErr) throw countErr;

    return true;
  }
};
