import React from 'react';
import { Link } from 'react-router-dom';
import { Eye, Check, CheckCheck } from 'lucide-react';
import Badge from '../common/Badge.jsx';

export default function AlertTable({ alerts = [], onSelect, onAcknowledge, onResolve }) {
  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th>ID</th>
            <th>Sensor</th>
            <th>Issue</th>
            <th>Severity</th>
            <th>Status</th>
            <th>Assigned To</th>
            <th>Time</th>
            <th className="data-table__right">Actions</th>
          </tr>
        </thead>
        <tbody>
          {alerts.length === 0 ? (
            <tr>
              <td colSpan={8} className="data-table__empty">
                No alerts match the selected filter criteria.
              </td>
            </tr>
          ) : (
            alerts.map((alert) => (
              <tr key={alert.id}>
                <td className="font-mono text-primary" style={{ fontSize: 12 }}>
                  {alert.id}
                </td>
                <td className="font-mono text-cyan" style={{ fontSize: 12 }}>
                  <Link to={`/sensors/${alert.sensorId}`}>{alert.sensorId}</Link>
                </td>
                <td className="text-primary font-semibold">{alert.issue}</td>
                <td>
                  <Badge variant={alert.severity}>{alert.severity}</Badge>
                </td>
                <td>
                  <Badge variant={alert.status} dot>
                    {alert.status}
                  </Badge>
                </td>
                <td style={{ fontSize: 12 }}>{alert.assignedTo}</td>
                <td className="text-secondary" style={{ fontSize: 12 }}>
                  {alert.time}
                </td>
                <td>
                  <div className="data-table__actions">
                    {onSelect && (
                      <button
                        type="button"
                        onClick={() => onSelect(alert)}
                        title="View details"
                        className="icon-action icon-action--cyan"
                      >
                        <Eye size={14} />
                      </button>
                    )}
                    {onAcknowledge && alert.status === 'active' && (
                      <button
                        type="button"
                        onClick={() => onAcknowledge(alert)}
                        title="Acknowledge alert"
                        className="icon-action icon-action--blue"
                      >
                        <Check size={14} />
                      </button>
                    )}
                    {onResolve && alert.status !== 'resolved' && (
                      <button
                        type="button"
                        onClick={() => onResolve(alert)}
                        title="Resolve alert"
                        className="icon-action icon-action--green"
                      >
                        <CheckCheck size={14} />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
