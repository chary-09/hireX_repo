import React, { useMemo, useState } from 'react';
import { useAppData } from '../hooks/useAppData.js';
import SearchBar from '../components/common/SearchBar.jsx';
import Dropdown from '../components/common/Dropdown.jsx';
import Modal from '../components/common/Modal.jsx';
import Badge from '../components/common/Badge.jsx';
import Button from '../components/common/Button.jsx';
import AlertTable from '../components/tables/AlertTable.jsx';

export default function Alerts() {
  const { alerts, sensors, users, globalSearch, updateAlertStatus, assignAlert } = useAppData();

  const [tab, setTab] = useState('all');
  const [search, setSearch] = useState('');
  const [severityFilter, setSeverityFilter] = useState('all');
  const [sensorFilter, setSensorFilter] = useState('all');
  const [selectedAlert, setSelectedAlert] = useState(null);
  const [assignee, setAssignee] = useState('');

  const counts = useMemo(
    () => ({
      all: alerts.length,
      active: alerts.filter((a) => a.status === 'active').length,
      acknowledged: alerts.filter((a) => a.status === 'acknowledged').length,
      resolved: alerts.filter((a) => a.status === 'resolved').length,
    }),
    [alerts]
  );

  const query = (search || globalSearch).trim().toLowerCase();

  const filtered = useMemo(() => {
    return alerts.filter((a) => {
      const matchesTab = tab === 'all' || a.status === tab;
      const matchesSeverity = severityFilter === 'all' || a.severity === severityFilter;
      const matchesSensor = sensorFilter === 'all' || a.sensorId === sensorFilter;
      const matchesSearch =
        !query ||
        a.id.toLowerCase().includes(query) ||
        a.sensorId.toLowerCase().includes(query) ||
        a.issue.toLowerCase().includes(query) ||
        a.assignedTo.toLowerCase().includes(query);
      return matchesTab && matchesSeverity && matchesSensor && matchesSearch;
    });
  }, [alerts, tab, severityFilter, sensorFilter, query]);

  const activeModalAlert = selectedAlert
    ? alerts.find((a) => a.id === selectedAlert.id) || selectedAlert
    : null;

  function openDetail(alert) {
    setSelectedAlert(alert);
    setAssignee(alert.assignedTo || 'Unassigned');
  }

  return (
    <div className="page-stack">
      <div>
        <h2 className="page-header__title">Alerts &amp; Incidents</h2>
        <p className="page-header__subtitle">
          View, assign, acknowledge, and resolve detected sensor anomalies
        </p>
      </div>

      <div className="tab-pills">
        {[
          { key: 'all', label: `All (${counts.all})` },
          { key: 'active', label: `Active (${counts.active})` },
          { key: 'acknowledged', label: `Acknowledged (${counts.acknowledged})` },
          { key: 'resolved', label: `Resolved (${counts.resolved})` },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`tab-pill ${tab === t.key ? 'tab-pill--active' : ''}`.trim()}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="card card--overflow-hidden">
        <div className="filter-bar">
          <SearchBar
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search alerts by ID, sensor, or issue..."
          />
          <div className="filter-bar__controls">
            <Dropdown
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              options={[
                { value: 'all', label: 'All Severity' },
                { value: 'critical', label: 'Critical' },
                { value: 'high', label: 'High' },
                { value: 'medium', label: 'Medium' },
                { value: 'low', label: 'Low' },
              ]}
              className="filter-bar__select"
            />
            <Dropdown
              value={sensorFilter}
              onChange={(e) => setSensorFilter(e.target.value)}
              options={[
                { value: 'all', label: 'All Sensors' },
                ...sensors.map((s) => ({ value: s.id, label: s.id })),
              ]}
              className="filter-bar__select"
            />
          </div>
        </div>

        <AlertTable
          alerts={filtered}
          onSelect={openDetail}
          onAcknowledge={(a) => updateAlertStatus(a.id, 'acknowledged')}
          onResolve={(a) => updateAlertStatus(a.id, 'resolved')}
        />
      </div>

      <Modal
        isOpen={Boolean(activeModalAlert)}
        onClose={() => setSelectedAlert(null)}
        title={`Alert ${activeModalAlert?.id} — ${activeModalAlert?.sensorId}`}
        subtitle={`${activeModalAlert?.date} at ${activeModalAlert?.time}`}
      >
        {activeModalAlert && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', gap: 8 }}>
              <Badge variant={activeModalAlert.severity}>{activeModalAlert.severity}</Badge>
              <Badge variant={activeModalAlert.status} dot>
                {activeModalAlert.status}
              </Badge>
            </div>

            <div className="detail-box">
              <div className="font-semibold text-primary" style={{ fontSize: 14, marginBottom: 6 }}>
                {activeModalAlert.issue}
              </div>
              <p className="text-soft">{activeModalAlert.notes}</p>
              <div className="detail-box__stats">
                <div>
                  <span className="detail-box__stat-label">Reading</span>
                  <span className="detail-box__stat-val">{activeModalAlert.value}</span>
                </div>
                <div>
                  <span className="detail-box__stat-label">Threshold</span>
                  <span className="detail-box__stat-val text-warning">
                    {activeModalAlert.threshold}
                  </span>
                </div>
                <div>
                  <span className="detail-box__stat-label">Z-Score</span>
                  <span className="detail-box__stat-val text-critical">
                    {activeModalAlert.zScore}
                  </span>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10 }}>
              <div style={{ flex: 1 }}>
                <Dropdown
                  id="assign-user"
                  label="Assign To"
                  value={assignee}
                  onChange={(e) => setAssignee(e.target.value)}
                  options={[
                    { value: 'Unassigned', label: 'Unassigned' },
                    ...users.map((u) => ({ value: u.name, label: `${u.name} (${u.role})` })),
                  ]}
                />
              </div>
              <Button
                variant="secondary"
                onClick={() => assignAlert(activeModalAlert.id, assignee)}
              >
                Assign
              </Button>
            </div>

            <div className="modal__actions" style={{ marginTop: 4 }}>
              {activeModalAlert.status === 'active' && (
                <Button
                  variant="secondary"
                  onClick={() => updateAlertStatus(activeModalAlert.id, 'acknowledged')}
                >
                  Acknowledge
                </Button>
              )}
              {activeModalAlert.status !== 'resolved' && (
                <Button onClick={() => updateAlertStatus(activeModalAlert.id, 'resolved')}>
                  Mark Resolved
                </Button>
              )}
              <Button variant="outline" onClick={() => setSelectedAlert(null)}>
                Close
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
