import React, { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { useAppData } from '../hooks/useAppData.js';
import { exportToCsv } from '../utils/formatDate.js';
import SearchBar from '../components/common/SearchBar.jsx';
import Dropdown from '../components/common/Dropdown.jsx';
import Badge from '../components/common/Badge.jsx';
import Button from '../components/common/Button.jsx';

const MODULES = ['All Modules', 'Sensors', 'Alerts', 'Users', 'Reports', 'Settings', 'Auth'];

export default function AuditLogs() {
  const { auditLogs, globalSearch, addToast } = useAppData();

  const [search, setSearch] = useState('');
  const [moduleFilter, setModuleFilter] = useState('All Modules');
  const [rangeFilter, setRangeFilter] = useState('7d');
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const query = (search || globalSearch).trim().toLowerCase();

  const filtered = useMemo(() => {
    return auditLogs.filter((log) => {
      const matchesModule = moduleFilter === 'All Modules' || log.module === moduleFilter;
      const matchesSearch =
        !query ||
        log.user.toLowerCase().includes(query) ||
        log.action.toLowerCase().includes(query) ||
        log.details.toLowerCase().includes(query) ||
        log.module.toLowerCase().includes(query);
      return matchesModule && matchesSearch;
    });
  }, [auditLogs, moduleFilter, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pagedLogs = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h2 className="page-header__title">Audit Logs</h2>
          <p className="page-header__subtitle">
            Track all user activities, threshold updates, and system events
          </p>
        </div>
        <Button
          variant="secondary"
          onClick={() => {
            exportToCsv('audit-logs.csv', filtered);
            addToast('Audit logs exported as CSV');
          }}
        >
          <Download size={15} />
          Export CSV
        </Button>
      </div>

      <div className="card card--overflow-hidden">
        <div className="filter-bar">
          <SearchBar
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by user, action, or details..."
          />
          <div className="filter-bar__controls">
            <Dropdown
              value={moduleFilter}
              onChange={(e) => {
                setModuleFilter(e.target.value);
                setPage(1);
              }}
              options={MODULES}
              className="filter-bar__select"
            />
            <Dropdown
              value={rangeFilter}
              onChange={(e) => setRangeFilter(e.target.value)}
              options={[
                { value: '24h', label: 'Last 24 Hours' },
                { value: '7d', label: 'Last 7 Days' },
                { value: '30d', label: 'Last 30 Days' },
              ]}
              className="filter-bar__select"
            />
          </div>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Time</th>
                <th>User</th>
                <th>Action</th>
                <th>Module</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {pagedLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="data-table__empty">
                    No audit log entries match your filter.
                  </td>
                </tr>
              ) : (
                pagedLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="text-secondary" style={{ fontSize: 12 }}>
                      {log.time}
                    </td>
                    <td className="text-cyan font-semibold">{log.user}</td>
                    <td className="text-primary">{log.action}</td>
                    <td>
                      <Badge variant="default">{log.module}</Badge>
                    </td>
                    <td className="data-table__wrap" style={{ fontSize: 12 }}>
                      {log.details}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="pagination">
          <span>
            Showing {pagedLogs.length} of {filtered.length} entries
          </span>
          <div className="pagination__controls">
            <Button
              size="sm"
              variant="secondary"
              disabled={currentPage <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              Prev
            </Button>
            <span className="text-primary">
              Page {currentPage} / {totalPages}
            </span>
            <Button
              size="sm"
              variant="secondary"
              disabled={currentPage >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
