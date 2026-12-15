import React, { useState } from 'react';
import { 
  ShieldCheck, 
  CheckCircle, 
  XCircle, 
  AlertCircle, 
  Clock, 
  FileText, 
  Download, 
  UserCheck, 
  History, 
  BarChart3, 
  TrendingUp, 
  CheckCheck,
  Building2,
  Users,
  GraduationCap
} from 'lucide-react';

export function AdminMonitoring({ 
  events, 
  auditLogs, 
  users, 
  onApproveDocument, 
  currentUser 
}) {
  const [activeTab, setActiveTab] = useState('approvals'); // approvals, statistics, audit, users

  // Documents awaiting Admin Approval
  const pendingApprovals = [];
  events.forEach(evt => {
    Object.entries(evt.documents || {}).forEach(([docKey, docVal]) => {
      if (docVal.status === 'Pending Review' || docVal.status === 'In Review' || docVal.status === 'Submitted') {
        pendingApprovals.push({
          eventId: evt.id,
          eventTitle: evt.title,
          category: evt.category,
          coordinator: evt.facultyCoordinator,
          docKey,
          docName: docKey === 'activityReport' ? 'Activity Report' : 
                   docKey === 'thankYouLetter' ? 'Thank-You Letter' : 
                   docKey === 'attendanceSheet' ? 'Attendance Sheet' : 
                   docKey === 'invitationLetter' ? 'Invitation Letter' : 'Flyer',
          generatedAt: docVal.generatedAt || 'Recently'
        });
      }
    });
  });

  // Calculate Department Analytics from Real Database Records
  const totalEvents = events.length;
  const completedCount = events.filter(e => e.status === 'Completed').length;
  const completionRate = totalEvents > 0 ? Math.round((completedCount / totalEvents) * 100) : 0;
  const totalBeneficiaries = events.reduce((acc, e) => acc + (e.participants?.actualAttended || 0), 0);
  const eventsWithPoCount = events.filter(e => Array.isArray(e.mappedPos) && e.mappedPos.length > 0).length;
  const approvedAttendanceCount = events.filter(e => e.documents?.attendanceSheet?.status === 'Approved').length;
  const approvedReportCount = events.filter(e => e.documents?.activityReport?.status === 'Approved').length;
  const categoriesCount = {};
  events.forEach(e => {
    categoriesCount[e.category] = (categoriesCount[e.category] || 0) + 1;
  });

  const exportConsolidatedReport = () => {
    const esc = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    let csv = "Event ID,Title,Category,Date,Resource Person,Organization,Coordinator,Beneficiaries,Status\n";
    events.forEach(e => {
      csv += [
        esc(e.id),
        esc(e.title),
        esc(e.category),
        esc(e.date),
        esc(e.speaker?.name),
        esc(e.speaker?.organization),
        esc(e.facultyCoordinator),
        e.participants?.actualAttended || e.participants?.expectedCount || 0,
        esc(e.status)
      ].join(',') + '\n';
    });
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Combined_Activity_Report_CE_Dept_2026.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Top Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <div style={{ padding: '0.4rem', borderRadius: '8px', background: 'var(--brand-maroon-light)' }}>
              <ShieldCheck size={24} color="var(--brand-maroon)" />
            </div>
            <div>
              <h2 style={{ fontSize: '1.5rem', color: '#111827' }}>Department Overview</h2>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                {currentUser?.name || 'Administrator'} ({currentUser?.role || 'Admin'}) • {currentUser?.department || 'Department of Computer Engineering'}
              </p>
            </div>
          </div>
        </div>

        <button onClick={exportConsolidatedReport} className="btn btn-primary">
          <Download size={16} />
          Download Combined Report (CSV)
        </button>
      </div>

      {/* KPI Overview Grid with Reference Left Border Accents */}
      <div className="grid-4">
        <div className="stat-card border-l-amber">
          <div style={{ fontSize: '0.75rem', color: 'var(--text-subtle)', textTransform: 'uppercase', fontWeight: 600, letterSpacing: '0.05em' }}>
            Waiting for Review
          </div>
          <div style={{ fontSize: '1.85rem', fontWeight: 800, marginTop: '0.25rem', color: '#b45309' }}>
            {pendingApprovals.length}
          </div>
          <div style={{ fontSize: '0.75rem', color: '#b45309', marginTop: '0.35rem', fontWeight: 600 }}>
            Waiting for Admin approval
          </div>
        </div>

        <div className="stat-card border-l-emerald">
          <div style={{ fontSize: '0.75rem', color: 'var(--text-subtle)', textTransform: 'uppercase', fontWeight: 600, letterSpacing: '0.05em' }}>
            Total Students Attended
          </div>
          <div style={{ fontSize: '1.85rem', fontWeight: 800, marginTop: '0.25rem', color: '#059669' }}>
            {totalBeneficiaries}
          </div>
          <div style={{ fontSize: '0.75rem', color: '#059669', marginTop: '0.35rem', fontWeight: 600 }}>
            Verified attendance records
          </div>
        </div>

        <div className="stat-card border-l-maroon">
          <div style={{ fontSize: '0.75rem', color: 'var(--text-subtle)', textTransform: 'uppercase', fontWeight: 600, letterSpacing: '0.05em' }}>
            Total Activities
          </div>
          <div style={{ fontSize: '1.85rem', fontWeight: 800, marginTop: '0.25rem', color: '#111827' }}>
            {totalEvents}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--brand-maroon)', marginTop: '0.35rem', fontWeight: 600 }}>
            Department events this year
          </div>
        </div>

        <div className="stat-card border-l-blue">
          <div style={{ fontSize: '0.75rem', color: 'var(--text-subtle)', textTransform: 'uppercase', fontWeight: 600, letterSpacing: '0.05em' }}>
            Completion Rate
          </div>
          <div style={{ fontSize: '1.85rem', fontWeight: 800, marginTop: '0.25rem', color: 'var(--brand-maroon-hover)' }}>
            {completionRate}%
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--brand-maroon-hover)', marginTop: '0.35rem', fontWeight: 600 }}>
            {completedCount} of {totalEvents} completed
          </div>
        </div>
      </div>

      {/* Tabs Styled to Reference Style */}
      <div style={{
        display: 'flex',
        gap: '0.4rem',
        borderBottom: '1px solid var(--border-subtle)',
        paddingBottom: '0.35rem',
        overflowX: 'auto'
      }}>
        <button
          onClick={() => setActiveTab('approvals')}
          className={`btn btn-sm ${activeTab === 'approvals' ? 'btn-primary' : 'btn-secondary'}`}
          style={{
            background: activeTab === 'approvals' ? 'var(--brand-maroon)' : '#ffffff',
            borderColor: activeTab === 'approvals' ? 'var(--brand-maroon)' : '#e5e7eb',
            color: activeTab === 'approvals' ? '#ffffff' : '#4b5563'
          }}
        >
          <CheckCheck size={15} />
          Review Queue ({pendingApprovals.length})
        </button>

        <button
          onClick={() => setActiveTab('statistics')}
          className={`btn btn-sm ${activeTab === 'statistics' ? 'btn-primary' : 'btn-secondary'}`}
          style={{
            background: activeTab === 'statistics' ? 'var(--brand-maroon)' : '#ffffff',
            borderColor: activeTab === 'statistics' ? 'var(--brand-maroon)' : '#e5e7eb',
            color: activeTab === 'statistics' ? '#ffffff' : '#4b5563'
          }}
        >
          <BarChart3 size={15} />
          Summary Charts
        </button>

        <button
          onClick={() => setActiveTab('audit')}
          className={`btn btn-sm ${activeTab === 'audit' ? 'btn-primary' : 'btn-secondary'}`}
          style={{
            background: activeTab === 'audit' ? 'var(--brand-maroon)' : '#ffffff',
            borderColor: activeTab === 'audit' ? 'var(--brand-maroon)' : '#e5e7eb',
            color: activeTab === 'audit' ? '#ffffff' : '#4b5563'
          }}
        >
          <History size={15} />
          Activity History
        </button>

        <button
          onClick={() => setActiveTab('users')}
          className={`btn btn-sm ${activeTab === 'users' ? 'btn-primary' : 'btn-secondary'}`}
          style={{
            background: activeTab === 'users' ? 'var(--brand-maroon)' : '#ffffff',
            borderColor: activeTab === 'users' ? 'var(--brand-maroon)' : '#e5e7eb',
            color: activeTab === 'users' ? '#ffffff' : '#4b5563'
          }}
        >
          <Users size={15} />
          Team &amp; Roles
        </button>
      </div>

      {/* Tab 1: Approvals Queue */}
      {activeTab === 'approvals' && (
        <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {pendingApprovals.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '3rem 1rem' }}>
              <CheckCircle size={36} color="#059669" style={{ margin: '0 auto 0.75rem auto' }} />
              <h3 style={{ fontSize: '1.15rem', color: '#111827' }}>Nothing Waiting for Review</h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                All submitted reports and letters have been reviewed.
              </p>
            </div>
          ) : (
            pendingApprovals.map((appr, idx) => (
              <div 
                key={idx}
                className="card"
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '1rem',
                  borderLeft: '4px solid #f59e0b'
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
                    <span className="badge badge-warning">Waiting for Review</span>
                    <span className="badge badge-info">{appr.category}</span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{appr.eventId}</span>
                  </div>
                  <h3 style={{ fontSize: '1.1rem', color: '#111827', fontWeight: 700 }}>
                    {appr.docName}: {appr.eventTitle}
                  </h3>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.3rem' }}>
                    Sent by: <strong>{appr.coordinator}</strong> • Date: {appr.generatedAt}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <button 
                    onClick={() => onApproveDocument(appr.eventId, appr.docKey, 'Rejected')}
                    className="btn btn-danger btn-sm"
                  >
                    <XCircle size={15} />
                    Reject
                  </button>

                  <button 
                    onClick={() => onApproveDocument(appr.eventId, appr.docKey, 'Revision Requested')}
                    className="btn btn-secondary btn-sm"
                  >
                    Ask for Changes
                  </button>

                  <button 
                    onClick={() => onApproveDocument(appr.eventId, appr.docKey, 'Approved')}
                    className="btn btn-success btn-sm"
                  >
                    <CheckCircle size={15} />
                    Approve
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab 2: Department Statistics */}
      {activeTab === 'statistics' && (
        <div className="animate-fade-in grid-2">
          <div className="card">
            <h3 style={{ fontSize: '1.05rem', marginBottom: '1rem', color: 'var(--brand-maroon)' }}>
              Activities by Category
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {totalEvents === 0 ? (
                <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', padding: '1rem 0' }}>
                  No activities available
                </div>
              ) : (
                Object.entries(categoriesCount).map(([cat, count]) => {
                  const pct = Math.round((count / totalEvents) * 100);
                  return (
                    <div key={cat}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '0.3rem' }}>
                        <span style={{ fontWeight: 600, color: '#111827' }}>{cat}</span>
                        <span style={{ color: 'var(--text-muted)' }}>{count} ({pct}%)</span>
                      </div>
                      <div style={{ height: '8px', background: '#f1f5f9', borderRadius: '4px', overflow: 'hidden' }}>
                        <div style={{ width: `${pct}%`, height: '100%', background: 'var(--brand-maroon)' }} />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="card">
            <h3 style={{ fontSize: '1.05rem', marginBottom: '1rem', color: 'var(--brand-maroon)' }}>
              NBA / NAAC Readiness Summary
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.85rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: '#111827', fontWeight: 500 }}>
                <span>Events mapped to PO / PSO</span>
                <strong>{eventsWithPoCount} / {totalEvents}</strong>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: '#111827', fontWeight: 500 }}>
                <span>Approved Attendance Sheets</span>
                <strong>{approvedAttendanceCount} / {totalEvents}</strong>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: '#111827', fontWeight: 500 }}>
                <span>Approved Activity Reports</span>
                <strong>{approvedReportCount} / {totalEvents}</strong>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: '#111827', fontWeight: 500 }}>
                <span>Total Verified Attendees</span>
                <strong>{totalBeneficiaries}</strong>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Activity History */}
      {activeTab === 'audit' && (
        <div className="animate-fade-in card">
          <h3 style={{ fontSize: '1.1rem', marginBottom: '1rem', color: '#111827' }}>
            Activity History
          </h3>
          <div className="table-responsive">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Person</th>
                  <th>Role</th>
                  <th>Action</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {auditLogs.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                      No activity history recorded yet.
                    </td>
                  </tr>
                ) : (
                  auditLogs.map(log => (
                    <tr key={log.id}>
                      <td style={{ fontSize: '0.785rem', color: 'var(--text-muted)' }}>{log.timestamp}</td>
                      <td style={{ fontWeight: 600, color: '#111827' }}>{log.user}</td>
                      <td>
                        <span className="badge badge-neutral" style={{ fontSize: '0.7rem' }}>{log.role}</span>
                      </td>
                      <td>
                        <span className="badge badge-info" style={{ fontSize: '0.7rem' }}>{log.action}</span>
                      </td>
                      <td style={{ fontSize: '0.85rem', color: '#374151' }}>{log.details}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 4: Team & Roles */}
      {activeTab === 'users' && (
        <div className="animate-fade-in card">
          <h3 style={{ fontSize: '1.1rem', marginBottom: '1rem', color: '#111827' }}>
            Team Members &amp; Roles
          </h3>
          <div className="table-responsive">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Role</th>
                  <th>Title</th>
                  <th>Email</th>
                  <th>What They Can Do</th>
                </tr>
              </thead>
              <tbody>
                {users.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                      No registered users found.
                    </td>
                  </tr>
                ) : (
                  users.map(u => (
                    <tr key={u.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                          {u.avatar ? (
                            <img src={u.avatar} alt={u.name} style={{ width: '32px', height: '32px', borderRadius: '50%', objectFit: 'cover' }} />
                          ) : (
                            <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'var(--brand-maroon)', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.78rem', fontWeight: 700 }}>
                              {(u.name || 'U').charAt(0).toUpperCase()}
                            </div>
                          )}
                          <span style={{ fontWeight: 600, color: '#111827' }}>{u.name}</span>
                        </div>
                      </td>
                      <td>
                        <span className={`badge ${
                          u.role === 'Admin' ? 'badge-warning' :
                          u.role === 'Activity Coordinator' ? 'badge-info' : 'badge-maroon'
                        }`}>
                          {u.role}
                        </span>
                      </td>
                      <td style={{ color: 'var(--text-muted)' }}>{u.designation}</td>
                      <td style={{ fontFamily: 'monospace', fontSize: '0.8rem', color: '#374151' }}>{u.email}</td>
                      <td style={{ fontSize: '0.785rem', color: '#4b5563' }}>
                        {u.role === 'Admin' ? 'Approve documents, view reports, manage department' :
                         u.role === 'Activity Coordinator' ? 'Track activities, send reminders, view reports' :
                         'Add events, create documents, send for review'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
export default AdminMonitoring;
