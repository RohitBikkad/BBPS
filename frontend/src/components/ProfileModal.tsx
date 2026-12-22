import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  LoaderCircle,
  LockKeyhole,
  Save,
  UserRound,
  X,
} from 'lucide-react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import api from '../api/client';

interface ProfileModalProps {
  onClose: () => void;
}

interface PasswordFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: 'current-password' | 'new-password';
  visible: boolean;
  onToggleVisibility: () => void;
  invalid?: boolean;
  describedBy?: string;
  minLength?: number;
}

const PasswordField: React.FC<PasswordFieldProps> = ({
  id,
  label,
  value,
  onChange,
  autoComplete,
  visible,
  onToggleVisibility,
  invalid = false,
  describedBy,
  minLength,
}) => (
  <div>
    <label htmlFor={id} className="mb-2 block text-sm font-medium text-slate-700">
      {label}
    </label>
    <div className="relative">
      <input
        id={id}
        required
        minLength={minLength}
        type={visible ? 'text' : 'password'}
        autoComplete={autoComplete}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={invalid}
        aria-describedby={describedBy}
        className={`min-h-12 w-full rounded-xl border bg-white px-3.5 pr-14 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100 ${
          invalid ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-100' : 'border-slate-200'
        }`}
      />
      <button
        type="button"
        onClick={onToggleVisibility}
        aria-label={`${visible ? 'Hide' : 'Show'} ${label.toLowerCase()}`}
        aria-pressed={visible}
        className="absolute right-1 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-1"
      >
        {visible ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
      </button>
    </div>
  </div>
);

const getApiErrorMessage = (error: unknown, fallback: string) => {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message || fallback;
  }
  return fallback;
};

export const ProfileModal: React.FC<ProfileModalProps> = ({ onClose }) => {
  const { user, updateProfile, logout } = useAuth();
  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [mobileNumber, setMobileNumber] = useState(user?.mobileNumber ?? '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [profileMessage, setProfileMessage] = useState('');
  const [passwordMessage, setPasswordMessage] = useState('');
  const [profileError, setProfileError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [visiblePasswords, setVisiblePasswords] = useState({
    current: false,
    new: false,
    confirm: false,
  });
  const dialogRef = useRef<HTMLElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current();
        return;
      }

      if (event.key !== 'Tab' || !dialogRef.current) return;
      const focusableElements = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not(:disabled), input:not(:disabled), [href], [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((element) => element.getClientRects().length > 0);
      if (!focusableElements.length) return;

      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];
      if (event.shiftKey && document.activeElement === firstElement) {
        event.preventDefault();
        lastElement.focus();
      } else if (!event.shiftKey && document.activeElement === lastElement) {
        event.preventDefault();
        firstElement.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
      if (previousFocus?.isConnected) previousFocus.focus();
    };
  }, []);

  const hasProfileChanges =
    fullName.trim() !== (user?.fullName ?? '') || mobileNumber.trim() !== (user?.mobileNumber ?? '');
  const confirmPasswordMismatch = Boolean(confirmPassword && newPassword !== confirmPassword);

  const handleProfileSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!hasProfileChanges) return;

    setSavingProfile(true);
    setProfileMessage('');
    setProfileError('');
    try {
      await updateProfile({ fullName: fullName.trim(), mobileNumber: mobileNumber.trim() || undefined });
      setProfileMessage('Your profile has been updated.');
    } catch (error: unknown) {
      setProfileError(getApiErrorMessage(error, 'Could not update your profile.'));
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPasswordMessage('');
    setPasswordError('');
    if (newPassword !== confirmPassword) {
      setPasswordError('New password and confirmation do not match.');
      return;
    }

    setSavingPassword(true);
    try {
      const response = await api.post<{ message?: string }>('/auth/change-password', {
        currentPassword,
        newPassword,
      });
      setPasswordMessage(response.data.message || 'Password changed successfully. You will be signed out shortly.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      window.setTimeout(() => {
        onCloseRef.current();
        logout();
      }, 1500);
    } catch (error: unknown) {
      setPasswordError(getApiErrorMessage(error, 'Could not change your password.'));
    } finally {
      setSavingPassword(false);
    }
  };

  const togglePasswordVisibility = (field: keyof typeof visiblePasswords) => {
    setVisiblePasswords((current) => ({ ...current, [field]: !current[field] }));
  };

  const fieldClassName =
    'min-h-12 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100';
  const readonlyFieldClassName =
    'min-h-12 w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-sm text-slate-700 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100';

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60 px-4 py-[max(1rem,env(safe-area-inset-top))] backdrop-blur-sm"
      style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}
    >
      <section
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-modal-title"
        aria-describedby="profile-modal-description"
        className="flex max-h-full w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
      >
        <header className="flex shrink-0 flex-col gap-3 border-b border-slate-100 px-5 py-5 sm:px-7 sm:py-6">
          <div className="flex items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <UserRound className="h-5 w-5" aria-hidden="true" />
              </span>
              <h2 id="profile-modal-title" className="text-lg font-bold leading-6 text-slate-900 sm:text-xl">
                My Profile
              </h2>
            </div>
            <button
              ref={closeButtonRef}
              onClick={onClose}
              type="button"
              aria-label="Close profile"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
          <p id="profile-modal-description" className="text-sm leading-5 text-slate-500">
            Manage your personal information, account security, and password.
          </p>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-6 sm:px-7">
          <form onSubmit={handleProfileSubmit} className="space-y-6">
            <section aria-labelledby="personal-information-heading">
              <div className="mb-4">
                <h3 id="personal-information-heading" className="text-base font-semibold text-slate-900">
                  Personal information
                </h3>
                <p className="mt-1 text-sm text-slate-500">Update the contact details associated with your account.</p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="profile-full-name" className="mb-2 block text-sm font-medium text-slate-700">
                    Full name
                  </label>
                  <input
                    id="profile-full-name"
                    required
                    maxLength={150}
                    autoComplete="name"
                    value={fullName}
                    onChange={(event) => {
                      setFullName(event.target.value);
                      setProfileMessage('');
                      setProfileError('');
                    }}
                    className={fieldClassName}
                  />
                </div>
                <div>
                  <label htmlFor="profile-mobile-number" className="mb-2 block text-sm font-medium text-slate-700">
                    Mobile number
                  </label>
                  <input
                    id="profile-mobile-number"
                    maxLength={30}
                    type="tel"
                    autoComplete="tel"
                    value={mobileNumber}
                    onChange={(event) => {
                      setMobileNumber(event.target.value);
                      setProfileMessage('');
                      setProfileError('');
                    }}
                    className={fieldClassName}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={savingProfile || !hasProfileChanges}
                aria-busy={savingProfile}
                className="mt-4 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white transition hover:bg-emerald-700 active:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-emerald-100 disabled:text-emerald-800 disabled:opacity-100 disabled:hover:bg-emerald-100 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-emerald-200 sm:w-auto"
              >
                {savingProfile ? (
                  <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Save className="h-4 w-4" aria-hidden="true" />
                )}
                {savingProfile ? 'Saving profile…' : 'Save profile'}
              </button>
              {profileMessage && (
                <p role="status" className="mt-3 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  {profileMessage}
                </p>
              )}
              {profileError && (
                <p role="alert" className="mt-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
                  {profileError}
                </p>
              )}
            </section>
          </form>

          <section aria-labelledby="employment-information-heading" className="mt-8 border-t border-slate-100 pt-6">
            <div className="mb-4">
              <h3 id="employment-information-heading" className="text-base font-semibold text-slate-900">
                Employment information
              </h3>
              <p className="mt-1 text-sm text-slate-500">These details are managed by your school administrator.</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="profile-employee-id" className="mb-2 block text-sm font-medium text-slate-700">
                  Employee ID
                </label>
                <input id="profile-employee-id" readOnly value={user?.employeeId ?? ''} className={readonlyFieldClassName} />
              </div>
              <div>
                <label htmlFor="profile-email" className="mb-2 block text-sm font-medium text-slate-700">
                  Email
                </label>
                <input id="profile-email" readOnly value={user?.email ?? ''} className={readonlyFieldClassName} />
              </div>
              <div>
                <label htmlFor="profile-role" className="mb-2 block text-sm font-medium text-slate-700">
                  Role
                </label>
                <input
                  id="profile-role"
                  readOnly
                  value={user?.role?.replace('ROLE_', '') ?? ''}
                  className={readonlyFieldClassName}
                />
              </div>
              <div>
                <label htmlFor="profile-department" className="mb-2 block text-sm font-medium text-slate-700">
                  Department
                </label>
                <input id="profile-department" readOnly value={user?.department ?? '—'} className={readonlyFieldClassName} />
              </div>
            </div>
          </section>

          <form onSubmit={handlePasswordSubmit} className="mt-8 border-t border-slate-100 pt-6">
            <section aria-labelledby="security-heading">
              <div className="mb-5 flex items-start gap-3">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                  <LockKeyhole className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h3 id="security-heading" className="text-base font-semibold text-slate-900">
                    Security
                  </h3>
                  <p className="mt-1 text-sm leading-5 text-slate-500">
                    Update your password to keep your account secure.
                  </p>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <PasswordField
                  id="current-password"
                  label="Current password"
                  value={currentPassword}
                  onChange={(value) => {
                    setCurrentPassword(value);
                    setPasswordError('');
                    setPasswordMessage('');
                  }}
                  autoComplete="current-password"
                  visible={visiblePasswords.current}
                  onToggleVisibility={() => togglePasswordVisibility('current')}
                />
                <div>
                  <PasswordField
                    id="new-password"
                    label="New password"
                    value={newPassword}
                    onChange={(value) => {
                      setNewPassword(value);
                      setPasswordError('');
                      setPasswordMessage('');
                    }}
                    autoComplete="new-password"
                    visible={visiblePasswords.new}
                    onToggleVisibility={() => togglePasswordVisibility('new')}
                    describedBy="new-password-requirement"
                    minLength={6}
                  />
                  <p id="new-password-requirement" className="mt-2 text-xs text-slate-500">
                    Use at least 6 characters.
                  </p>
                </div>
                <div className="sm:col-span-2">
                  <PasswordField
                    id="confirm-password"
                    label="Confirm new password"
                    value={confirmPassword}
                    onChange={(value) => {
                      setConfirmPassword(value);
                      setPasswordError('');
                      setPasswordMessage('');
                    }}
                    autoComplete="new-password"
                    visible={visiblePasswords.confirm}
                    onToggleVisibility={() => togglePasswordVisibility('confirm')}
                    invalid={confirmPasswordMismatch}
                    describedBy={confirmPasswordMismatch ? 'confirm-password-error' : undefined}
                    minLength={6}
                  />
                  {confirmPasswordMismatch && (
                    <p id="confirm-password-error" className="mt-2 text-sm text-rose-700">
                      Passwords do not match.
                    </p>
                  )}
                </div>
              </div>

              {passwordMessage && (
                <p role="status" className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  {passwordMessage}
                </p>
              )}
              {passwordError && (
                <p role="alert" className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
                  {passwordError}
                </p>
              )}

              <button
                type="submit"
                disabled={
                  savingPassword ||
                  !currentPassword ||
                  newPassword.length < 6 ||
                  !confirmPassword ||
                  confirmPasswordMismatch
                }
                aria-busy={savingPassword}
                className="mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 active:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-emerald-100"
              >
                {savingPassword && <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />}
                {savingPassword ? 'Updating password…' : 'Update password'}
              </button>
            </section>
          </form>
        </div>
      </section>
    </div>
  );
};
