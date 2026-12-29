import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, Pencil, Trash2, ArrowUpDown } from 'lucide-react';
import Badge from '../common/Badge.jsx';

export default function SensorTable({ sensors = [], onEdit, onDelete }) {
  const [sortKey, setSortKey] = useState('id');
  const [sortDir, setSortDir] = useState('asc');

  function toggleSort(key) {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  }

  const sorted = useMemo(() => {
    const copy = [...sensors];
    copy.sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      if (typeof av === 'number' && typeof bv === 'number') {
        return sortDir === 'asc' ? av - bv : bv - av;
      }
      return sortDir === 'asc'
        ? String(av).localeCompare(String(bv))
        : String(bv).localeCompare(String(av));
    });
    return copy;
  }, [sensors, sortKey, sortDir]);

  const headers = [
    { key: 'id', label: 'Sensor ID' },
    { key: 'name', label: 'Sensor Name' },
    { key: 'type', label: 'Type' },
    { key: 'location', label: 'Location' },
    { key: 'latestReading', label: 'Latest Reading' },
    { key: 'status', label: 'Status' },
    { key: 'updatedAt', label: 'Updated' },
  ];

  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            {headers.map((h) => (
              <th key={h.key}>
                <button type="button" className="data-table__sort" onClick={() => toggleSort(h.key)}>
                  {h.label}
                  <ArrowUpDown
                    size={11}
                    style={{
                      color: sortKey === h.key ? '#16A36A' : undefined,
                      opacity: sortKey === h.key ? 1 : 0.45,
                    }}
                  />
                </button>
              </th>
            ))}
            <th className="data-table__right">Actions</th>
          </tr>
        </thead>
        <tbody>
          {sorted.length === 0 ? (
            <tr>
              <td colSpan={8} className="data-table__empty">
                No sensors match your current filters.
              </td>
            </tr>
          ) : (
            sorted.map((sensor) => (
              <tr key={sensor.id}>
                <td className="font-mono text-cyan">
                  <Link to={`/sensors/${sensor.id}`}>{sensor.id}</Link>
                </td>
                <td className="text-primary font-semibold">{sensor.name}</td>
                <td>{sensor.type}</td>
                <td className="text-secondary">{sensor.location}</td>
                <td className="text-primary font-semibold">
                  {sensor.latestReading}{' '}
                  <span className="text-secondary" style={{ fontWeight: 400, fontSize: 12 }}>
                    {sensor.unit}
                  </span>
                </td>
                <td>
                  <Badge variant={sensor.status} dot>
                    {sensor.status}
                  </Badge>
                </td>
                <td className="text-secondary" style={{ fontSize: 12 }}>
                  {sensor.updatedAt}
                </td>
                <td>
                  <div className="data-table__actions">
                    <Link
                      to={`/sensors/${sensor.id}`}
                      title="View details"
                      className="icon-action icon-action--cyan"
                    >
                      <Eye size={14} />
                    </Link>
                    {onEdit && (
                      <button
                        type="button"
                        onClick={() => onEdit(sensor)}
                        title="Edit sensor"
                        className="icon-action icon-action--warning"
                      >
                        <Pencil size={14} />
                      </button>
                    )}
                    {onDelete && (
                      <button
                        type="button"
                        onClick={() => onDelete(sensor)}
                        title="Delete sensor"
                        className="icon-action icon-action--danger"
                      >
                        <Trash2 size={14} />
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
