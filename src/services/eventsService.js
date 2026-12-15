import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { getEventRegistrationUrl } from '../utils/qrHelper';

// Map database document types to UI document keys
export const DOC_TYPE_TO_KEY = {
  flyer: 'flyer',
  invitation_letter: 'invitationLetter',
  attendance_sheet: 'attendanceSheet',
  activity_report: 'activityReport',
  thank_you_letter: 'thankYouLetter'
};

export const DOC_KEY_TO_TYPE = {
  flyer: 'flyer',
  invitationLetter: 'invitation_letter',
  attendanceSheet: 'attendance_sheet',
  activityReport: 'activity_report',
  thankYouLetter: 'thank_you_letter'
};

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function assertSupabaseReady() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Database service is unavailable. Please verify backend configuration.');
  }
}

const mapDbEventToUI = (dbEvent, dbDocs = []) => {
  const documents = {
    flyer: { generated: false, status: 'Draft Ready', generatedAt: null },
    invitationLetter: { generated: false, status: 'Draft Ready', generatedAt: null, refNo: null },
    attendanceSheet: { generated: false, status: 'Ready (Empty)', generatedAt: null, totalPresent: 0 },
    activityReport: { generated: false, status: 'Draft', generatedAt: null },
    thankYouLetter: { generated: false, status: 'Draft', generatedAt: null, refNo: null }
  };

  dbDocs.forEach((d) => {
    const key = DOC_TYPE_TO_KEY[d.document_type];
    if (key) {
      let uiStatus = 'Draft';
      const s = (d.status || '').toLowerCase();
      if (s === 'approved') uiStatus = 'Approved';
      else if (s === 'pending_review' || s === 'in_review') uiStatus = 'Pending Review';
      else if (s === 'needs_revision') uiStatus = 'Revision Requested';
      else if (s === 'rejected') uiStatus = 'Rejected';
      else if (s === 'submitted') uiStatus = 'Submitted';
      else if (s === 'draft_ready') uiStatus = 'Draft Ready';
      else uiStatus = d.status || 'Draft';

      documents[key] = {
        id: d.id,
        generated: true,
        status: uiStatus,
        generatedAt: d.created_at ? d.created_at.split('T')[0] : null,
        refNo: d.ref_no,
        storagePath: d.storage_path,
        fileName: d.file_name,
        reviewComments: d.review_comments,
        totalPresent: d.metadata?.totalPresent || 0
      };
    }
  });

  let uiEventStatus = 'Scheduled';
  const st = (dbEvent.status || '').toLowerCase();
  if (st === 'completed') uiEventStatus = 'Completed';
  else if (st === 'in_review') uiEventStatus = 'In Review';
  else if (st === 'documents_overdue') uiEventStatus = 'Documents Overdue';
  else if (st === 'scheduled' || st === 'upcoming') uiEventStatus = 'Scheduled';
  else uiEventStatus = dbEvent.status || 'Scheduled';

  const uiId = dbEvent.event_code || dbEvent.id;
  const flyerMetaRegUrl = dbDocs.find((d) => d.document_type === 'flyer')?.metadata?.registration_url;
  const registrationUrl = flyerMetaRegUrl || getEventRegistrationUrl({ dbId: dbEvent.id, id: uiId });

  return {
    id: uiId,
    dbId: dbEvent.id,
    registrationUrl,
    title: dbEvent.title,
    category: dbEvent.category,
    academicYear: dbEvent.academic_year,
    semester: dbEvent.semester,
    date: dbEvent.event_date,
    endDate: dbEvent.end_date,
    startTime: dbEvent.start_time || '10:00 AM',
    duration: dbEvent.duration || '2 Hours',
    venue: dbEvent.venue,
    mode: dbEvent.mode ? dbEvent.mode.charAt(0).toUpperCase() + dbEvent.mode.slice(1) : 'Offline',
    status: uiEventStatus,
    organizingBody: dbEvent.organizing_body || 'Department of Computer Engineering',
    facultyCoordinator: dbEvent.faculty_coordinator_name || 'Faculty Coordinator',
    facultyCoordinatorId: dbEvent.faculty_coordinator_id,
    activityCoordinator: dbEvent.activity_coordinator_name || 'Activity Coordinator',
    adminSupervisor: 'Head of Department',
    speaker: {
      name: dbEvent.speaker_name || '',
      designation: dbEvent.speaker_designation || '',
      organization: dbEvent.speaker_organization || '',
      email: dbEvent.speaker_email || '',
      phone: dbEvent.speaker_phone || '',
      profile: dbEvent.speaker_bio || '',
      photo: dbEvent.speaker_photo || ''
    },
    participants: {
      targetYears: Array.isArray(dbEvent.participant_years) ? dbEvent.participant_years : [],
      divisions: Array.isArray(dbEvent.participant_divisions) ? dbEvent.participant_divisions : [],
      expectedCount: dbEvent.expected_participants || 0,
      actualAttended: dbEvent.actual_participants || 0
    },
    description: dbEvent.description || '',
    objectives: Array.isArray(dbEvent.objectives) ? dbEvent.objectives : [],
    outcomes: Array.isArray(dbEvent.outcomes) ? dbEvent.outcomes : [],
    mappedPos: Array.isArray(dbEvent.mapped_pos) ? dbEvent.mapped_pos : [],
    documents,
    feedbackRating: dbEvent.feedback_rating ? Number(dbEvent.feedback_rating) : null,
    eventPhotos: Array.isArray(dbEvent.event_photos) ? dbEvent.event_photos : []
  };
};

export async function resolveSupabaseEventId(eventIdentifier) {
  assertSupabaseReady();
  if (!eventIdentifier) return null;
  const clean = String(eventIdentifier).trim();
  const column = UUID_REGEX.test(clean) ? 'id' : 'event_code';
  const { data, error } = await supabase
    .from('events')
    .select('id')
    .eq(column, clean)
    .maybeSingle();
  if (error) throw error;
  return data?.id || null;
}

export const eventsService = {
  isConfigured: isSupabaseConfigured,

  async fetchEvents() {
    assertSupabaseReady();

    const { data: eventsData, error: eventsError } = await supabase
      .from('events')
      .select('*')
      .order('event_date', { ascending: false });

    if (eventsError) throw eventsError;
    if (!eventsData || eventsData.length === 0) {
      return [];
    }

    const eventIds = eventsData.map((e) => e.id);
    const { data: docsData, error: docsError } = await supabase
      .from('documents')
      .select('*')
      .in('event_id', eventIds);

    if (docsError) throw docsError;

    const docsByEvent = {};
    (docsData || []).forEach((doc) => {
      if (!docsByEvent[doc.event_id]) docsByEvent[doc.event_id] = [];
      docsByEvent[doc.event_id].push(doc);
    });

    return eventsData.map((e) => mapDbEventToUI(e, docsByEvent[e.id] || []));
  },

  async createEvent(eventData, currentUser) {
    assertSupabaseReady();

    const validUserUuid = currentUser?.id && UUID_REGEX.test(currentUser.id) ? currentUser.id : null;
    const modeNormalized = (eventData.mode || 'offline').toLowerCase();
    const eventRow = {
      event_code: eventData.id,
      title: eventData.title,
      category: eventData.category,
      academic_year: eventData.academicYear,
      semester: eventData.semester,
      event_date: eventData.date,
      end_date: eventData.endDate || null,
      start_time: eventData.startTime,
      duration: eventData.duration,
      venue: eventData.venue,
      mode: ['offline', 'online', 'hybrid'].includes(modeNormalized) ? modeNormalized : 'offline',
      status: 'scheduled',
      organizing_body: eventData.organizingBody,
      faculty_coordinator_name: eventData.facultyCoordinator,
      faculty_coordinator_id: validUserUuid,
      activity_coordinator_name: eventData.activityCoordinator || 'Activity Coordinator',
      created_by: validUserUuid,
      speaker_name: eventData.speaker?.name,
      speaker_designation: eventData.speaker?.designation || null,
      speaker_organization: eventData.speaker?.organization || null,
      speaker_email: eventData.speaker?.email || null,
      speaker_phone: eventData.speaker?.phone || null,
      speaker_bio: eventData.speaker?.profile || null,
      speaker_photo: eventData.speaker?.photo || null,
      participant_years: eventData.participants?.targetYears || ['TE', 'BE'],
      participant_divisions: eventData.participants?.divisions || ['Div A', 'Div B'],
      expected_participants: eventData.participants?.expectedCount || 60,
      actual_participants: 0,
      description: eventData.description || '',
      objectives: eventData.objectives || [],
      outcomes: eventData.outcomes || [],
      mapped_pos: eventData.mappedPos || []
    };

    const { data: insertedEvent, error: insertError } = await supabase
      .from('events')
      .insert(eventRow)
      .select()
      .single();

    if (insertError) throw insertError;

    const registrationUrl = getEventRegistrationUrl({
      dbId: insertedEvent.id,
      id: eventData.id
    });

    const documentRows = [
      {
        event_id: insertedEvent.id,
        document_type: 'flyer',
        status: 'draft_ready',
        file_name: `${eventData.id}_Flyer.pdf`,
        generated_by: validUserUuid,
        metadata: { registration_url: registrationUrl }
      },
      { event_id: insertedEvent.id, document_type: 'invitation_letter', status: 'draft_ready', ref_no: `CO/INV/${eventData.id.replace('EVT-', '')}`, file_name: `${eventData.id}_Invitation.pdf`, generated_by: validUserUuid },
      { event_id: insertedEvent.id, document_type: 'attendance_sheet', status: 'draft_ready', file_name: `${eventData.id}_Attendance.csv`, generated_by: validUserUuid },
      { event_id: insertedEvent.id, document_type: 'activity_report', status: 'draft', file_name: null, generated_by: validUserUuid },
      { event_id: insertedEvent.id, document_type: 'thank_you_letter', status: 'draft', ref_no: `CO/TY/${eventData.id.replace('EVT-', '')}`, file_name: null, generated_by: validUserUuid }
    ];

    const { error: docsInsertError } = await supabase.from('documents').insert(documentRows);
    if (docsInsertError) throw docsInsertError;

    const checklistRows = [
      { event_id: insertedEvent.id, checklist_item: 'Send Resource Person Invitation & Receive Acceptance', status: 'completed', assigned_to: validUserUuid },
      { event_id: insertedEvent.id, checklist_item: 'Distribute Official Event Flyer to Students', status: 'in_progress', assigned_to: validUserUuid },
      { event_id: insertedEvent.id, checklist_item: 'Prepare & Print Student Attendance Sheet', status: 'pending', assigned_to: validUserUuid },
      { event_id: insertedEvent.id, checklist_item: 'Execute Event and Capture Geotagged Photos', status: 'pending', assigned_to: validUserUuid },
      { event_id: insertedEvent.id, checklist_item: 'Draft Post-Event Activity Report & Collect Feedback', status: 'pending', assigned_to: validUserUuid }
    ];

    const { error: checklistError } = await supabase.from('event_checklist').insert(checklistRows);
    if (checklistError) throw checklistError;

    return {
      ...eventData,
      dbId: insertedEvent.id,
      registrationUrl
    };
  },

  async updateEvent(eventData) {
    assertSupabaseReady();

    const dbEventId = await resolveSupabaseEventId(eventData.dbId || eventData.id);
    if (!dbEventId) {
      throw new Error('Could not find event record in the database.');
    }

    const modeNormalized = (eventData.mode || 'offline').toLowerCase();
    const { error } = await supabase
      .from('events')
      .update({
        title: eventData.title,
        category: eventData.category,
        academic_year: eventData.academicYear,
        semester: eventData.semester,
        event_date: eventData.date,
        end_date: eventData.endDate || null,
        start_time: eventData.startTime,
        duration: eventData.duration,
        venue: eventData.venue,
        mode: ['offline', 'online', 'hybrid'].includes(modeNormalized) ? modeNormalized : 'offline',
        organizing_body: eventData.organizingBody,
        speaker_name: eventData.speaker?.name,
        speaker_designation: eventData.speaker?.designation || null,
        speaker_organization: eventData.speaker?.organization || null,
        speaker_email: eventData.speaker?.email || null,
        speaker_phone: eventData.speaker?.phone || null,
        speaker_bio: eventData.speaker?.profile || null,
        participant_years: eventData.participants?.targetYears || ['TE', 'BE'],
        participant_divisions: eventData.participants?.divisions || ['Div A', 'Div B'],
        expected_participants: eventData.participants?.expectedCount || 60,
        description: eventData.description || '',
        objectives: eventData.objectives || [],
        outcomes: eventData.outcomes || [],
        mapped_pos: eventData.mappedPos || []
      })
      .eq('id', dbEventId);

    if (error) throw error;
    return eventData;
  },

  async updateEventStatus(eventId, uiStatus) {
    assertSupabaseReady();

    const dbEventId = await resolveSupabaseEventId(eventId);
    if (!dbEventId) {
      throw new Error('Could not find event record in the database.');
    }

    let dbStatus = 'scheduled';
    if (uiStatus === 'Completed') dbStatus = 'completed';
    else if (uiStatus === 'In Review') dbStatus = 'in_review';
    else if (uiStatus === 'Documents Overdue') dbStatus = 'documents_overdue';
    else if (uiStatus === 'Scheduled') dbStatus = 'scheduled';

    const { error } = await supabase
      .from('events')
      .update({ status: dbStatus })
      .eq('id', dbEventId);

    if (error) throw error;
  },

  async updateDocumentStatus(eventId, docKey, statusDecision, currentUserId = null) {
    assertSupabaseReady();

    const docType = DOC_KEY_TO_TYPE[docKey];
    if (!docType) return;

    let dbStatus = 'draft';
    if (statusDecision === 'Approved') dbStatus = 'approved';
    else if (statusDecision === 'Revision Requested') dbStatus = 'needs_revision';
    else if (statusDecision === 'Rejected') dbStatus = 'rejected';
    else if (statusDecision === 'Pending Review') dbStatus = 'pending_review';
    else if (statusDecision === 'Submitted') dbStatus = 'submitted';

    const dbEventId = await resolveSupabaseEventId(eventId);
    if (!dbEventId) {
      throw new Error('Could not find event record in the database.');
    }

    const updatePayload = { status: dbStatus };
    if (statusDecision === 'Approved' && currentUserId && UUID_REGEX.test(currentUserId)) {
      updatePayload.approved_by = currentUserId;
    }

    const { error: updateDocErr } = await supabase
      .from('documents')
      .update(updatePayload)
      .match({ event_id: dbEventId, document_type: docType });

    if (updateDocErr) throw updateDocErr;

    const { data: allDocs, error: docsFetchErr } = await supabase
      .from('documents')
      .select('status')
      .eq('event_id', dbEventId);

    if (docsFetchErr) throw docsFetchErr;

    if (allDocs && allDocs.length >= 5 && allDocs.every((d) => d.status === 'approved')) {
      const { error: completeErr } = await supabase
        .from('events')
        .update({ status: 'completed' })
        .eq('id', dbEventId);
      if (completeErr) throw completeErr;
    } else if (statusDecision === 'Pending Review' || statusDecision === 'Submitted') {
      const { error: reviewErr } = await supabase
        .from('events')
        .update({ status: 'in_review' })
        .eq('id', dbEventId);
      if (reviewErr) throw reviewErr;
    }
  },

  async fetchEventChecklist(eventId) {
    assertSupabaseReady();
    const dbEventId = await resolveSupabaseEventId(eventId);
    if (!dbEventId) return [];

    const { data, error } = await supabase
      .from('event_checklist')
      .select('*')
      .eq('event_id', dbEventId);

    if (error) throw error;
    return data || [];
  },

  async updateChecklistItem(itemId, status) {
    assertSupabaseReady();
    const { error } = await supabase
      .from('event_checklist')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', itemId);
    if (error) throw error;
  }
};
