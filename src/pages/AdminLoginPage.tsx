import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, Lock, ArrowLeft } from 'lucide-react';
import {
  getAdminAuthStatus,
  loginAdminWithPassword,
  setupInitialAdminPassword,
} from '../services/adminAuthService';

interface AdminLoginPageProps {
  onSuccess: (token: string, envOverride: boolean) => void;
  onBack: () => void;
}

export const AdminLoginPage: React.FC<AdminLoginPageProps> = ({ onSuccess, onBack }) => {
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [configured, setConfigured] = useState(true);
  const [envOverride, setEnvOverride] = useState(false);

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getAdminAuthStatus()
      .then((status) => {
        if (!active) return;
        setConfigured(status.configured);
        setEnvOverride(status.envOverride);
      })
      .catch(() => {
        if (!active) return;
        setError('Unable to reach the admin authentication service.');
      })
      .finally(() => {
        if (active) setLoadingStatus(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!password) {
      setError('Please enter your password.');
      return;
    }

    if (!configured) {
      if (password.length < 4) {
        setError('Choose a password with at least 4 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const result = configured
        ? await loginAdminWithPassword(password)
        : await setupInitialAdminPassword(password);
      onSuccess(result.token, Boolean(result.envOverride ?? envOverride));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-14rem)] flex items-center justify-center px-4 py-14">
      <div className="w-full max-w-md space-y-5">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#54656F] hover:text-[#008069] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Stickers Hub
        </button>

        <div className="bg-white border border-[#E3E9E5] rounded-3xl p-8 space-y-6">
          <div className="space-y-2 text-center">
            <div className="w-12 h-12 rounded-2xl bg-[#E7F6F0] text-[#008069] mx-auto flex items-center justify-center">
              <Lock className="w-5 h-5" />
            </div>
            <h1 className="font-display font-bold text-2xl text-[#111B21]">
              {loadingStatus
                ? 'Admin Access'
                : configured
                ? 'Admin Login'
                : 'Set Admin Password'}
            </h1>
            <p className="text-sm text-[#54656F]">
              {configured
                ? 'Enter your admin password to manage stickers, categories, and uploads.'
                : 'First-time setup: choose your admin password. It is securely hashed on the server.'}
            </p>
          </div>

          {loadingStatus ? (
            <div className="h-28 flex items-center justify-center text-sm text-[#667781]">
              Checking security status...
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="admin-password" className="block text-xs font-semibold text-[#111B21] mb-1.5">
                  {configured ? 'Password' : 'New Admin Password'}
                </label>
                <div className="relative">
                  <input
                    id="admin-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={configured ? 'current-password' : 'new-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={configured ? 'Enter password' : 'Create password (4+ characters)'}
                    className="w-full h-11 pl-4 pr-11 bg-[#F6F8F7] border border-[#DCE4E0] rounded-xl text-sm text-[#111B21] focus:outline-none focus:border-[#008069] focus:bg-white transition-colors"
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 inline-flex items-center justify-center rounded-lg text-[#54656F] hover:text-[#111B21] hover:bg-[#EDF2EF]"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {!configured && (
                <div>
                  <label htmlFor="admin-password-confirm" className="block text-xs font-semibold text-[#111B21] mb-1.5">
                    Confirm Password
                  </label>
                  <input
                    id="admin-password-confirm"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className="w-full h-11 px-4 bg-[#F6F8F7] border border-[#DCE4E0] rounded-xl text-sm text-[#111B21] focus:outline-none focus:border-[#008069] focus:bg-white transition-colors"
                  />
                </div>
              )}

              {error && (
                <p role="alert" className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-11 bg-[#008069] hover:bg-[#016B58] text-white text-sm font-semibold rounded-xl transition-colors disabled:opacity-60"
              >
                {submitting
                  ? configured
                    ? 'Verifying...'
                    : 'Saving...'
                  : configured
                  ? 'Login'
                  : 'Save Password & Enter Dashboard'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
