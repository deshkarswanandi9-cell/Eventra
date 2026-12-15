import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { uiRoleToDbRole } from './authService';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const notificationsService = {
  isConfigured: isSupabaseConfigured,

  async fetchNotifications(userId, userRole) {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error('Notifications service is unavailable.');
    }

    const dbRole = uiRoleToDbRole(userRole);
    let query = supabase
      .from('notifications')
      .select('*')
      .order('created_at', { ascending: false });

    if (userId && UUID_REGEX.test(userId)) {
      query = query.or(`recipient_id.eq.${userId},target_role.eq.${dbRole}`);
    } else {
      query = query.eq('target_role', dbRole);
    }

    const { data, error } = await query;
    if (error) throw error;

    return (data || []).map((n) => ({
      id: n.id,
      targetRole: n.target_role === 'admin' ? 'Admin' : n.target_role === 'activity_coordinator' ? 'Activity Coordinator' : 'Faculty Coordinator',
      recipient: n.recipient_id || 'Role Group',
      title: n.title || 'Notification',
      message: n.message,
      type: n.notification_type || 'info',
      timestamp: n.created_at ? new Date(n.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Recently',
      unread: !n.is_read,
      eventId: n.event_id
    }));
  },

  async markAllRead(userId, userRole) {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error('Notifications service is unavailable.');
    }

    const dbRole = uiRoleToDbRole(userRole);
    let query = supabase.from('notifications').update({ is_read: true });
    if (userId && UUID_REGEX.test(userId)) {
      query = query.or(`recipient_id.eq.${userId},target_role.eq.${dbRole}`);
    } else {
      query = query.eq('target_role', dbRole);
    }

    const { error } = await query;
    if (error) throw error;
  },

  async createNotification(notif) {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error('Notifications service is unavailable.');
    }

    const { error } = await supabase.from('notifications').insert({
      recipient_id: notif.recipientId && UUID_REGEX.test(notif.recipientId) ? notif.recipientId : null,
      title: notif.title,
      message: notif.message,
      notification_type: notif.type || 'info',
      target_role: uiRoleToDbRole(notif.targetRole),
      event_id: notif.eventId && UUID_REGEX.test(notif.eventId) ? notif.eventId : null,
      is_read: false
    });
    if (error) throw error;
  }
};
