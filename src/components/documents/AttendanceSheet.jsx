import React, { useEffect, useState } from 'react';
import {
  Printer,
  CheckCircle,
  XCircle,
  Download,
  Filter,
  Save,
  Check,
  Camera,
  ClipboardList,
  Plus,
  AlertCircle
} from 'lucide-react';
import { attendanceService } from '../../services/attendanceService';
import { registrationService } from '../../services/registrationService';
import { AttendancePhotoToPdf } from './AttendancePhotoToPdf';
import { CollegeHeader } from '../CollegeHeader';

export function AttendanceSheet({
  event,
  events = [],
  onSelectEvent,
  currentUser,
  onUpdateEventDocStatus,
  onPrint
}) {
  const [activeView, setActiveView] = useState('photo_pdf'); // 'photo_pdf' or 'roster'
  const [selectedDiv, setSelectedDiv] = useState('ALL');
  const [isLoadingRoster, setIsLoadingRoster] = useState(false);
  const [rosterError, setRosterError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState('');

  const [students, setStudents] = useState([]);
  const [attendance, setAttendance] = useState({});

  const [newRollNo, setNewRollNo] = useState('');
  const [newName, setNewName] = useState('');
  const [newYear, setNewYear] = useState('TE');
  const [newDivision, setNewDivision] = useState('Div A');

  const canManageAttendance =
    currentUser?.role === 'Faculty Coordinator' || currentUser?.role === 'Admin';

  useEffect(() => {
    let active = true;
    async function loadRosterAndAttendance() {
      if (!event?.id) return;
      setIsLoadingRoster(true);
      setRosterError('');
      setSaveError('');

      try {
        const [savedAttendance, registeredStudents] = await Promise.all([
          attendanceService.fetchAttendanceForEvent(event.dbId || event.id),
          registrationService.getRegistrationsForEvent(event).catch(() => [])
        ]);

        if (!active) return;

        if (Array.isArray(savedAttendance) && savedAttendance.length > 0) {
          const mappedStudents = savedAttendance.map((r, idx) => ({
            id: r.id || `att_${idx}`,
            rollNo: r.student_roll_number,
            name: r.student_name,
            year: r.class_year,
            division: r.division
          }));
          const statusMap = {};
          savedAttendance.forEach((r, idx) => {
            statusMap[mappedStudents[idx].id] = Boolean(r.attendance_status);
          });
          setStudents(mappedStudents);
          setAttendance(statusMap);
        } else if (Array.isArray(registeredStudents) && registeredStudents.length > 0) {
          const mappedStudents = registeredStudents.map((r, idx) => ({
            id: r.id || `reg_${idx}`,
            rollNo: r.student_roll_number,
            name: r.student_name,
            year: r.class_year,
            division: r.division
          }));
          const statusMap = {};
          mappedStudents.forEach((s) => {
            statusMap[s.id] = false;
          });
          setStudents(mappedStudents);
          setAttendance(statusMap);
        } else {
          setStudents([]);
          setAttendance({});
        }
      } catch (err) {
        if (active) {
          setRosterError(err?.message || 'Could not load attendance records.');
          setStudents([]);
          setAttendance({});
        }
      } finally {
        if (active) {
          setIsLoadingRoster(false);
        }
      }
    }

    loadRosterAndAttendance();
    return () => {
      active = false;
    };
  }, [event]);

  const toggleStudent = (id) => {
    if (!canManageAttendance) return;
    setAttendance((prev) => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  const markAll = (status) => {
    if (!canManageAttendance) return;
    const updated = {};
    students.forEach((s) => {
      updated[s.id] = status;
    });
    setAttendance(updated);
  };

  const handleAddStudent = (e) => {
    e.preventDefault();
    if (!canManageAttendance) return;
    const cleanRoll = newRollNo.trim().toUpperCase();
    const cleanName = newName.trim();
    if (!cleanRoll || !cleanName) return;

    if (students.some((s) => s.rollNo.toUpperCase() === cleanRoll)) {
      setSaveError(`Roll number ${cleanRoll} is already in the list.`);
      return;
    }

    setSaveError('');
    const newId = `stu_${Date.now()}`;
    setStudents((prev) => [
      ...prev,
      { id: newId, rollNo: cleanRoll, name: cleanName, year: newYear, division: newDivision }
    ]);
    setAttendance((prev) => ({ ...prev, [newId]: true }));
    setNewRollNo('');
    setNewName('');
  };

  const divOptions = [...new Set(students.map((s) => `${s.year}-${s.division}`))];

  const filteredStudents = students.filter((s) => {
    if (selectedDiv === 'ALL') return true;
    return `${s.year}-${s.division}` === selectedDiv;
  });

  const presentCount = filteredStudents.filter((s) => Boolean(attendance[s.id])).length;
  const totalCount = filteredStudents.length;
  const percentage = totalCount > 0 ? Math.round((presentCount / totalCount) * 100) : 0;

  const exportCSV = () => {
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    let csv = 'Sr No,Roll Number,Student Name,Year,Division,Status\n';
    filteredStudents.forEach((s, i) => {
      csv += `${i + 1},${esc(s.rollNo)},${esc(s.name)},${esc(s.year)},${esc(s.division)},${esc(attendance[s.id] ? 'Present' : 'Absent')}\n`;
    });
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Attendance_${event?.id || 'EVT'}_${(event?.title || 'Event').substring(0, 15)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleSaveToDatabase = async () => {
    if (!event || !canManageAttendance) return;
    setIsSaving(true);
    setSaveSuccess(false);
    setSaveError('');

    const recordList = students.map((s) => ({
      rollNo: s.rollNo,
      name: s.name,
      year: s.year,
      division: s.division,
      status: Boolean(attendance[s.id])
    }));

    try {
      await attendanceService.saveAttendance(event.dbId || event.id, recordList);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      setSaveError(err?.message || 'Could not save attendance to database.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Attendance Mode Switcher */}
      <div className="no-print" style={{
        display: 'flex',
        background: '#f1f5f9',
        padding: '0.35rem',
        borderRadius: 'var(--radius-md)',
        border: '1px solid var(--border-subtle)',
        gap: '0.4rem'
      }}>
        <button
          type="button"
          onClick={() => setActiveView('photo_pdf')}
          style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.45rem',
            padding: '0.65rem 1rem',
            borderRadius: 'var(--radius-sm)',
            border: 'none',
            background: activeView === 'photo_pdf' ? 'var(--brand-maroon)' : 'transparent',
            color: activeView === 'photo_pdf' ? '#ffffff' : 'var(--text-muted)',
            fontWeight: activeView === 'photo_pdf' ? 700 : 500,
            fontSize: '0.85rem',
            cursor: 'pointer',
            transition: 'all 0.15s ease',
            boxShadow: activeView === 'photo_pdf' ? '0 1px 3px rgba(138, 58, 58, 0.25)' : 'none'
          }}
        >
          <Camera size={16} color={activeView === 'photo_pdf' ? '#ffffff' : 'currentColor'} />
          Upload Signed Sheet (Photo to PDF)
        </button>

        <button
          type="button"
          onClick={() => setActiveView('roster')}
          style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.45rem',
            padding: '0.65rem 1rem',
            borderRadius: 'var(--radius-sm)',
            border: 'none',
            background: activeView === 'roster' ? 'var(--brand-maroon)' : 'transparent',
            color: activeView === 'roster' ? '#ffffff' : 'var(--text-muted)',
            fontWeight: activeView === 'roster' ? 700 : 500,
            fontSize: '0.85rem',
            cursor: 'pointer',
            transition: 'all 0.15s ease',
            boxShadow: activeView === 'roster' ? '0 1px 3px rgba(138, 58, 58, 0.25)' : 'none'
          }}
        >
          <ClipboardList size={16} color={activeView === 'roster' ? '#ffffff' : 'currentColor'} />
          Student Attendance List &amp; Blank Sheet
        </button>
      </div>

      {/* VIEW 1: UPLOAD ATTENDANCE SHEET PHOTO TO PDF */}
      {activeView === 'photo_pdf' && (
        <AttendancePhotoToPdf
          event={event}
          events={events}
          onSelectEvent={onSelectEvent}
          currentUser={currentUser}
          onUpdateEventDocStatus={onUpdateEventDocStatus}
        />
      )}

      {/* VIEW 2: DIGITAL ROSTER & OFFICIAL BLANK SHEET */}
      {activeView === 'roster' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Controls Bar */}
          <div className="no-print" style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            background: '#ffffff',
            padding: '0.75rem 1.25rem',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--border-subtle)',
            flexWrap: 'wrap',
            gap: '0.75rem'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <Filter size={15} color="var(--text-muted)" />
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Class:</span>
                <select
                  value={selectedDiv}
                  onChange={(e) => setSelectedDiv(e.target.value)}
                  className="form-select"
                  style={{ width: 'auto', padding: '0.3rem 0.6rem', fontSize: '0.785rem' }}
                >
                  <option value="ALL">All Divisions</option>
                  {divOptions.map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              </div>

              {canManageAttendance && (
                <>
                  <button type="button" onClick={() => markAll(true)} className="btn btn-secondary btn-sm">
                    <CheckCircle size={14} color="#10b981" />
                    All Present
                  </button>

                  <button type="button" onClick={() => markAll(false)} className="btn btn-secondary btn-sm">
                    <XCircle size={14} color="#ef4444" />
                    Clear
                  </button>

                  <button
                    type="button"
                    onClick={handleSaveToDatabase}
                    disabled={isSaving || students.length === 0}
                    className={`btn btn-sm ${saveSuccess ? 'btn-success' : 'btn-secondary'}`}
                    style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}
                  >
                    {saveSuccess ? <Check size={14} color="var(--success)" /> : <Save size={14} color="var(--brand-maroon)" />}
                    {isSaving ? 'Saving...' : saveSuccess ? 'Saved!' : 'Save Attendance'}
                  </button>
                </>
              )}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <button type="button" onClick={exportCSV} disabled={filteredStudents.length === 0} className="btn btn-secondary btn-sm">
                <Download size={14} />
                Download CSV
              </button>
              <button type="button" onClick={onPrint} className="btn btn-primary btn-sm">
                <Printer size={15} />
                Print / Download PDF
              </button>
            </div>
          </div>

          {(rosterError || saveError) && (
            <div className="no-print" style={{
              padding: '0.75rem 1rem',
              background: 'var(--danger-bg)',
              border: '1px solid var(--danger-border)',
              borderRadius: 'var(--radius-md)',
              color: 'var(--danger-text)',
              fontSize: '0.825rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem'
            }}>
              <AlertCircle size={16} />
              <span>{rosterError || saveError}</span>
            </div>
          )}

          {/* Add Student Row Form */}
          {canManageAttendance && (
            <form onSubmit={handleAddStudent} className="card no-print" style={{ padding: '0.9rem 1.25rem' }}>
              <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', alignItems: 'flex-end' }}>
                <div style={{ width: '140px' }}>
                  <label className="form-label" style={{ fontSize: '0.75rem' }}>Roll No *</label>
                  <input
                    type="text"
                    placeholder="e.g. TE-A-101"
                    value={newRollNo}
                    onChange={(e) => setNewRollNo(e.target.value)}
                    className="form-input"
                    required
                  />
                </div>
                <div style={{ flex: 1, minWidth: '180px' }}>
                  <label className="form-label" style={{ fontSize: '0.75rem' }}>Student Name *</label>
                  <input
                    type="text"
                    placeholder="Full Name"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="form-input"
                    required
                  />
                </div>
                <div style={{ width: '90px' }}>
                  <label className="form-label" style={{ fontSize: '0.75rem' }}>Year</label>
                  <select value={newYear} onChange={(e) => setNewYear(e.target.value)} className="form-select">
                    <option value="SE">SE</option>
                    <option value="TE">TE</option>
                    <option value="BE">BE</option>
                  </select>
                </div>
                <div style={{ width: '100px' }}>
                  <label className="form-label" style={{ fontSize: '0.75rem' }}>Division</label>
                  <select value={newDivision} onChange={(e) => setNewDivision(e.target.value)} className="form-select">
                    <option value="Div A">Div A</option>
                    <option value="Div B">Div B</option>
                    <option value="Div C">Div C</option>
                  </select>
                </div>
                <button type="submit" className="btn btn-secondary btn-sm" style={{ height: '38px' }}>
                  <Plus size={14} />
                  Add Student
                </button>
              </div>
            </form>
          )}

          {/* Printable Sheet */}
          <div
            className="print-document-container"
            style={{
              width: '100%',
              maxWidth: '900px',
              margin: '0 auto',
              background: '#ffffff',
              color: '#0f172a',
              borderRadius: '4px',
              boxShadow: '0 10px 30px rgba(0, 0, 0, 0.4)',
              padding: '2.5rem 3rem',
              fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif"
            }}
          >
            <table className="print-layout-table">
              <thead>
                <tr>
                  <th>
                    <CollegeHeader
                      variant="document"
                      showDivider
                      dividerColor="#803737"
                      style={{ marginBottom: '1rem' }}
                    />
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>
                    {/* Document Title */}
                    <div style={{
                      textAlign: 'center',
                      paddingBottom: '0.5rem',
                      marginBottom: '1rem'
                    }}>
                      <div style={{ fontSize: '12pt', fontWeight: 'bold', textDecoration: 'underline', color: '#602727' }}>
                        OFFICIAL STUDENT ATTENDANCE RECORD
                      </div>
                    </div>

                    {/* Event Meta Box */}
                    <div style={{
                      background: '#f8f8f8',
                      border: '1px solid #e5e5e5',
                      borderLeft: '4px solid #803737',
                      padding: '0.75rem 1rem',
                      marginBottom: '1.25rem',
                      fontSize: '9.5pt',
                      lineHeight: 1.5
                    }}>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.5rem' }}>
                        <div><strong>Activity / Event Title:</strong> {event.title}</div>
                        <div><strong>Category:</strong> {event.category}</div>
                        <div><strong>Resource Person:</strong> {event.speaker?.name || 'TBA'}{event.speaker?.organization ? ` (${event.speaker.organization})` : ''}</div>
                        <div><strong>Academic Year / Sem:</strong> {event.academicYear} / {event.semester}</div>
                        <div><strong>Date &amp; Time:</strong> {event.date} at {event.startTime}</div>
                        <div><strong>Venue / Mode:</strong> {event.venue} ({event.mode})</div>
                        <div><strong>Faculty Coordinator:</strong> {event.facultyCoordinator}</div>
                        <div><strong>Organizing Body:</strong> {event.organizingBody}</div>
                      </div>
                    </div>

                    {/* Live Metrics Summary Bar */}
                    <div style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '0.45rem 0.75rem',
                      background: '#faf3f3',
                      border: '1px solid #d8b8b8',
                      marginBottom: '1rem',
                      fontSize: '9pt',
                      fontWeight: 600
                    }}>
                      <span>Showing: {filteredStudents.length} Students</span>
                      <span style={{ color: '#166534' }}>Present: {presentCount} Students</span>
                      <span style={{ color: '#991b1b' }}>Absent: {totalCount - presentCount} Students</span>
                      <span style={{ color: '#602727' }}>Attendance Rate: {percentage}%</span>
                    </div>

                    {/* Roster Table */}
                    <table style={{
                      width: '100%',
                      borderCollapse: 'collapse',
                      fontSize: '9.5pt',
                      textAlign: 'left'
                    }}>
                      <thead>
                        <tr style={{ background: '#faf3f3', color: '#602727', borderTop: '1px solid #d8b8b8', borderBottom: '2px solid #803737' }}>
                          <th style={{ padding: '6px 8px', border: '1px solid #e5e5e5', width: '6%', textAlign: 'center' }}>Sr No</th>
                          <th style={{ padding: '6px 8px', border: '1px solid #e5e5e5', width: '16%' }}>Roll No</th>
                          <th style={{ padding: '6px 8px', border: '1px solid #e5e5e5' }}>Student Name</th>
                          <th style={{ padding: '6px 8px', border: '1px solid #e5e5e5', width: '12%', textAlign: 'center' }}>Class/Div</th>
                          <th style={{ padding: '6px 8px', border: '1px solid #e5e5e5', width: '14%', textAlign: 'center' }}>Status</th>
                          <th style={{ padding: '6px 8px', border: '1px solid #e5e5e5', width: '22%', textAlign: 'center' }}>Student Signature</th>
                        </tr>
                      </thead>
                      <tbody>
                        {isLoadingRoster ? (
                          <tr>
                            <td colSpan={6} style={{ padding: '2rem', textAlign: 'center', border: '1px solid #cbd5e1', color: '#64748b' }}>
                              Loading student roster...
                            </td>
                          </tr>
                        ) : filteredStudents.length === 0 ? (
                          <tr>
                            <td colSpan={6} style={{ padding: '2rem', textAlign: 'center', border: '1px solid #cbd5e1', color: '#64748b' }}>
                              No attendance or registration records available yet for this activity.
                            </td>
                          </tr>
                        ) : (
                          filteredStudents.map((s, idx) => {
                            const isPresent = Boolean(attendance[s.id]);
                            return (
                              <tr key={s.id} style={{ background: idx % 2 === 0 ? '#ffffff' : '#f8fafc' }}>
                                <td style={{ padding: '6px 8px', border: '1px solid #cbd5e1', textAlign: 'center' }}>{idx + 1}</td>
                                <td style={{ padding: '6px 8px', border: '1px solid #cbd5e1', fontFamily: 'monospace', fontWeight: 600 }}>{s.rollNo}</td>
                                <td style={{ padding: '6px 8px', border: '1px solid #cbd5e1', fontWeight: 500 }}>{s.name}</td>
                                <td style={{ padding: '6px 8px', border: '1px solid #cbd5e1', textAlign: 'center' }}>{s.year} - {s.division}</td>
                                <td style={{ padding: '4px 8px', border: '1px solid #cbd5e1', textAlign: 'center' }}>
                                  <button
                                    type="button"
                                    onClick={() => toggleStudent(s.id)}
                                    disabled={!canManageAttendance}
                                    className="no-print"
                                    style={{
                                      padding: '2px 8px',
                                      fontSize: '8pt',
                                      fontWeight: 'bold',
                                      borderRadius: '4px',
                                      border: 'none',
                                      cursor: canManageAttendance ? 'pointer' : 'default',
                                      background: isPresent ? '#d1fae5' : '#fee2e2',
                                      color: isPresent ? '#065f46' : '#991b1b'
                                    }}
                                  >
                                    {isPresent ? '✓ Present' : '✗ Absent'}
                                  </button>
                                  <span className="only-print" style={{ fontWeight: 'bold', color: isPresent ? '#047857' : '#b91c1c' }}>
                                    {isPresent ? 'P' : 'A'}
                                  </span>
                                </td>
                                <td style={{ padding: '6px 8px', border: '1px solid #cbd5e1', textAlign: 'center', color: '#64748b', fontStyle: 'italic', fontSize: '8.5pt' }}>
                                  {isPresent ? 'Verified (Signed)' : '—'}
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>

                    {/* Signatures */}
                    <div style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      marginTop: '3.5rem',
                      fontSize: '9.5pt',
                      pageBreakInside: 'avoid'
                    }}>
                      <div style={{ textAlign: 'center', width: '220px' }}>
                        <div style={{ borderTop: '1px solid #334155', paddingTop: '4px', fontWeight: 'bold' }}>
                          {event.facultyCoordinator}
                        </div>
                        <div style={{ fontSize: '8.5pt', color: '#475569' }}>Faculty Coordinator</div>
                      </div>

                      <div style={{ textAlign: 'center', width: '220px' }}>
                        <div style={{ borderTop: '1px solid #334155', paddingTop: '4px', fontWeight: 'bold' }}>
                          {event.activityCoordinator}
                        </div>
                        <div style={{ fontSize: '8.5pt', color: '#475569' }}>Activity Coordinator</div>
                      </div>

                      <div style={{ textAlign: 'center', width: '220px' }}>
                        <div style={{ borderTop: '1px solid #334155', paddingTop: '4px', fontWeight: 'bold' }}>
                          {event?.adminSupervisor || 'Head of Department'}
                        </div>
                        <div style={{ fontSize: '8.5pt', color: '#475569' }}>Head of Department</div>
                      </div>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
