import React from 'react';
import { Pencil, UserX, UserCheck, Trash2 } from 'lucide-react';
import Badge from '../common/Badge.jsx';

export default function UserTable({ users = [], onEdit, onToggleStatus, onDelete }) {
  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th>Name</th>
            <th>Email</th>
            <th>Role</th>
            <th>Status</th>
            <th>Last Login</th>
            <th className="data-table__right">Actions</th>
          </tr>
        </thead>
        <tbody>
          {users.length === 0 ? (
            <tr>
              <td colSpan={6} className="data-table__empty">
                No users found.
              </td>
            </tr>
          ) : (
            users.map((user) => {
              const initials = user.name
                .split(' ')
                .map((p) => p[0])
                .join('')
                .slice(0, 2)
                .toUpperCase();
              return (
                <tr key={user.id}>
                  <td>
                    <div className="user-cell">
                      <span className="avatar avatar--sm">{initials}</span>
                      <div>
                        <div className="user-cell__name">{user.name}</div>
                        <div className="user-cell__dept">{user.department}</div>
                      </div>
                    </div>
                  </td>
                  <td>{user.email}</td>
                  <td>
                    <Badge variant="info">{user.role}</Badge>
                  </td>
                  <td>
                    <Badge variant={user.status} dot>
                      {user.status}
                    </Badge>
                  </td>
                  <td className="text-secondary" style={{ fontSize: 12 }}>
                    {user.lastLogin}
                  </td>
                  <td>
                    <div className="data-table__actions">
                      {onEdit && (
                        <button
                          type="button"
                          onClick={() => onEdit(user)}
                          title="Edit user"
                          className="icon-action icon-action--warning"
                        >
                          <Pencil size={14} />
                        </button>
                      )}
                      {onToggleStatus && (
                        <button
                          type="button"
                          onClick={() => onToggleStatus(user)}
                          title={user.status === 'active' ? 'Deactivate user' : 'Activate user'}
                          className={`icon-action ${
                            user.status === 'active' ? 'icon-action--warning' : 'icon-action--green'
                          }`}
                        >
                          {user.status === 'active' ? <UserX size={14} /> : <UserCheck size={14} />}
                        </button>
                      )}
                      {onDelete && (
                        <button
                          type="button"
                          onClick={() => onDelete(user)}
                          title="Delete user"
                          className="icon-action icon-action--danger"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}
