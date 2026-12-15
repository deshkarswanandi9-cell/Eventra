import React, { useState } from 'react';
import { Printer, Edit3, Check, Star, Image, CheckCircle2, ShieldCheck } from 'lucide-react';
import { CollegeHeader } from '../CollegeHeader';

export function ActivityReport({ event, onPrint }) {
  const [isEditing, setIsEditing] = useState(false);
  const [proceedingsText, setProceedingsText] = useState(
    event.description || 
    'The session commenced with a welcome address by the Faculty Coordinator introducing the resource speaker. The speaker conducted an interactive presentation demonstrating real-world workflows, architecture decisions, and code review practices. Students engaged actively during the dedicated Q&A session covering industry transition and internship preparation.'
  );

  const [outcomesList, setOutcomesList] = useState(event.outcomes || [
    'Students gained practical exposure to modern software engineering lifecycle workflows.',
    'Understood industry expectations regarding automated testing and deployment.'
  ]);

  return (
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
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <button
            onClick={() => setIsEditing(!isEditing)}
            className={`btn btn-sm ${isEditing ? 'btn-success' : 'btn-secondary'}`}
          >
            {isEditing ? <Check size={15} /> : <Edit3 size={15} />}
            {isEditing ? 'Save Changes' : 'Edit Notes'}
          </button>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            Status: <span className="badge badge-success">Ready</span>
          </span>
        </div>

        <button onClick={onPrint} className="btn btn-primary btn-sm">
          <Printer size={15} />
          Print / Download PDF
        </button>
      </div>

      {/* Printable Report Dossier */}
      <div 
        className="print-document-container"
        style={{
          width: '100%',
          maxWidth: '880px',
          margin: '0 auto',
          background: '#ffffff',
          color: '#0f172a',
          borderRadius: '4px',
          boxShadow: '0 10px 30px rgba(0, 0, 0, 0.4)',
          padding: '3rem 3.5rem',
          fontFamily: "'Segoe UI', Roboto, 'Helvetica Neue', sans-serif",
          lineHeight: 1.5,
          fontSize: '10pt'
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
        {/* Dossier Title Banner */}
        <div style={{
          textAlign: 'center',
          marginBottom: '1.25rem'
        }}>
          <div style={{
            display: 'inline-block',
            background: '#803737',
            color: '#ffffff',
            padding: '4px 18px',
            fontSize: '11pt',
            fontWeight: 'bold',
            letterSpacing: '1px',
            borderRadius: '4px'
          }}>
            POST-EVENT ACTIVITY REPORT (DOSSIER)
          </div>
        </div>

        {/* Section 1: Event Summary Factsheet */}
        <div style={{ marginBottom: '1.5rem' }}>
          <div style={{
            fontSize: '10.5pt',
            fontWeight: 'bold',
            background: '#faf3f3',
            color: '#602727',
            padding: '5px 10px',
            borderLeft: '4px solid #803737',
            marginBottom: '0.5rem',
            textTransform: 'uppercase'
          }}>
            1. Activity Overview & Factsheet
          </div>

          <table style={{
            width: '100%',
            borderCollapse: 'collapse',
            fontSize: '9.5pt',
            border: '1px solid #e5e5e5'
          }}>
            <tbody>
              <tr>
                <td style={{ padding: '6px 10px', border: '1px solid #e5e5e5', width: '25%', background: '#f8f8f8', fontWeight: 'bold' }}>Activity Title:</td>
                <td style={{ padding: '6px 10px', border: '1px solid #e5e5e5', fontWeight: 'bold', color: '#803737' }} colSpan={3}>{event.title}</td>
              </tr>
              <tr>
                <td style={{ padding: '6px 10px', border: '1px solid #cbd5e1', background: '#f8fafc', fontWeight: 'bold' }}>Activity Category:</td>
                <td style={{ padding: '6px 10px', border: '1px solid #cbd5e1' }}>{event.category}</td>
                <td style={{ padding: '6px 10px', border: '1px solid #cbd5e1', background: '#f8fafc', fontWeight: 'bold', width: '20%' }}>Organizing Body:</td>
                <td style={{ padding: '6px 10px', border: '1px solid #cbd5e1' }}>{event.organizingBody}</td>
              </tr>
              <tr>
                <td style={{ padding: '6px 10px', border: '1px solid #cbd5e1', background: '#f8fafc', fontWeight: 'bold' }}>Academic Year & Sem:</td>
                <td style={{ padding: '6px 10px', border: '1px solid #cbd5e1' }}>{event.academicYear} ({event.semester})</td>
                <td style={{ padding: '6px 10px', border: '1px solid #cbd5e1', background: '#f8fafc', fontWeight: 'bold' }}>Date & Duration:</td>
                <td style={{ padding: '6px 10px', border: '1px solid #cbd5e1' }}>{event.date} ({event.duration})</td>
              </tr>
              <tr>
                <td style={{ padding: '6px 10px', border: '1px solid #cbd5e1', background: '#f8fafc', fontWeight: 'bold' }}>Mode & Venue:</td>
                <td style={{ padding: '6px 10px', border: '1px solid #cbd5e1' }}>{event.venue} ({event.mode})</td>
                <td style={{ padding: '6px 10px', border: '1px solid #cbd5e1', background: '#f8fafc', fontWeight: 'bold' }}>Total Beneficiaries:</td>
                <td style={{ padding: '6px 10px', border: '1px solid #cbd5e1', fontWeight: 'bold', color: '#047857' }}>
                  {event.participants.actualAttended || event.participants.expectedCount} Students
                </td>
              </tr>
              <tr>
                <td style={{ padding: '6px 10px', border: '1px solid #cbd5e1', background: '#f8fafc', fontWeight: 'bold' }}>Resource Person:</td>
                <td style={{ padding: '6px 10px', border: '1px solid #cbd5e1' }} colSpan={3}>
                  <strong>{event.speaker.name}</strong>, {event.speaker.designation}, {event.speaker.organization} (Email: {event.speaker.email})
                </td>
              </tr>
              <tr>
                <td style={{ padding: '6px 10px', border: '1px solid #cbd5e1', background: '#f8fafc', fontWeight: 'bold' }}>Faculty Coordinator:</td>
                <td style={{ padding: '6px 10px', border: '1px solid #cbd5e1' }}>{event.facultyCoordinator}</td>
                <td style={{ padding: '6px 10px', border: '1px solid #cbd5e1', background: '#f8fafc', fontWeight: 'bold' }}>Activity Coordinator:</td>
                <td style={{ padding: '6px 10px', border: '1px solid #cbd5e1' }}>{event.activityCoordinator}</td>
              </tr>
              <tr>
                <td style={{ padding: '6px 10px', border: '1px solid #cbd5e1', background: '#f8fafc', fontWeight: 'bold' }}>PO / PSO Mapping:</td>
                <td style={{ padding: '6px 10px', border: '1px solid #cbd5e1' }} colSpan={3}>
                  <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                    {event.mappedPos?.map(po => (
                      <span key={po} style={{
                        background: '#faf3f3',
                        color: '#602727',
                        border: '1px solid #d8b8b8',
                        padding: '1px 8px',
                        borderRadius: '4px',
                        fontSize: '8.5pt',
                        fontWeight: 'bold'
                      }}>
                        {po}
                      </span>
                    ))}
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Section 2: Objectives */}
        <div style={{ marginBottom: '1.5rem' }}>
          <div style={{
            fontSize: '10.5pt',
            fontWeight: 'bold',
            background: '#faf3f3',
            color: '#602727',
            padding: '5px 10px',
            borderLeft: '4px solid #803737',
            marginBottom: '0.5rem',
            textTransform: 'uppercase'
          }}>
            2. Objectives of the Program
          </div>
          <ul style={{ paddingLeft: '1.5rem', lineHeight: 1.6 }}>
            {event.objectives.map((obj, i) => (
              <li key={i}>{obj}</li>
            ))}
          </ul>
        </div>

        {/* Section 3: Proceedings / Brief Description */}
        <div style={{ marginBottom: '1.5rem' }}>
          <div style={{
            fontSize: '10.5pt',
            fontWeight: 'bold',
            background: '#faf3f3',
            color: '#602727',
            padding: '5px 10px',
            borderLeft: '4px solid #803737',
            marginBottom: '0.5rem',
            textTransform: 'uppercase'
          }}>
            3. Summary of Proceedings & Session Highlights
          </div>
          {isEditing ? (
            <textarea
              value={proceedingsText}
              onChange={(e) => setProceedingsText(e.target.value)}
              rows={4}
              style={{
                width: '100%',
                padding: '8px',
                fontFamily: 'inherit',
                fontSize: '10pt',
                border: '1px solid #94a3b8',
                borderRadius: '4px'
              }}
            />
          ) : (
            <p style={{ textAlign: 'justify', lineHeight: 1.6 }}>
              {proceedingsText}
            </p>
          )}
        </div>

        {/* Section 4: Measurable Outcomes */}
        <div style={{ marginBottom: '1.5rem' }}>
          <div style={{
            fontSize: '10.5pt',
            fontWeight: 'bold',
            background: '#faf3f3',
            color: '#602727',
            padding: '5px 10px',
            borderLeft: '4px solid #803737',
            marginBottom: '0.5rem',
            textTransform: 'uppercase'
          }}>
            4. Measurable Learning Outcomes
          </div>
          <ul style={{ paddingLeft: '1.5rem', lineHeight: 1.6 }}>
            {outcomesList.map((out, i) => (
              <li key={i}>{out}</li>
            ))}
          </ul>
        </div>

        {/* Section 5: Student Feedback & Rating */}
        <div style={{ marginBottom: '1.5rem' }}>
          <div style={{
            fontSize: '10.5pt',
            fontWeight: 'bold',
            background: '#faf3f3',
            color: '#602727',
            padding: '5px 10px',
            borderLeft: '4px solid #803737',
            marginBottom: '0.5rem',
            textTransform: 'uppercase'
          }}>
            5. Participant Feedback Evaluation
          </div>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '1.5rem',
            background: '#f8f8f8',
            border: '1px solid #e5e5e5',
            padding: '0.75rem 1rem'
          }}>
            {event.feedbackRating ? (
              <>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <span style={{ fontSize: '18pt', fontWeight: 'bold', color: '#803737' }}>
                    {event.feedbackRating}
                  </span>
                  <span style={{ fontSize: '11pt', color: '#64748b' }}>/ 5.0</span>
                  <div style={{ display: 'flex', color: '#f59e0b' }}>
                    <Star size={16} fill="#f59e0b" />
                    <Star size={16} fill="#f59e0b" />
                    <Star size={16} fill="#f59e0b" />
                    <Star size={16} fill="#f59e0b" />
                    <Star size={16} fill="#f59e0b" />
                  </div>
                </div>
                <div style={{ fontSize: '9pt', color: '#334155', borderLeft: '1px solid #cbd5e1', paddingLeft: '1rem' }}>
                  <div>Recorded post-event participant feedback rating: {event.feedbackRating} / 5.0</div>
                </div>
              </>
            ) : (
              <div style={{ fontSize: '9.5pt', color: '#64748b', fontStyle: 'italic' }}>
                Participant feedback evaluation not yet recorded for this activity.
              </div>
            )}
          </div>
        </div>

        {/* Section 6: Geotagged Event Photographs */}
        <div style={{ marginBottom: '2.5rem', pageBreakInside: 'avoid' }}>
          <div style={{
            fontSize: '10.5pt',
            fontWeight: 'bold',
            background: '#faf3f3',
            color: '#602727',
            padding: '5px 10px',
            borderLeft: '4px solid #803737',
            marginBottom: '0.75rem',
            textTransform: 'uppercase'
          }}>
            6. Photographic Evidence & Geotagged Session Captures
          </div>

          {Array.isArray(event.eventPhotos) && event.eventPhotos.length > 0 ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1rem' }}>
              {event.eventPhotos.map((photo, idx) => (
                <div key={idx} style={{
                  border: '1px solid #cbd5e1',
                  borderRadius: '4px',
                  padding: '4px',
                  background: '#f8fafc',
                  textAlign: 'center'
                }}>
                  <img
                    src={photo}
                    alt={`Event Photo ${idx + 1}`}
                    style={{ width: '100%', height: '160px', objectFit: 'cover', borderRadius: '2px' }}
                  />
                  <div style={{ fontSize: '8.5pt', color: '#475569', marginTop: '4px', fontStyle: 'italic' }}>
                    {`Fig ${idx + 1}: Event session capture (${event.venue})`}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{
              border: '1px dashed #cbd5e1',
              borderRadius: '4px',
              padding: '1.25rem',
              textAlign: 'center',
              fontSize: '9pt',
              color: '#64748b',
              background: '#f8fafc'
            }}>
              No session photographs uploaded yet for this activity.
            </div>
          )}
        </div>

        {/* Section 7: Formal Approvals & Signatures */}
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
            <div style={{ fontSize: '8pt', color: '#047857' }}>✓ Prepared & Verified</div>
          </div>

          <div style={{ textAlign: 'center', width: '220px' }}>
            <div style={{ borderTop: '1px solid #334155', paddingTop: '4px', fontWeight: 'bold' }}>
              {event.activityCoordinator}
            </div>
            <div style={{ fontSize: '8.5pt', color: '#475569' }}>Activity Coordinator</div>
            <div style={{ fontSize: '8pt', color: '#047857' }}>✓ Audited & Recommended</div>
          </div>

          <div style={{ textAlign: 'center', width: '220px' }}>
            <div style={{ borderTop: '1px solid #334155', paddingTop: '4px', fontWeight: 'bold' }}>
              {event.adminSupervisor}
            </div>
            <div style={{ fontSize: '8.5pt', color: '#475569' }}>Head of Department</div>
            <div style={{ fontSize: '8pt', color: '#047857' }}>✓ Approved for Records</div>
          </div>
        </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
