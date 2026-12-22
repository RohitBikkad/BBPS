import React, { useState } from 'react';
import { CheckCircle2, LockKeyhole, Save, UserRound, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../api/client';

interface ProfileModalProps {
  onClose: () => void;
}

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

  const handleProfileSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSavingProfile(true);
    setProfileMessage('');
    setProfileError('');
    try {
      await updateProfile({ fullName: fullName.trim(), mobileNumber: mobileNumber.trim() || undefined });
      setProfileMessage('Your profile has been updated.');
    } catch (error: any) {
      setProfileError(error.response?.data?.message || 'Could not update your profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setPasswordMessage('');
    setPasswordError('');
    if (newPassword !== confirmPassword) {
      setPasswordError('New password and confirmation do not match.');
      return;
    }

    setSavingPassword(true);
    try {
      const response = await api.post('/auth/change-password', { currentPassword, newPassword });
      setPasswordMessage(response.data.message || 'Password changed. Please sign in again.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      window.setTimeout(() => {
        onClose();
        logout();
      }, 1500);
    } catch (error: any) {
      setPasswordError(error.response?.data?.message || 'Could not change your password.');
    } finally {
      setSavingPassword(false);
    }
  };

  const messageClass = 'mt-3 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-800';

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-modal-title"
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-slate-100 bg-white p-5 shadow-2xl sm:p-7"
      >
        <div className="mb-6 flex items-start justify-between">
          <div>
            <h2 id="profile-modal-title" className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <UserRound className="h-5 w-5 text-emerald-600" />
              My Profile
            </h2>
            <p className="mt-1 text-xs text-slate-500">Update your contact details and manage your password.</p>
          </div>
          <button onClick={onClose} type="button" aria-label="Close profile" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <form onSubmit={handleProfileSubmit} className="space-y-3">
            <h3 className="text-sm font-bold text-slate-800">Profile details</h3>
            <label className="block text-xs font-semibold text-slate-600">
              Full name
              <input
                required
                maxLength={150}
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-normal text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-100"
              />
            </label>
            <label className="block text-xs font-semibold text-slate-600">
              Mobile number
              <input
                maxLength={30}
                type="tel"
                value={mobileNumber}
                onChange={(event) => setMobileNumber(event.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-normal text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-100"
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <div className="min-w-0">
                <span className="text-xs font-semibold text-slate-600">Employee ID</span>
                <p className="mt-1 truncate rounded-xl bg-slate-50 px-3 py-2.5 text-sm text-slate-500">{user?.employeeId}</p>
              </div>
              <div className="min-w-0">
                <span className="text-xs font-semibold text-slate-600">Email</span>
                <p className="mt-1 truncate rounded-xl bg-slate-50 px-3 py-2.5 text-sm text-slate-500">{user?.email}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="min-w-0">
                <span className="text-xs font-semibold text-slate-600">Role</span>
                <p className="mt-1 truncate rounded-xl bg-slate-50 px-3 py-2.5 text-sm text-slate-500">{user?.role?.replace('ROLE_', '')}</p>
              </div>
              <div className="min-w-0">
                <span className="text-xs font-semibold text-slate-600">Department</span>
                <p className="mt-1 truncate rounded-xl bg-slate-50 px-3 py-2.5 text-sm text-slate-500">{user?.department || '—'}</p>
              </div>
            </div>
            {profileMessage && <p role="status" className={messageClass}><CheckCircle2 className="h-4 w-4 shrink-0" />{profileMessage}</p>}
            {profileError && <p role="alert" className="mt-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">{profileError}</p>}
            <button
              type="submit"
              disabled={savingProfile}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              {savingProfile ? 'Saving…' : 'Save profile'}
            </button>
            <p className="text-[11px] leading-relaxed text-slate-400">Role, department, and employment details are managed by the school administrator.</p>
          </form>

          <form onSubmit={handlePasswordSubmit} className="space-y-3">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-800">
              <LockKeyhole className="h-4 w-4 text-emerald-600" />
              Change password
            </h3>
            <label className="block text-xs font-semibold text-slate-600">
              Current password
              <input
                required
                type="password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-normal text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-100"
              />
            </label>
            <label className="block text-xs font-semibold text-slate-600">
              New password
              <input
                required
                minLength={6}
                type="password"
                autoComplete="new-password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-normal text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-100"
              />
            </label>
            <label className="block text-xs font-semibold text-slate-600">
              Confirm new password
              <input
                required
                minLength={6}
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-normal text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-100"
              />
            </label>
            {passwordMessage && <p role="status" className={messageClass}><CheckCircle2 className="h-4 w-4 shrink-0" />{passwordMessage}</p>}
            {passwordError && <p role="alert" className="mt-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">{passwordError}</p>}
            <button
              type="submit"
              disabled={savingPassword}
              className="w-full rounded-xl bg-slate-800 px-4 py-2.5 text-sm font-bold text-white hover:bg-slate-900 disabled:opacity-60"
            >
              {savingPassword ? 'Updating…' : 'Change password'}
            </button>
          </form>
        </div>
      </section>
    </div>
  );
};
