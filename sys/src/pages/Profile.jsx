import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mail, Calendar, Building2, LogOut, KeyRound, Pencil } from 'lucide-react';
import { useAuth } from '../hooks/useAuth.js';
import { useAppData } from '../hooks/useAppData.js';
import { ROUTES } from '../utils/constants.js';
import Badge from '../components/common/Badge.jsx';
import Button from '../components/common/Button.jsx';
import Input from '../components/common/Input.jsx';

export default function Profile() {
  const navigate = useNavigate();
  const { user, updateProfile, changePassword, logout } = useAuth();
  const { addToast } = useAppData();

  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [department, setDepartment] = useState(user?.department || '');

  useEffect(() => {
    setName(user?.name || '');
    setEmail(user?.email || '');
    setDepartment(user?.department || '');
  }, [user?.name, user?.email, user?.department]);

  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [pwdError, setPwdError] = useState('');

  const initials = (user?.name || 'BP')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  async function handleSaveProfile(e) {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      addToast('Name and email cannot be empty', 'error');
      return;
    }
    try {
      await updateProfile({ name: name.trim(), email: email.trim(), department: department.trim() });
      addToast('Profile updated');
      setEditing(false);
    } catch (err) {
      addToast(err?.message || 'Failed to update profile', 'error');
    }
  }

  async function handlePasswordChange(e) {
    e.preventDefault();
    setPwdError('');
    if (!currentPwd || !newPwd || !confirmPwd) {
      setPwdError('All password fields are required.');
      return;
    }
    if (newPwd.length < 6) {
      setPwdError('New password must be at least 6 characters.');
      return;
    }
    if (newPwd !== confirmPwd) {
      setPwdError('New password and confirmation do not match.');
      return;
    }
    try {
      await changePassword({ currentPassword: currentPwd, newPassword: newPwd });
      setCurrentPwd('');
      setNewPwd('');
      setConfirmPwd('');
      addToast('Password changed successfully');
    } catch (err) {
      setPwdError(err?.message || 'Failed to update password.');
    }
  }

  async function handleLogout() {
    await logout();
    addToast('Signed out', 'info');
    navigate(ROUTES.LOGIN);
  }

  return (
    <div className="page-stack page-stack--narrow">
      <div>
        <h2 className="page-header__title">My Profile</h2>
        <p className="page-header__subtitle">Manage your account details and password</p>
      </div>

      <section className="card profile-banner">
        <div className="profile-banner__left">
          <div className="avatar avatar--lg">{initials}</div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <h3 className="page-header__title">{user?.name}</h3>
              <Badge variant="online">{user?.role}</Badge>
            </div>
            <div className="profile-banner__meta">
              <span className="profile-banner__meta-item">
                <Mail size={13} /> {user?.email}
              </span>
              <span className="profile-banner__meta-item">
                <Building2 size={13} /> {user?.department}
              </span>
              <span className="profile-banner__meta-item">
                <Calendar size={13} /> Member since {user?.memberSince}
              </span>
            </div>
          </div>
        </div>

        <div className="page-header__actions">
          <Button variant="secondary" onClick={() => setEditing((v) => !v)}>
            <Pencil size={14} />
            {editing ? 'Cancel' : 'Edit Profile'}
          </Button>
          <Button variant="danger" onClick={handleLogout}>
            <LogOut size={14} />
            Logout
          </Button>
        </div>
      </section>

      <div className="grid-2">
        <form
          onSubmit={handleSaveProfile}
          className="card card--padded"
          style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
        >
          <div className="card__header card__header--divider">
            <h3 className="card__title">Profile Information</h3>
          </div>
          <Input
            id="p-name"
            label="Full Name"
            value={name}
            disabled={!editing}
            onChange={(e) => setName(e.target.value)}
          />
          <Input
            id="p-email"
            type="email"
            label="Email Address"
            value={email}
            disabled={!editing}
            onChange={(e) => setEmail(e.target.value)}
          />
          <Input
            id="p-dept"
            label="Department"
            value={department}
            disabled={!editing}
            onChange={(e) => setDepartment(e.target.value)}
          />
          {editing && (
            <Button type="submit" fullWidth>
              Save Profile Changes
            </Button>
          )}
        </form>

        <form
          onSubmit={handlePasswordChange}
          className="card card--padded"
          style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
        >
          <div className="card__header card__header--divider">
            <div className="card__title-row">
              <KeyRound size={15} className="text-accent" />
              <h3 className="card__title">Change Password</h3>
            </div>
          </div>
          {pwdError && <div className="form-alert form-alert--error">{pwdError}</div>}
          <Input
            id="p-curr-pwd"
            type="password"
            label="Current Password"
            placeholder="Enter current password"
            value={currentPwd}
            onChange={(e) => setCurrentPwd(e.target.value)}
          />
          <Input
            id="p-new-pwd"
            type="password"
            label="New Password"
            placeholder="Minimum 6 characters"
            value={newPwd}
            onChange={(e) => setNewPwd(e.target.value)}
          />
          <Input
            id="p-confirm-pwd"
            type="password"
            label="Confirm New Password"
            placeholder="Re-enter new password"
            value={confirmPwd}
            onChange={(e) => setConfirmPwd(e.target.value)}
          />
          <Button type="submit" fullWidth>
            Update Password
          </Button>
        </form>
      </div>
    </div>
  );
}
