import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, Shield, Mail, User as UserIcon, Save } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext.tsx';
import { getApiErrorMessage } from '../services/api.ts';
import { formatShortDate } from '../utils/formatters.ts';

export default function Profile() {
  const { user, updateProfile, logout } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name || '');
  const [profileImage, setProfileImage] = useState(user?.profileImage || '');
  const [saving, setSaving] = useState(false);

  if (!user) return null;

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      toast.error('Name must be at least 2 characters.');
      return;
    }
    setSaving(true);
    try {
      await updateProfile({ name: name.trim(), profileImage: profileImage.trim() });
      toast.success('Profile updated.');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update profile.'));
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    toast.success('Logged out of KATA');
    navigate('/');
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-slate-800 bg-[#0D1426] p-6 sm:p-8 shadow-2xl">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6 border-b border-slate-800 pb-6">
          <div className="flex items-center gap-4">
            {user.profileImage ? (
              <img
                src={user.profileImage}
                alt={user.name}
                className="h-16 w-16 rounded-2xl object-cover border border-slate-700"
              />
            ) : (
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-violet-600 text-2xl font-extrabold text-white">
                {user.name?.charAt(0).toUpperCase() || 'K'}
              </div>
            )}
            <div>
              <h1 className="text-2xl font-extrabold text-white">{user.name}</h1>
              <p className="text-sm text-slate-400">{user.email}</p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <span className="rounded-lg bg-blue-500/15 px-2.5 py-0.5 text-xs font-semibold text-blue-300 border border-blue-500/30">
                  Role: {user.role}
                </span>
                <span className="rounded-lg bg-violet-500/15 px-2.5 py-0.5 text-xs font-semibold text-violet-300 border border-violet-500/30">
                  Provider: {user.authProvider}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-sm font-semibold text-rose-300 hover:bg-rose-500/20 transition self-start"
          >
            <LogOut className="h-4 w-4" />
            Logout
          </button>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
            <p className="flex items-center gap-1.5 text-xs text-slate-400">
              <Mail className="h-3.5 w-3.5 text-blue-400" /> Email
            </p>
            <p className="mt-1 text-sm font-semibold text-white truncate">{user.email}</p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
            <p className="flex items-center gap-1.5 text-xs text-slate-400">
              <Shield className="h-3.5 w-3.5 text-violet-400" /> Auth Method
            </p>
            <p className="mt-1 text-sm font-semibold text-white">{user.authProvider}</p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
            <p className="flex items-center gap-1.5 text-xs text-slate-400">
              <UserIcon className="h-3.5 w-3.5 text-emerald-400" /> Member Since
            </p>
            <p className="mt-1 text-sm font-semibold text-white">{formatShortDate(user.createdAt)}</p>
          </div>
        </div>

        <form onSubmit={handleSave} className="mt-8 space-y-4">
          <h2 className="text-lg font-bold text-white">Account Settings</h2>
          <div>
            <label htmlFor="profile-name" className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
              Full Name
            </label>
            <input
              id="profile-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white"
            />
          </div>
          <div>
            <label htmlFor="profile-avatar" className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
              Profile Image URL
            </label>
            <input
              id="profile-avatar"
              type="url"
              value={profileImage}
              onChange={(e) => setProfileImage(e.target.value)}
              placeholder="https://..."
              className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white placeholder-slate-500"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:from-blue-500 hover:to-violet-500 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </div>
    </div>
  );
}
