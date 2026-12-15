import { supabase, isSupabaseConfigured } from '../lib/supabase';

export const dbRoleToUIRole = (dbRole) => {
  if (dbRole === 'admin') return 'Admin';
  if (dbRole === 'activity_coordinator') return 'Activity Coordinator';
  return 'Faculty Coordinator';
};

export const uiRoleToDbRole = (uiRole) => {
  if (uiRole === 'Admin') return 'admin';
  if (uiRole === 'Activity Coordinator') return 'activity_coordinator';
  return 'faculty_coordinator';
};

function clearLocalSessionCache() {
  try {
    const keysToRemove = [
      'eventra_auth',
      'eventra_user_id',
      'eventra_users',
      'eventra_events',
      'eventra_notifications',
      'eventra_audit',
      'eventra_attendance_records',
      'eventra_registrations'
    ];
    keysToRemove.forEach((key) => {
      localStorage.removeItem(key);
    });
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.clear();
    }
  } catch {
    // Ignore storage access restrictions
  }
}

export const authService = {
  isConfigured: isSupabaseConfigured,

  async signIn(email, password) {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error('Authentication service is unavailable. Please configure backend connection.');
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password: password
    });

    if (error) {
      throw error;
    }

    if (!data?.user?.id) {
      throw new Error('Unable to verify authenticated user session.');
    }

    // Fetch authoritative role and profile from database (never trust client metadata alone)
    const profile = await this.fetchProfile(data.user.id);
    if (!profile) {
      await supabase.auth.signOut();
      throw new Error('Your account profile could not be verified. Contact the department administrator.');
    }

    return {
      user: data.user,
      profile
    };
  },

  async signUp(email, password, { fullName, name, department = 'Computer Engineering', designation = 'Assistant Professor' }) {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error('Registration service is unavailable. Please configure backend connection.');
    }

    const resolvedName = (fullName || name || email.split('@')[0]).trim();
    if (!resolvedName) {
      throw new Error('Full name is required.');
    }

    // Always self-register with least-privileged Faculty Coordinator role;
    // elevated roles (Admin / Activity Coordinator) must be granted server-side.
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          full_name: resolvedName,
          role: 'faculty_coordinator',
          department: department.trim() || 'Computer Engineering',
          designation: designation.trim() || 'Assistant Professor'
        }
      }
    });

    if (error) {
      throw error;
    }

    let profile = null;
    if (data.user?.id && data.session) {
      profile = await this.fetchProfile(data.user.id);
    }

    return {
      user: data.user,
      requiresEmailConfirmation: !data.session,
      profile
    };
  },

  async resetPassword(email) {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error('Authentication service is unavailable.');
    }
    const cleanEmail = (email || '').trim();
    if (!cleanEmail) {
      throw new Error('Please enter your college email address first.');
    }
    const redirectTo = typeof window !== 'undefined' ? window.location.origin : undefined;
    const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, { redirectTo });
    if (error) {
      throw error;
    }
  },

  async signOut() {
    clearLocalSessionCache();
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.auth.signOut();
      if (error) {
        throw error;
      }
    }
  },

  async fetchProfile(userId) {
    if (!isSupabaseConfigured || !supabase || !userId) return null;

    const { data, error } = await supabase
      .from('profiles')
      .select('id, full_name, email, role, department, designation, avatar_url, phone')
      .eq('id', userId)
      .single();

    if (error || !data) {
      return null;
    }

    return {
      id: data.id,
      name: data.full_name,
      email: data.email,
      role: dbRoleToUIRole(data.role),
      department: data.department,
      designation: data.designation || 'Faculty',
      avatar: data.avatar_url || null,
      phone: data.phone || ''
    };
  },

  async fetchAllProfiles() {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error('Backend service is unavailable.');
    }

    const { data, error } = await supabase
      .from('profiles')
      .select('id, full_name, email, role, department, designation, avatar_url')
      .order('full_name', { ascending: true });

    if (error) throw error;

    return (data || []).map((p) => ({
      id: p.id,
      name: p.full_name,
      email: p.email,
      role: dbRoleToUIRole(p.role),
      department: p.department,
      designation: p.designation || 'Faculty',
      avatar: p.avatar_url || null
    }));
  },

  async getCurrentSession() {
    if (!isSupabaseConfigured || !supabase) return null;
    const { data, error } = await supabase.auth.getSession();
    if (error) throw error;
    return data?.session || null;
  },

  onAuthStateChange(callback) {
    if (!isSupabaseConfigured || !supabase) return () => {};
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (session?.user?.id) {
        const profile = await this.fetchProfile(session.user.id);
        if (profile) {
          callback(event, session, profile);
        } else {
          callback('SIGNED_OUT', null, null);
        }
      } else {
        callback(event, null, null);
      }
    });
    return () => subscription.unsubscribe();
  }
};
