import React, { useState, useEffect, useCallback } from 'react';
import { Navbar } from './components/Navbar';
import { NotificationDrawer } from './components/NotificationDrawer';
import { Dashboard } from './components/Dashboard';
import { EventForm } from './components/EventForm';
import { DocumentCentre } from './components/DocumentCentre';
import { Tracker } from './components/Tracker';
import { AdminMonitoring } from './components/AdminMonitoring';
import { Archive } from './components/Archive';
import { Login } from './components/Login';
import { CollegeHeader } from './components/CollegeHeader';
import { EventRegistration } from './components/EventRegistration';
import { getEventRegistrationUrl } from './utils/qrHelper';
import { eventsService } from './services/eventsService';
import { authService } from './services/authService';
import { notificationsService } from './services/notificationsService';
import { auditService } from './services/auditService';
import { isSupabaseConfigured } from './lib/supabase';

function canRoleAccessTab(role, tab) {
  if (tab === 'admin') return role === 'Admin';
  if (tab === 'tracker') return role === 'Activity Coordinator' || role === 'Admin';
  if (tab === 'create-event') return role === 'Faculty Coordinator' || role === 'Admin';
  return ['dashboard', 'documents', 'archive'].includes(tab);
}

export function App() {
  const [users, setUsers] = useState([]);
  const [isCheckingSession, setIsCheckingSession] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);

  const [events, setEvents] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);

  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedEventId, setSelectedEventId] = useState('');
  const [selectedDocType, setSelectedDocType] = useState('flyer');
  const [editingEvent, setEditingEvent] = useState(null);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);
  const [backendError, setBackendError] = useState('');
  const [isLoadingData, setIsLoadingData] = useState(false);

  const showToast = useCallback((msg) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  }, []);

  const resetAuthenticatedState = useCallback(() => {
    setIsAuthenticated(false);
    setCurrentUser(null);
    setEvents([]);
    setNotifications([]);
    setAuditLogs([]);
    setUsers([]);
    setSelectedEventId('');
    setEditingEvent(null);
    setActiveTab('dashboard');
    setIsNotifOpen(false);
  }, []);

  // Verify real Supabase session on startup and subscribe to auth state changes
  useEffect(() => {
    let active = true;

    async function initAuthSession() {
      if (!isSupabaseConfigured) {
        if (active) {
          resetAuthenticatedState();
          setIsCheckingSession(false);
        }
        return;
      }

      try {
        const session = await authService.getCurrentSession();
        if (session?.user?.id) {
          const profile = await authService.fetchProfile(session.user.id);
          if (active && profile) {
            setCurrentUser(profile);
            setIsAuthenticated(true);
            setActiveTab(profile.role === 'Activity Coordinator' ? 'tracker' : 'dashboard');
          } else if (active) {
            await authService.signOut();
            resetAuthenticatedState();
          }
        } else if (active) {
          resetAuthenticatedState();
        }
      } catch {
        if (active) {
          resetAuthenticatedState();
        }
      } finally {
        if (active) {
          setIsCheckingSession(false);
        }
      }
    }

    initAuthSession();

    const unsubscribe = authService.onAuthStateChange((event, session, profile) => {
      if (!active) return;
      if (session && profile) {
        setCurrentUser(profile);
        setIsAuthenticated(true);
        if (event === 'SIGNED_IN') {
          setActiveTab(profile.role === 'Activity Coordinator' ? 'tracker' : 'dashboard');
        }
      } else if (event === 'SIGNED_OUT' || !session) {
        resetAuthenticatedState();
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [resetAuthenticatedState]);

  // Load real database records strictly when authenticated
  const loadRemoteData = useCallback(async () => {
    if (!isAuthenticated || !currentUser?.id) return;

    if (!isSupabaseConfigured) {
      setBackendError('Backend service is unavailable. Database connection is not configured.');
      setEvents([]);
      setNotifications([]);
      setAuditLogs([]);
      setUsers([]);
      return;
    }

    setIsLoadingData(true);
    setBackendError('');

    try {
      const [fetchedEvents, fetchedNotifs] = await Promise.all([
        eventsService.fetchEvents(),
        notificationsService.fetchNotifications(currentUser.id, currentUser.role)
      ]);

      const safeEvents = fetchedEvents || [];
      setEvents(safeEvents);
      setSelectedEventId((prev) => {
        if (prev && safeEvents.some((e) => e.id === prev)) return prev;
        return safeEvents[0]?.id || '';
      });
      setNotifications(fetchedNotifs || []);

      if (currentUser.role === 'Admin' || currentUser.role === 'Activity Coordinator') {
        try {
          const logs = await auditService.fetchAuditLogs();
          setAuditLogs(logs || []);
        } catch {
          setAuditLogs([]);
        }
      } else {
        setAuditLogs([]);
      }

      if (currentUser.role === 'Admin') {
        try {
          const profilesList = await authService.fetchAllProfiles();
          setUsers(profilesList || []);
        } catch {
          setUsers([]);
        }
      } else {
        setUsers([]);
      }
    } catch (err) {
      setBackendError(err?.message || 'Unable to load records from the database.');
      setEvents([]);
      setNotifications([]);
      setAuditLogs([]);
    } finally {
      setIsLoadingData(false);
    }
  }, [isAuthenticated, currentUser?.id, currentUser?.role]);

  useEffect(() => {
    if (isAuthenticated && currentUser?.id) {
      loadRemoteData();
    }
  }, [isAuthenticated, currentUser?.id, loadRemoteData]);

  // Protected view enforcement based on verified backend role
  useEffect(() => {
    if (!isAuthenticated || !currentUser) return;
    if (!canRoleAccessTab(currentUser.role, activeTab)) {
      setActiveTab(currentUser.role === 'Activity Coordinator' ? 'tracker' : 'dashboard');
    }
  }, [isAuthenticated, currentUser, activeTab]);

  const handleLogin = (user) => {
    if (!user?.id || !user?.role) return;
    setCurrentUser(user);
    setIsAuthenticated(true);
    setBackendError('');
    setActiveTab(user.role === 'Activity Coordinator' ? 'tracker' : 'dashboard');

    auditService
      .logAction({
        userId: user.id,
        user: user.name,
        role: user.role,
        action: 'Logged In',
        details: `${user.name} logged into the ${user.role} dashboard.`
      })
      .catch(() => {});

    showToast(`Welcome, ${user.name}!`);
  };

  const handleLogout = async () => {
    try {
      await authService.signOut();
    } catch {
      // Clear local session state even if network signOut encounters an error
    }
    resetAuthenticatedState();
    showToast('You have logged out.');
  };

  // Event & Document Handlers (with client + backend authorization checks)
  const handleSaveEvent = async (newEvent) => {
    if (!currentUser || (currentUser.role !== 'Faculty Coordinator' && currentUser.role !== 'Admin')) {
      showToast('Permission denied: Only Faculty Coordinators or Admin can add events.');
      return;
    }

    try {
      const savedEvent = await eventsService.createEvent(newEvent, currentUser);
      const finalRegUrl = savedEvent.registrationUrl || getEventRegistrationUrl(savedEvent);
      const persistedEvent = {
        ...newEvent,
        ...savedEvent,
        registrationUrl: finalRegUrl
      };

      setEvents((prev) => [persistedEvent, ...prev]);
      setSelectedEventId(persistedEvent.id);
      setSelectedDocType('flyer');
      setEditingEvent(null);

      await Promise.allSettled([
        auditService.logAction({
          userId: currentUser.id,
          user: currentUser.name,
          role: currentUser.role,
          action: 'Added Event',
          entityType: 'event',
          entityId: persistedEvent.dbId || persistedEvent.id,
          details: `Added "${persistedEvent.title}" and created 5 document templates.`
        }),
        notificationsService.createNotification({
          targetRole: 'Activity Coordinator',
          title: 'New Activity Added',
          message: `${currentUser.name} added "${persistedEvent.title}". The documents are ready to edit.`,
          type: 'info',
          eventId: persistedEvent.dbId
        })
      ]);

      showToast(`Activity saved! 5 document templates are ready for "${persistedEvent.title}".`);
      setActiveTab('documents');
      loadRemoteData();
    } catch (err) {
      showToast(err?.message || 'Could not save activity. Please try again.');
    }
  };

  const handleUpdateEvent = async (updatedEvent) => {
    if (!currentUser || (currentUser.role !== 'Faculty Coordinator' && currentUser.role !== 'Admin')) {
      showToast('Permission denied: You are not authorized to edit this activity.');
      return;
    }

    const mergedEvent = {
      ...updatedEvent,
      registrationUrl: updatedEvent.registrationUrl || getEventRegistrationUrl(updatedEvent)
    };

    try {
      await eventsService.updateEvent(mergedEvent);
      setEvents((prev) => prev.map((ev) => (ev.id === mergedEvent.id ? mergedEvent : ev)));
      setSelectedEventId(mergedEvent.id);
      setEditingEvent(null);

      await auditService
        .logAction({
          userId: currentUser.id,
          user: currentUser.name,
          role: currentUser.role,
          action: 'Updated Event',
          entityType: 'event',
          entityId: mergedEvent.dbId || mergedEvent.id,
          details: `Updated details for "${mergedEvent.title}" (${mergedEvent.id}).`
        })
        .catch(() => {});

      showToast(`Updated "${mergedEvent.title}"!`);
      setActiveTab('documents');
    } catch (err) {
      showToast(err?.message || 'Could not update activity. Please try again.');
    }
  };

  const handleUpdateEventStatus = async (eventId, newStatus) => {
    if (!currentUser || (currentUser.role !== 'Activity Coordinator' && currentUser.role !== 'Admin')) {
      showToast('Permission denied: Only Activity Coordinators or Admin can update activity status.');
      return;
    }

    try {
      await eventsService.updateEventStatus(eventId, newStatus);
      setEvents((prev) => prev.map((evt) => (evt.id === eventId ? { ...evt, status: newStatus } : evt)));

      await auditService
        .logAction({
          userId: currentUser.id,
          user: currentUser.name,
          role: currentUser.role,
          action: 'Updated Status',
          entityType: 'event',
          entityId: eventId,
          details: `Changed status of ${eventId} to ${newStatus}.`
        })
        .catch(() => {});

      showToast(`Activity status updated to ${newStatus}.`);
    } catch (err) {
      showToast(err?.message || 'Could not update status. Please try again.');
    }
  };

  const handleStartEditEvent = (evt) => {
    if (!currentUser || (currentUser.role !== 'Faculty Coordinator' && currentUser.role !== 'Admin')) {
      showToast('Permission denied: You cannot edit activity details.');
      return;
    }
    setEditingEvent(evt);
    setActiveTab('create-event');
  };

  const handleTabNavigate = (tab) => {
    if (!currentUser || !canRoleAccessTab(currentUser.role, tab)) {
      showToast('Permission denied: You do not have access to this section.');
      return;
    }
    if (tab === 'create-event') {
      setEditingEvent(null);
    }
    setActiveTab(tab);
  };

  const handleSelectEvent = (eventId) => {
    setSelectedEventId(eventId);
    setSelectedDocType('flyer');
    setActiveTab('documents');
  };

  const handleSelectEventAndDoc = (eventId, docType) => {
    setSelectedEventId(eventId);
    setSelectedDocType(docType || 'flyer');
    setActiveTab('documents');
  };

  const handleSendReminder = async (evt) => {
    if (!currentUser || (currentUser.role !== 'Activity Coordinator' && currentUser.role !== 'Admin')) {
      showToast('Permission denied: Only Activity Coordinators or Admin can send reminders.');
      return;
    }

    try {
      await notificationsService.createNotification({
        recipientId: evt.facultyCoordinatorId || null,
        targetRole: 'Faculty Coordinator',
        title: 'Reminder: Activity Report Needed',
        message: `Please submit the final Activity Report for "${evt.title}".`,
        type: 'warning',
        eventId: evt.dbId
      });

      await auditService
        .logAction({
          userId: currentUser.id,
          user: currentUser.name,
          role: currentUser.role,
          action: 'Sent Reminder',
          entityType: 'notification',
          entityId: evt.dbId || evt.id,
          details: `Sent a reminder to ${evt.facultyCoordinator} for ${evt.id} report.`
        })
        .catch(() => {});

      showToast(`Reminder sent to ${evt.facultyCoordinator}.`);
    } catch (err) {
      showToast(err?.message || 'Could not send reminder.');
    }
  };

  const handleApproveDocument = async (eventId, docKey, decision) => {
    if (!currentUser) return;

    const isAdminDecision = ['Approved', 'Rejected', 'Revision Requested'].includes(decision);
    if (isAdminDecision && currentUser.role !== 'Admin') {
      showToast('Permission denied: Only Admin / HOD can approve, reject, or request changes.');
      return;
    }
    if (!isAdminDecision && currentUser.role !== 'Faculty Coordinator' && currentUser.role !== 'Admin') {
      showToast('Permission denied: You cannot submit documents for review.');
      return;
    }

    try {
      await eventsService.updateDocumentStatus(eventId, docKey, decision, currentUser.id);

      setEvents((prev) =>
        prev.map((evt) => {
          if (evt.id !== eventId) return evt;
          const updatedDocs = {
            ...evt.documents,
            [docKey]: {
              ...evt.documents[docKey],
              generated: true,
              status: decision
            }
          };

          const allApproved = Object.values(updatedDocs).every((d) => d.status === 'Approved');
          let nextEventStatus = evt.status;
          if (allApproved) {
            nextEventStatus = 'Completed';
          } else if (decision === 'Pending Review' || decision === 'Submitted') {
            nextEventStatus = 'In Review';
          } else if (decision === 'Revision Requested' || decision === 'Rejected') {
            nextEventStatus = evt.status === 'Completed' ? 'In Review' : evt.status;
          }

          return {
            ...evt,
            documents: updatedDocs,
            status: nextEventStatus
          };
        })
      );

      const actionLabel =
        decision === 'Approved' ? 'Approved Document' :
        decision === 'Rejected' ? 'Rejected Document' :
        decision === 'Pending Review' || decision === 'Submitted' ? 'Sent for Review' :
        'Changes Needed';

      await auditService
        .logAction({
          userId: currentUser.id,
          user: currentUser.name,
          role: currentUser.role,
          action: actionLabel,
          entityType: 'document',
          entityId: eventId,
          details: `${actionLabel}: ${docKey} for ${eventId}.`
        })
        .catch(() => {});

      const toastText =
        decision === 'Approved' ? 'Document approved!' :
        decision === 'Rejected' ? 'Document rejected.' :
        decision === 'Pending Review' ? 'Document sent for review.' :
        decision === 'Submitted' ? 'Document uploaded and saved.' :
        'Sent back for changes.';
      showToast(toastText);
    } catch (err) {
      showToast(err?.message || 'Could not update document status. Please try again.');
    }
  };

  const handleMarkAllNotificationsRead = async () => {
    if (!currentUser) return;
    try {
      await notificationsService.markAllRead(currentUser.id, currentUser.role);
      setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
    } catch (err) {
      showToast(err?.message || 'Could not update notifications.');
    }
  };

  const pendingApprovalsCount = events.reduce((count, evt) => {
    const pendingInEvt = Object.values(evt.documents || {}).filter(
      (d) => d.status === 'Pending Review' || d.status === 'In Review' || d.status === 'Submitted'
    ).length;
    return count + pendingInEvt;
  }, 0);

  // Public QR Event Registration route (explicitly scoped & sanitized)
  const registrationMatch =
    typeof window !== 'undefined'
      ? window.location.pathname.match(/^\/register\/event\/([^/]+)\/?$/i)
      : null;

  if (registrationMatch) {
    const routeEventId = decodeURIComponent(registrationMatch[1]);
    return <EventRegistration eventId={routeEventId} />;
  }

  // Wait for Supabase Auth session check before rendering Login or Protected UI
  if (isCheckingSession) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--bg-app)' }}>
        <CollegeHeader variant="app" className="no-print" />
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: '0.95rem', fontWeight: 600 }}>
          Verifying session...
        </div>
      </div>
    );
  }

  // Protected route gate: unauthenticated requests render Login only
  if (!isAuthenticated || !currentUser) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
        {toastMessage && (
          <div style={{
            position: 'fixed',
            bottom: '24px',
            right: '24px',
            background: '#ffffff',
            color: 'var(--text-main)',
            padding: '0.85rem 1.4rem',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--brand-maroon)',
            boxShadow: '0 10px 25px rgba(0, 0, 0, 0.1)',
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            gap: '0.6rem',
            fontSize: '0.875rem',
            fontWeight: 600,
            animation: 'fadeIn 0.25s ease'
          }}>
            <span style={{ color: 'var(--success)', fontWeight: 800 }}>✓</span> {toastMessage}
          </div>
        )}
        <Login onLogin={handleLogin} />
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {toastMessage && (
        <div style={{
          position: 'fixed',
          bottom: '24px',
          right: '24px',
          background: '#ffffff',
          color: '#111827',
          padding: '0.85rem 1.4rem',
          borderRadius: 'var(--radius-md)',
          border: '1px solid var(--brand-maroon)',
          boxShadow: '0 10px 25px rgba(0, 0, 0, 0.1)',
          zIndex: 9999,
          display: 'flex',
          alignItems: 'center',
          gap: '0.6rem',
          fontSize: '0.875rem',
          fontWeight: 600,
          animation: 'fadeIn 0.25s ease'
        }}>
          <span style={{ color: '#059669', fontWeight: 800 }}>✓</span> {toastMessage}
        </div>
      )}

      <CollegeHeader variant="app" className="no-print" />

      <Navbar
        activeTab={activeTab}
        setActiveTab={handleTabNavigate}
        currentUser={currentUser}
        unreadCount={notifications.filter((n) => n.unread).length}
        onOpenNotifications={() => setIsNotifOpen(true)}
        onLogout={handleLogout}
        isSupabaseConfigured={isSupabaseConfigured}
      />

      <NotificationDrawer
        isOpen={isNotifOpen}
        onClose={() => setIsNotifOpen(false)}
        notifications={notifications}
        onMarkAllRead={handleMarkAllNotificationsRead}
        onSelectEvent={handleSelectEvent}
      />

      {isLoadingData && (
        <div style={{
          background: 'var(--brand-maroon-light)',
          borderBottom: '1px solid var(--brand-maroon-border)',
          padding: '0.35rem 1.5rem',
          fontSize: '0.75rem',
          color: 'var(--brand-maroon)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '0.5rem',
          fontWeight: 600
        }}>
          <span style={{ display: 'inline-block', width: '8px', height: '8px', borderRadius: '50%', background: 'var(--brand-maroon)' }} />
          Loading latest events and documents...
        </div>
      )}

      {backendError && (
        <div className="no-print" style={{
          background: 'var(--danger-bg)',
          borderBottom: '1px solid var(--danger-border)',
          padding: '0.65rem 1.5rem',
          fontSize: '0.825rem',
          color: 'var(--danger-text)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '0.75rem',
          fontWeight: 600
        }}>
          <span>{backendError}</span>
          <button type="button" onClick={loadRemoteData} className="btn btn-secondary btn-sm">
            Retry
          </button>
        </div>
      )}

      <main className="app-container" style={{ flex: 1 }}>
        {activeTab === 'dashboard' && (
          <Dashboard
            currentUser={currentUser}
            events={events}
            onNavigate={handleTabNavigate}
            onSelectEvent={handleSelectEvent}
            onEditEvent={handleStartEditEvent}
            pendingApprovalsCount={pendingApprovalsCount}
          />
        )}

        {activeTab === 'create-event' && (currentUser.role === 'Faculty Coordinator' || currentUser.role === 'Admin') && (
          <EventForm
            key={editingEvent?.id || 'new-event'}
            currentUser={currentUser}
            editingEvent={editingEvent}
            onSaveEvent={handleSaveEvent}
            onUpdateEvent={handleUpdateEvent}
            onCancel={() => {
              setEditingEvent(null);
              setActiveTab('dashboard');
            }}
          />
        )}

        {activeTab === 'documents' && (
          <DocumentCentre
            events={events}
            selectedEventId={selectedEventId}
            setSelectedEventId={setSelectedEventId}
            activeDocType={selectedDocType}
            setActiveDocType={setSelectedDocType}
            currentUser={currentUser}
            onUpdateEventDocStatus={handleApproveDocument}
            onEditEvent={handleStartEditEvent}
          />
        )}

        {activeTab === 'tracker' && (currentUser.role === 'Activity Coordinator' || currentUser.role === 'Admin') && (
          <Tracker
            events={events}
            onSelectEvent={handleSelectEvent}
            onSendReminder={handleSendReminder}
            onUpdateEventStatus={handleUpdateEventStatus}
            currentUser={currentUser}
          />
        )}

        {activeTab === 'admin' && currentUser.role === 'Admin' && (
          <AdminMonitoring
            events={events}
            auditLogs={auditLogs}
            users={users}
            onApproveDocument={handleApproveDocument}
            currentUser={currentUser}
          />
        )}

        {activeTab === 'archive' && (
          <Archive
            events={events}
            onSelectEventAndDoc={handleSelectEventAndDoc}
          />
        )}
      </main>

      <footer className="no-print" style={{
        borderTop: '1px solid var(--border-subtle)',
        padding: '1.25rem 1.5rem',
        textAlign: 'center',
        fontSize: '0.8rem',
        color: 'var(--text-muted)',
        background: '#ffffff'
      }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
          <div>
            <strong>EVENTRA</strong> • College Event &amp; Document Management System
          </div>
          <div>
            Department of Computer Engineering • NBA &amp; NAAC Ready
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
