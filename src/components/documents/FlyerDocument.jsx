import React, { useEffect, useState } from 'react';
import { Calendar, Clock, MapPin, Sparkles, Printer } from 'lucide-react';
import { CollegeHeader } from '../CollegeHeader';
import { generateEventQrDataUrl, getEventRegistrationUrl } from '../../utils/qrHelper';

export function FlyerDocument({ event, onPrint }) {
  const registrationUrl = event?.registrationUrl || getEventRegistrationUrl(event);
  const [qrDataUrl, setQrDataUrl] = useState('');

  useEffect(() => {
    let active = true;
    async function buildQr() {
      if (!registrationUrl) {
        if (active) setQrDataUrl('');
        return;
      }
      try {
        const dataUrl = await generateEventQrDataUrl(registrationUrl);
        if (active) setQrDataUrl(dataUrl);
      } catch (err) {
        console.error('QR generation failed:', err);
        if (active) setQrDataUrl('');
      }
    }
    buildQr();
    return () => {
      active = false;
    };
  }, [registrationUrl]);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Controls Bar */}
      <div
        className="no-print"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          background: '#ffffff',
          padding: '0.75rem 1.25rem',
          borderRadius: 'var(--radius-md)',
          border: '1px solid var(--border-subtle)',
          flexWrap: 'wrap',
          gap: '0.75rem'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <span style={{ fontSize: '0.825rem', fontWeight: 600, color: 'var(--text-muted)' }}>
            Preview:
          </span>
          <span className="badge badge-maroon">Official Event Flyer</span>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button onClick={onPrint} className="btn btn-primary btn-sm">
            <Printer size={15} />
            Print / Download PDF
          </button>
        </div>
      </div>

      {/* Printable Institutional Flyer Container */}
      <div
        className="print-document-container flyer-print-container"
        style={{
          width: '100%',
          maxWidth: '820px',
          margin: '0 auto',
          background: '#ffffff',
          borderRadius: '8px',
          border: '2px solid var(--brand-maroon)',
          boxShadow: 'var(--shadow-md)',
          color: 'var(--text-main)',
          overflow: 'hidden',
          position: 'relative',
          padding: '2.25rem 2.5rem'
        }}
      >
        {/* Official RSCOE Institutional Header */}
        <div style={{ marginBottom: '1.5rem' }}>
          <CollegeHeader
            variant="document"
            showDivider
            dividerColor="#803737"
            style={{ marginBottom: '0.9rem' }}
          />
          <div style={{ textAlign: 'center' }}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
                background: 'var(--brand-maroon-light)',
                border: '1px solid var(--brand-maroon-border)',
                borderRadius: '999px',
                padding: '0.28rem 1rem',
                fontSize: '0.8rem',
                fontWeight: 600,
                color: 'var(--brand-maroon-hover)'
              }}
            >
              <Sparkles size={14} color="var(--brand-maroon)" />
              Organized by: {event.organizingBody} • Academic Year {event.academicYear}
            </div>
          </div>
        </div>

        {/* Category Label & Main Event Title */}
        <div style={{ textAlign: 'center', marginBottom: '1.85rem' }}>
          <span
            style={{
              textTransform: 'uppercase',
              letterSpacing: '0.16em',
              fontSize: '0.82rem',
              fontWeight: 800,
              color: 'var(--brand-maroon)',
              display: 'block',
              marginBottom: '0.45rem'
            }}
          >
            — {(event.category || 'Academic Event').toUpperCase()} —
          </span>
          <h1
            style={{
              fontSize: '2rem',
              fontWeight: 800,
              lineHeight: 1.25,
              color: 'var(--text-main)',
              maxWidth: '720px',
              margin: '0 auto'
            }}
          >
            {event.title}
          </h1>
        </div>

        {/* Speaker Profile Card */}
        <div
          style={{
            background: 'var(--bg-app)',
            border: '1px solid var(--border-subtle)',
            borderLeft: '4px solid var(--brand-maroon)',
            borderRadius: '10px',
            padding: '1.35rem 1.5rem',
            display: 'flex',
            alignItems: 'center',
            gap: '1.35rem',
            marginBottom: '1.65rem',
            flexWrap: 'wrap'
          }}
        >
          {event.speaker?.photo && (
            <img
              src={event.speaker.photo}
              alt={event.speaker.name}
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
              style={{
                width: '96px',
                height: '96px',
                borderRadius: '50%',
                objectFit: 'cover',
                border: '3px solid var(--brand-maroon)'
              }}
            />
          )}
          <div style={{ flex: 1, minWidth: '220px' }}>
            <span
              style={{
                fontSize: '0.72rem',
                textTransform: 'uppercase',
                letterSpacing: '0.1em',
                fontWeight: 700,
                color: 'var(--brand-maroon)'
              }}
            >
              Distinguished Resource Speaker
            </span>
            <div style={{ fontSize: '1.3rem', fontWeight: 700, color: 'var(--text-main)', marginTop: '0.15rem' }}>
              {event.speaker.name}
            </div>
            <div style={{ fontSize: '0.925rem', color: 'var(--brand-maroon-hover)', fontWeight: 600 }}>
              {event.speaker.designation} • {event.speaker.organization}
            </div>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: '0.4rem', lineHeight: 1.45 }}>
              {event.speaker.profile}
            </p>
          </div>
        </div>

        {/* Schedule & Venue Grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '0.9rem',
            marginBottom: '1.65rem'
          }}
        >
          <div
            style={{
              background: '#ffffff',
              border: '1px solid var(--border-subtle)',
              borderRadius: '8px',
              padding: '0.9rem 1rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem'
            }}
          >
            <Calendar size={22} color="var(--brand-maroon)" />
            <div>
              <div style={{ fontSize: '0.7rem', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 600 }}>
                Event Date
              </div>
              <div style={{ fontSize: '0.92rem', fontWeight: 700, color: 'var(--text-main)' }}>{event.date}</div>
            </div>
          </div>

          <div
            style={{
              background: '#ffffff',
              border: '1px solid var(--border-subtle)',
              borderRadius: '8px',
              padding: '0.9rem 1rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem'
            }}
          >
            <Clock size={22} color="var(--brand-maroon)" />
            <div>
              <div style={{ fontSize: '0.7rem', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 600 }}>
                Time & Duration
              </div>
              <div style={{ fontSize: '0.92rem', fontWeight: 700, color: 'var(--text-main)' }}>
                {event.startTime} ({event.duration})
              </div>
            </div>
          </div>

          <div
            style={{
              background: '#ffffff',
              border: '1px solid var(--border-subtle)',
              borderRadius: '8px',
              padding: '0.9rem 1rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem'
            }}
          >
            <MapPin size={22} color="var(--brand-maroon)" />
            <div>
              <div style={{ fontSize: '0.7rem', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 600 }}>
                Venue / Mode
              </div>
              <div style={{ fontSize: '0.92rem', fontWeight: 700, color: 'var(--text-main)' }}>{event.venue}</div>
            </div>
          </div>
        </div>

        {/* Highlights / Objectives */}
        <div
          style={{
            background: 'var(--bg-app)',
            borderRadius: '8px',
            padding: '1.15rem 1.35rem',
            marginBottom: '1.65rem',
            border: '1px solid var(--border-subtle)',
            borderLeft: '4px solid var(--brand-maroon)'
          }}
        >
          <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--brand-maroon-hover)', marginBottom: '0.55rem' }}>
            KEY SESSION HIGHLIGHTS & OBJECTIVES
          </div>
          <ul style={{ paddingLeft: '1.25rem', fontSize: '0.85rem', color: 'var(--text-main)', lineHeight: 1.6 }}>
            {(event.objectives || []).map((obj, i) => (
              <li key={i}>{obj}</li>
            ))}
          </ul>
        </div>

        {/* Target Audience & QR Code Section */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '1rem',
            paddingTop: '1.15rem',
            borderTop: '1px solid var(--border-subtle)'
          }}
        >
          <div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>
              Target Participants
            </div>
            <div style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-main)' }}>
              {event.participants?.targetYears?.length > 0
                ? `Students of ${event.participants.targetYears.join(', ')} (${(event.participants.divisions || []).join(', ')})`
                : 'All Eligible Department Students'}
            </div>
            <div style={{ fontSize: '0.78rem', color: 'var(--brand-maroon)', fontWeight: 600, marginTop: '0.2rem' }}>
              Free Registration • Certificate of Participation Provided
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.9rem',
              background: 'var(--brand-maroon-light)',
              border: '1px solid var(--brand-maroon-border)',
              padding: '0.6rem 0.9rem',
              borderRadius: '8px',
              breakInside: 'avoid',
              pageBreakInside: 'avoid'
            }}
          >
            {qrDataUrl && (
              <img
                src={qrDataUrl}
                alt={`Registration QR code for ${event.title}`}
                style={{
                  width: '96px',
                  height: '96px',
                  objectFit: 'contain',
                  display: 'block',
                  background: '#ffffff',
                  borderRadius: '4px',
                  border: '1px solid var(--border-subtle)',
                  flexShrink: 0
                }}
              />
            )}
            <div style={{ fontSize: '0.75rem', lineHeight: 1.35 }}>
              <div style={{ fontWeight: 700, color: 'var(--brand-maroon-hover)', fontSize: '0.82rem' }}>
                Scan to Register
              </div>
              <div style={{ color: 'var(--text-muted)', marginTop: '0.15rem' }}>
                Event ID: {event.id}
              </div>
              {registrationUrl && (
                <a
                  href={registrationUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="no-print"
                  style={{
                    display: 'inline-block',
                    marginTop: '0.25rem',
                    color: 'var(--brand-maroon)',
                    fontWeight: 600,
                    textDecoration: 'underline',
                    fontSize: '0.72rem'
                  }}
                >
                  Open Registration Page
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Footer Signatures / Coordinators */}
        <div
          style={{
            marginTop: '1.75rem',
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: '0.825rem',
            textAlign: 'center',
            paddingTop: '1rem',
            borderTop: '1px dashed var(--brand-maroon-border)'
          }}
        >
          <div>
            <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>{event.facultyCoordinator}</div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Faculty Coordinator</div>
          </div>
          <div>
            <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>{event.activityCoordinator}</div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Activity Coordinator</div>
          </div>
          <div>
            <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>{event.adminSupervisor}</div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Head of Department</div>
          </div>
        </div>
      </div>
    </div>
  );
}
