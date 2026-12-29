import React, { useMemo, useState } from 'react';
import { Plus, Users as UsersIcon, UserCheck, UserX } from 'lucide-react';
import { useAppData } from '../hooks/useAppData.js';
import { USER_ROLES } from '../utils/constants.js';
import KpiCard from '../components/common/KpiCard.jsx';
import Button from '../components/common/Button.jsx';
import SearchBar from '../components/common/SearchBar.jsx';
import Dropdown from '../components/common/Dropdown.jsx';
import Modal from '../components/common/Modal.jsx';
import Input from '../components/common/Input.jsx';
import UserTable from '../components/tables/UserTable.jsx';

const emptyUser = {
  name: '',
  email: '',
  role: 'Analyst',
  department: 'Plant Operations',
  status: 'active',
};

export default function Users() {
  const { users, globalSearch, addUser, updateUser, toggleUserStatus, deleteUser, addToast } = useAppData();

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyUser);
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const query = (search || globalSearch).trim().toLowerCase();

  const filtered = useMemo(() => {
    return users.filter((u) => {
      const matchesRole = roleFilter === 'all' || u.role === roleFilter;
      const matchesSearch =
        !query ||
        u.name.toLowerCase().includes(query) ||
        u.email.toLowerCase().includes(query) ||
        u.role.toLowerCase().includes(query);
      return matchesRole && matchesSearch;
    });
  }, [users, roleFilter, query]);

  const activeCount = users.filter((u) => u.status === 'active').length;
  const inactiveCount = users.filter((u) => u.status !== 'active').length;

  function openAdd() {
    setEditing(null);
    setForm(emptyUser);
    setError('');
    setModalOpen(true);
  }

  function openEdit(user) {
    setEditing(user);
    setForm({
      name: user.name,
      email: user.email,
      role: user.role,
      department: user.department || '',
      status: user.status,
    });
    setError('');
    setModalOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim()) {
      setError('Full name and email address are required.');
      return;
    }

    try {
      if (editing) {
        await updateUser(editing.id, { ...form, name: form.name.trim(), email: form.email.trim() });
      } else {
        await addUser({ ...form, name: form.name.trim(), email: form.email.trim() });
      }
      setModalOpen(false);
    } catch (err) {
      setError(err?.message || 'Failed to save user.');
    }
  }

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h2 className="page-header__title">User Management</h2>
          <p className="page-header__subtitle">
            Manage team accounts, roles, and monitoring access permissions
          </p>
        </div>
        <Button onClick={openAdd}>
          <Plus size={15} />
          Add User
        </Button>
      </div>

      <div className="grid-kpi-3">
        <KpiCard label="Total Users" value={users.length} icon={UsersIcon} accent="cyan" />
        <KpiCard label="Active Users" value={activeCount} icon={UserCheck} accent="green" />
        <KpiCard label="Inactive Users" value={inactiveCount} icon={UserX} accent="warning" />
      </div>

      <div className="card card--overflow-hidden">
        <div className="filter-bar">
          <SearchBar
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search users by name, email, or role..."
          />
          <Dropdown
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            options={[
              { value: 'all', label: 'All Roles' },
              ...USER_ROLES.map((r) => ({ value: r, label: r })),
            ]}
            className="filter-bar__select"
          />
        </div>

        <UserTable
          users={filtered}
          onEdit={openEdit}
          onToggleStatus={(u) => toggleUserStatus(u.id)}
          onDelete={(u) => setDeleteTarget(u)}
        />
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit User — ${editing.name}` : 'Add New User'}
        subtitle="Changes persist immediately to SQLite via FastAPI."
      >
        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {error && <div className="form-alert form-alert--error">{error}</div>}
          <Input
            id="u-name"
            label="Full Name"
            placeholder="e.g. Priya Sharma"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
          />
          <Input
            id="u-email"
            type="email"
            label="Email Address"
            placeholder="priya@iot.com"
            value={form.email}
            onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
          />
          <div className="form-grid-2">
            <Dropdown
              id="u-role"
              label="Role"
              value={form.role}
              options={USER_ROLES}
              onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
            />
            <Dropdown
              id="u-status"
              label="Status"
              value={form.status}
              options={[
                { value: 'active', label: 'Active' },
                { value: 'inactive', label: 'Inactive' },
              ]}
              onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
            />
          </div>
          <Input
            id="u-dept"
            label="Department"
            placeholder="e.g. Telemetry Analytics"
            value={form.department}
            onChange={(e) => setForm((f) => ({ ...f, department: e.target.value }))}
          />

          <div className="modal__actions">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">{editing ? 'Save Changes' : 'Add User'}</Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Remove User"
        size="sm"
      >
        <p style={{ fontSize: 13, color: '#CBD5E1' }}>
          Remove <strong className="text-primary">{deleteTarget?.name}</strong> from the mock user
          directory?
        </p>
        <div className="modal__actions">
          <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={async () => {
              try {
                await deleteUser(deleteTarget.id);
                setDeleteTarget(null);
              } catch (err) {
                addToast(err?.message || 'Unable to delete user', 'error');
                setDeleteTarget(null);
              }
            }}
          >
            Delete
          </Button>
        </div>
      </Modal>
    </div>
  );
}
