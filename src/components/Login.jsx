import React, { useState } from 'react';
import {
  Lock,
  Mail,
  Eye,
  EyeOff,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  GraduationCap,
  UserPlus,
  LogIn
} from 'lucide-react';
import { authService } from '../services/authService';
import { isSupabaseConfigured } from '../lib/supabase';
import { CollegeHeader } from './CollegeHeader';

export function Login({ onLogin }) {
  const [authMode, setAuthMode] = useState('signin'); // 'signin' or 'register'
  const [selectedRole, setSelectedRole] = useState('Faculty Coordinator');

  // Sign In State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Register State
  const [regFullName, setRegFullName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [regDesignation, setRegDesignation] = useState('Assistant Professor');
  const [regDepartment, setRegDepartment] = useState('Computer Engineering');

  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const coordinatorRoles = ['Faculty Coordinator', 'Activity Coordinator', 'Admin'];

  const handleSignIn = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!isSupabaseConfigured) {
      setError('Authentication service is unavailable. Backend database is not configured.');
      return;
    }

    setIsLoading(true);
    try {
      const { profile } = await authService.signIn(email, password);
      if (profile.role !== selectedRole) {
        await authService.signOut();
        setIsLoading(false);
        setError(`Your verified account role is "${profile.role}". Please select the matching role tab above.`);
        return;
      }

      setIsLoading(false);
      onLogin(profile);
    } catch (err) {
      setIsLoading(false);
      const msg = (err?.message || '').toLowerCase();
      if (msg.includes('invalid login credentials')) {
        setError('Invalid college email address or password.');
      } else if (msg.includes('email not confirmed')) {
        setError('Please confirm your email address before logging in.');
      } else {
        setError(err?.message || 'Could not log in right now. Please try again.');
      }
    }
  };

  const handleResetPassword = async () => {
    setError('');
    setSuccessMsg('');
    if (!isSupabaseConfigured) {
      setError('Authentication service is unavailable.');
      return;
    }
    if (!email.trim()) {
      setError('Enter your college email address above to receive a password reset link.');
      return;
    }

    setIsLoading(true);
    try {
      await authService.resetPassword(email);
      setSuccessMsg('If an account exists for this email, a password reset link has been sent.');
    } catch (err) {
      setError(err?.message || 'Could not send password reset email.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!isSupabaseConfigured) {
      setError('Registration service is unavailable. Backend database is not configured.');
      return;
    }

    if (regPassword !== regConfirmPassword) {
      setError('Passwords do not match. Please enter them again.');
      return;
    }
    if (regPassword.length < 6) {
      setError('Please enter a password with at least 6 characters.');
      return;
    }

    setIsLoading(true);
    try {
      const { user, profile, requiresEmailConfirmation } = await authService.signUp(
        regEmail,
        regPassword,
        {
          fullName: regFullName,
          department: regDepartment,
          designation: regDesignation
        }
      );

      setIsLoading(false);
      if (requiresEmailConfirmation) {
        setSuccessMsg('Account created! Please check your college email to confirm your account before logging in.');
      } else {
        setSuccessMsg(`Account created for ${profile?.name || regFullName}. Please log in.`);
      }
      setEmail(user?.email || regEmail);
      setPassword('');
      setRegPassword('');
      setRegConfirmPassword('');
      setSelectedRole('Faculty Coordinator');
      setAuthMode('signin');
    } catch (err) {
      setIsLoading(false);
      setError(err?.message || 'Could not create account. Please try again.');
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      background: 'var(--bg-app)'
    }}>
      <CollegeHeader variant="app" className="no-print" />
      <div style={{
        flex: 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '2rem 1.25rem'
      }}>
        <div style={{
          width: '100%',
          maxWidth: '520px',
          background: '#ffffff',
          border: '1px solid var(--border-subtle)',
          borderRadius: 'var(--radius-lg)',
          boxShadow: '0 4px 20px -2px rgba(0, 0, 0, 0.08), 0 2px 6px -1px rgba(0, 0, 0, 0.04)',
          overflow: 'hidden'
        }}>
          {/* Institutional Header Banner */}
          <div style={{
            background: 'linear-gradient(135deg, var(--brand-maroon) 0%, var(--brand-maroon-dark) 100%)',
            padding: '2rem 2rem 1.75rem 2rem',
            color: '#ffffff',
            textAlign: 'center',
            position: 'relative'
          }}>
            <div style={{
              width: '54px',
              height: '54px',
              borderRadius: '12px',
              background: 'rgba(255, 255, 255, 0.15)',
              backdropFilter: 'blur(8px)',
              border: '1px solid rgba(255, 255, 255, 0.3)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 0.85rem auto',
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)'
            }}>
              <GraduationCap size={30} color="#ffffff" />
            </div>

            <h1 style={{
              fontSize: '1.65rem',
              fontWeight: 800,
              letterSpacing: '-0.02em',
              color: '#ffffff',
              marginBottom: '0.25rem'
            }}>
              EVENTRA
            </h1>

            <div style={{
              fontSize: '0.8125rem',
              fontWeight: 500,
              color: 'rgba(255, 255, 255, 0.9)',
              letterSpacing: '0.01em'
            }}>
              College Event &amp; Document Management System
            </div>

            <div style={{
              marginTop: '0.65rem',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              fontSize: '0.72rem',
              background: 'rgba(0, 0, 0, 0.2)',
              padding: '0.2rem 0.65rem',
              borderRadius: '9999px',
              border: '1px solid rgba(255, 255, 255, 0.2)'
            }}>
              <span>Department of Computer Engineering</span>
              <span>•</span>
              <span style={{ color: 'var(--brand-mustard)', fontWeight: 600 }}>NBA &amp; NAAC Ready</span>
            </div>
          </div>

          <div style={{ padding: '1.75rem 2rem 2rem 2rem' }}>
            {!isSupabaseConfigured && (
              <div style={{
                padding: '0.75rem 0.9rem',
                background: 'var(--warning-bg)',
                border: '1px solid #fde68a',
                borderRadius: '6px',
                color: '#92400e',
                fontSize: '0.8125rem',
                marginBottom: '1.25rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}>
                <AlertCircle size={16} style={{ flexShrink: 0 }} />
                <div>Backend database connection is not configured. Sign-in is currently unavailable.</div>
              </div>
            )}

            {/* Mode Switcher Tabs */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '0.5rem',
              background: '#f1f5f9',
              padding: '0.3rem',
              borderRadius: '8px',
              marginBottom: '1.5rem'
            }}>
              <button
                type="button"
                onClick={() => { setAuthMode('signin'); setError(''); }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.4rem',
                  padding: '0.55rem',
                  fontSize: '0.875rem',
                  fontWeight: 600,
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  background: authMode === 'signin' ? '#ffffff' : 'transparent',
                  color: authMode === 'signin' ? 'var(--brand-maroon)' : '#64748b',
                  boxShadow: authMode === 'signin' ? '0 1px 3px rgba(0, 0, 0, 0.08)' : 'none',
                  transition: 'all 0.15s ease'
                }}
              >
                <LogIn size={15} />
                Log In
              </button>

              <button
                type="button"
                onClick={() => { setAuthMode('register'); setError(''); }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.4rem',
                  padding: '0.55rem',
                  fontSize: '0.875rem',
                  fontWeight: 600,
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  background: authMode === 'register' ? '#ffffff' : 'transparent',
                  color: authMode === 'register' ? 'var(--brand-maroon)' : '#64748b',
                  boxShadow: authMode === 'register' ? '0 1px 3px rgba(0, 0, 0, 0.08)' : 'none',
                  transition: 'all 0.15s ease'
                }}
              >
                <UserPlus size={15} />
                Create Account
              </button>
            </div>

            {authMode === 'signin' && (
              <div style={{ marginBottom: '1.25rem' }}>
                <label className="form-label" style={{ marginBottom: '0.5rem' }}>
                  Select Your Role:
                </label>
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, 1fr)',
                  gap: '0.5rem'
                }}>
                  {coordinatorRoles.map((roleKey) => {
                    const isSelected = selectedRole === roleKey;
                    return (
                      <button
                        key={roleKey}
                        type="button"
                        onClick={() => setSelectedRole(roleKey)}
                        style={{
                          padding: '0.65rem 0.5rem',
                          borderRadius: '8px',
                          border: `1.5px solid ${isSelected ? 'var(--brand-maroon)' : '#e2e8f0'}`,
                          background: isSelected ? 'var(--brand-maroon-light)' : '#ffffff',
                          color: isSelected ? 'var(--brand-maroon)' : '#475569',
                          fontSize: '0.785rem',
                          fontWeight: isSelected ? 700 : 500,
                          cursor: 'pointer',
                          textAlign: 'center',
                          lineHeight: 1.25,
                          transition: 'all 0.15s ease'
                        }}
                      >
                        {roleKey === 'Faculty Coordinator' ? 'Faculty' :
                         roleKey === 'Activity Coordinator' ? 'Activity' : 'HOD / Admin'}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {error && (
              <div style={{
                padding: '0.75rem 0.9rem',
                background: 'var(--danger-bg)',
                border: '1px solid var(--danger-border)',
                borderRadius: '6px',
                color: 'var(--danger-text)',
                fontSize: '0.8125rem',
                marginBottom: '1.25rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}>
                <AlertCircle size={16} style={{ flexShrink: 0 }} />
                <div>{error}</div>
              </div>
            )}

            {successMsg && (
              <div style={{
                padding: '0.75rem 0.9rem',
                background: 'var(--success-bg)',
                border: '1px solid var(--success-border)',
                borderRadius: '6px',
                color: 'var(--success-text)',
                fontSize: '0.8125rem',
                marginBottom: '1.25rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}>
                <CheckCircle2 size={16} style={{ flexShrink: 0 }} />
                <div>{successMsg}</div>
              </div>
            )}

            {authMode === 'signin' && (
              <form onSubmit={handleSignIn} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div>
                  <label className="form-label">College Email Address</label>
                  <div style={{ position: 'relative' }}>
                    <Mail size={16} color="#94a3b8" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
                    <input
                      type="email"
                      required
                      autoComplete="email"
                      placeholder="name@jspmrscoe.edu.in"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="form-input"
                      style={{ paddingLeft: '38px' }}
                    />
                  </div>
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                    <label className="form-label" style={{ marginBottom: 0 }}>Password</label>
                    <button
                      type="button"
                      onClick={handleResetPassword}
                      disabled={isLoading || !isSupabaseConfigured}
                      style={{
                        background: 'none',
                        border: 'none',
                        padding: 0,
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        color: 'var(--brand-maroon)',
                        cursor: 'pointer'
                      }}
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div style={{ position: 'relative' }}>
                    <Lock size={16} color="#94a3b8" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="form-input"
                      style={{ paddingLeft: '38px', paddingRight: '38px' }}
                    />
                    <button
                      type="button"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      onClick={() => setShowPassword(!showPassword)}
                      style={{
                        position: 'absolute',
                        right: '10px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        color: '#94a3b8'
                      }}
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isLoading || !isSupabaseConfigured}
                  className="btn btn-primary btn-lg"
                  style={{ width: '100%', marginTop: '0.5rem' }}
                >
                  {isLoading ? 'Logging in...' : `Log In as ${selectedRole}`}
                  {!isLoading && <ArrowRight size={16} />}
                </button>
              </form>
            )}

            {authMode === 'register' && (
              <form onSubmit={handleRegister} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div style={{
                  fontSize: '0.78rem',
                  color: 'var(--text-muted)',
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: '6px',
                  padding: '0.6rem 0.75rem'
                }}>
                  New self-registered accounts are created as <strong>Faculty Coordinator</strong>. Contact your HOD / Admin for Activity Coordinator or Admin access.
                </div>

                <div>
                  <label className="form-label">Full Name</label>
                  <input
                    type="text"
                    required
                    placeholder="Prof. Full Name"
                    value={regFullName}
                    onChange={(e) => setRegFullName(e.target.value)}
                    className="form-input"
                  />
                </div>

                <div>
                  <label className="form-label">College Email Address</label>
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="name@jspmrscoe.edu.in"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    className="form-input"
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <div>
                    <label className="form-label">Password</label>
                    <input
                      type="password"
                      required
                      autoComplete="new-password"
                      placeholder="Min 6 characters"
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      className="form-input"
                    />
                  </div>
                  <div>
                    <label className="form-label">Confirm Password</label>
                    <input
                      type="password"
                      required
                      autoComplete="new-password"
                      placeholder="Re-enter password"
                      value={regConfirmPassword}
                      onChange={(e) => setRegConfirmPassword(e.target.value)}
                      className="form-input"
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <div>
                    <label className="form-label">Designation</label>
                    <input
                      type="text"
                      value={regDesignation}
                      onChange={(e) => setRegDesignation(e.target.value)}
                      className="form-input"
                    />
                  </div>
                  <div>
                    <label className="form-label">Department</label>
                    <input
                      type="text"
                      value={regDepartment}
                      onChange={(e) => setRegDepartment(e.target.value)}
                      className="form-input"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isLoading || !isSupabaseConfigured}
                  className="btn btn-primary btn-lg"
                  style={{ width: '100%', marginTop: '0.5rem' }}
                >
                  {isLoading ? 'Creating Account...' : 'Create Faculty Account'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
export default Login;
