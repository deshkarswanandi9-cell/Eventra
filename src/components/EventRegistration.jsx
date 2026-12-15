import React, { useEffect, useState } from 'react';
import {
  Calendar,
  Clock,
  MapPin,
  User,
  CheckCircle2,
  AlertCircle,
  Users,
  ArrowLeft
} from 'lucide-react';
import { CollegeHeader } from './CollegeHeader';
import { registrationService } from '../services/registrationService';

export function EventRegistration({ eventId }) {
  const [eventDetails, setEventDetails] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  const [studentName, setStudentName] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [email, setEmail] = useState('');
  const [classYear, setClassYear] = useState('TE');
  const [division, setDivision] = useState('Div A');
  const [phone, setPhone] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [registrationRecord, setRegistrationRecord] = useState(null);

  useEffect(() => {
    let active = true;
    async function loadEvent() {
      setIsLoading(true);
      setErrorMsg('');
      setLoadError('');
      try {
        const found = await registrationService.getPublicEventById(eventId);
        if (active) {
          setEventDetails(found);
          if (found?.participants?.targetYears?.length > 0) {
            setClassYear(found.participants.targetYears[0]);
          }
          if (found?.participants?.divisions?.length > 0) {
            setDivision(found.participants.divisions[0]);
          }
        }
      } catch (err) {
        if (active) {
          setEventDetails(null);
          setLoadError(err?.message || 'Registration service is currently unavailable.');
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }
    loadEvent();
    return () => {
      active = false;
    };
  }, [eventId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setIsSubmitting(true);
    try {
      const record = await registrationService.registerForEvent(
        eventId,
        { studentName, rollNumber, email, classYear, division, phone },
        eventDetails
      );
      setRegistrationRecord(record);
    } catch (err) {
      setErrorMsg(err.message || 'Could not complete registration. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--bg-app)' }}>
      <CollegeHeader variant="app" />

      <main style={{ flex: 1, padding: '2rem 1rem 3rem 1rem' }}>
        <div style={{ maxWidth: '720px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {isLoading ? (
            <div className="card" style={{ textAlign: 'center', padding: '3rem 1.5rem' }}>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem' }}>Loading event details...</p>
            </div>
          ) : loadError ? (
            <div className="card" style={{ textAlign: 'center', padding: '3rem 1.5rem' }}>
              <AlertCircle size={36} color="var(--danger)" style={{ margin: '0 auto 0.75rem auto' }} />
              <h2 style={{ fontSize: '1.3rem', color: 'var(--text-main)', marginBottom: '0.5rem' }}>
                Service Unavailable
              </h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1.25rem' }}>
                {loadError}
              </p>
              <a href="/" className="btn btn-primary btn-sm">
                <ArrowLeft size={15} />
                Go to Eventra Home
              </a>
            </div>
          ) : !eventDetails ? (
            <div className="card" style={{ textAlign: 'center', padding: '3rem 1.5rem' }}>
              <AlertCircle size={36} color="var(--danger)" style={{ margin: '0 auto 0.75rem auto' }} />
              <h2 style={{ fontSize: '1.3rem', color: 'var(--text-main)', marginBottom: '0.5rem' }}>
                Event Not Found
              </h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1.25rem' }}>
                This registration link is invalid or the event is no longer available.
              </p>
              <a href="/" className="btn btn-primary btn-sm">
                <ArrowLeft size={15} />
                Go to Eventra Home
              </a>
            </div>
          ) : (
            <>
              {/* Public Event Information Card */}
              <div className="card" style={{ borderLeft: '5px solid var(--brand-maroon)', padding: '1.5rem 1.75rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.6rem' }}>
                  <span className="badge badge-maroon">{eventDetails.category}</span>
                  <span className="badge badge-neutral">ID: {eventDetails.id}</span>
                  {eventDetails.organizingBody && (
                    <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                      {eventDetails.organizingBody}
                    </span>
                  )}
                </div>

                <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-main)', lineHeight: 1.3 }}>
                  {eventDetails.title}
                </h1>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                    gap: '0.75rem',
                    marginTop: '1.15rem',
                    paddingTop: '1rem',
                    borderTop: '1px solid var(--border-subtle)',
                    fontSize: '0.85rem',
                    color: 'var(--text-muted)'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Calendar size={16} color="var(--brand-maroon)" />
                    <span>
                      <strong>Date:</strong> {eventDetails.date}
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Clock size={16} color="var(--brand-maroon)" />
                    <span>
                      <strong>Time:</strong> {eventDetails.startTime} ({eventDetails.duration})
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <MapPin size={16} color="var(--brand-maroon)" />
                    <span>
                      <strong>Venue:</strong> {eventDetails.venue} ({eventDetails.mode})
                    </span>
                  </div>
                  {eventDetails.speaker?.name && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <User size={16} color="var(--brand-maroon)" />
                      <span>
                        <strong>Speaker:</strong> {eventDetails.speaker.name}
                        {eventDetails.speaker.organization ? ` (${eventDetails.speaker.organization})` : ''}
                      </span>
                    </div>
                  )}
                </div>

                {eventDetails.participants && (
                  <div style={{ marginTop: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.82rem', color: 'var(--brand-maroon-hover)', fontWeight: 600 }}>
                    <Users size={15} color="var(--brand-maroon)" />
                    <span>
                      Open for: {eventDetails.participants.targetYears.join(', ')} ({eventDetails.participants.divisions.join(', ')})
                    </span>
                  </div>
                )}
              </div>

              {/* Registration Confirmation or Form */}
              {registrationRecord ? (
                <div className="card" style={{ borderLeft: '5px solid var(--success)', padding: '2rem 1.75rem', textAlign: 'center' }}>
                  <CheckCircle2 size={42} color="var(--success)" style={{ margin: '0 auto 0.75rem auto' }} />
                  <h2 style={{ fontSize: '1.35rem', color: 'var(--text-main)', marginBottom: '0.35rem' }}>
                    Registration Confirmed!
                  </h2>
                  <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '1.25rem' }}>
                    You are registered for <strong>{eventDetails.title}</strong>.
                  </p>
                  <div
                    style={{
                      background: 'var(--bg-app)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: 'var(--radius-md)',
                      padding: '1rem',
                      textAlign: 'left',
                      fontSize: '0.85rem',
                      display: 'grid',
                      gap: '0.4rem',
                      maxWidth: '420px',
                      margin: '0 auto'
                    }}
                  >
                    <div><strong>Student Name:</strong> {registrationRecord.studentName}</div>
                    <div><strong>Roll Number:</strong> {registrationRecord.rollNumber}</div>
                    <div><strong>Class / Division:</strong> {registrationRecord.classYear} • {registrationRecord.division}</div>
                    <div><strong>Email:</strong> {registrationRecord.email}</div>
                  </div>
                </div>
              ) : (
                <div className="card" style={{ padding: '1.75rem' }}>
                  <h2 style={{ fontSize: '1.2rem', color: 'var(--brand-maroon)', marginBottom: '0.25rem' }}>
                    Student Event Registration
                  </h2>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1.25rem' }}>
                    Fill in your details below to register for this activity.
                  </p>

                  {errorMsg && (
                    <div
                      style={{
                        background: 'var(--danger-bg)',
                        border: '1px solid var(--danger-border)',
                        borderRadius: 'var(--radius-md)',
                        padding: '0.75rem 1rem',
                        color: 'var(--danger-text)',
                        fontSize: '0.85rem',
                        marginBottom: '1.1rem',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem'
                      }}
                    >
                      <AlertCircle size={16} style={{ flexShrink: 0 }} />
                      <span>{errorMsg}</span>
                    </div>
                  )}

                  <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <div>
                      <label className="form-label">Full Name *</label>
                      <input
                        type="text"
                        required
                        placeholder="Enter your full name"
                        value={studentName}
                        onChange={(e) => setStudentName(e.target.value)}
                        className="form-input"
                      />
                    </div>

                    <div className="grid-2">
                      <div>
                        <label className="form-label">Roll Number *</label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. TE-A-101"
                          value={rollNumber}
                          onChange={(e) => setRollNumber(e.target.value)}
                          className="form-input"
                        />
                      </div>

                      <div>
                        <label className="form-label">College Email Address *</label>
                        <input
                          type="email"
                          required
                          placeholder="student@jspmrscoe.edu.in"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="form-input"
                        />
                      </div>
                    </div>

                    <div className="grid-3">
                      <div>
                        <label className="form-label">Year *</label>
                        <select
                          value={classYear}
                          onChange={(e) => setClassYear(e.target.value)}
                          className="form-select"
                        >
                          <option value="SE">SE</option>
                          <option value="TE">TE</option>
                          <option value="BE">BE</option>
                        </select>
                      </div>

                      <div>
                        <label className="form-label">Division *</label>
                        <select
                          value={division}
                          onChange={(e) => setDivision(e.target.value)}
                          className="form-select"
                        >
                          <option value="Div A">Div A</option>
                          <option value="Div B">Div B</option>
                          <option value="Div C">Div C</option>
                        </select>
                      </div>

                      <div>
                        <label className="form-label">Phone Number (Optional)</label>
                        <input
                          type="tel"
                          placeholder="10-digit mobile number"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          className="form-input"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="btn btn-primary btn-lg"
                      style={{ width: '100%', marginTop: '0.5rem' }}
                    >
                      {isSubmitting ? 'Registering...' : 'Register for This Event'}
                    </button>
                  </form>
                </div>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}

export default EventRegistration;
