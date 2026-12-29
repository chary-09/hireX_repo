import React, { useMemo, useState } from 'react';
import { Plus, Cpu, Wifi, AlertTriangle, WifiOff } from 'lucide-react';
import { useAppData } from '../hooks/useAppData.js';
import { SENSOR_TYPES, SENSOR_LOCATIONS } from '../utils/constants.js';
import KpiCard from '../components/common/KpiCard.jsx';
import Button from '../components/common/Button.jsx';
import SearchBar from '../components/common/SearchBar.jsx';
import Dropdown from '../components/common/Dropdown.jsx';
import Modal from '../components/common/Modal.jsx';
import Input from '../components/common/Input.jsx';
import SensorTable from '../components/tables/SensorTable.jsx';

const emptyForm = {
  name: '',
  type: 'Temperature',
  location: 'Plant A',
  unit: '°C',
  latestReading: '25.0',
  minThreshold: '15.0',
  maxThreshold: '40.0',
  status: 'online',
  protocol: 'MQTT',
  description: '',
};

const UNIT_BY_TYPE = {
  Temperature: '°C',
  Pressure: 'bar',
  Humidity: '%',
  Vibration: 'mm/s',
  Flow: 'L/min',
  Voltage: 'V',
  Power: 'kW',
};

export default function Sensors() {
  const { sensors, globalSearch, addSensor, updateSensor, deleteSensor } = useAppData();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const [modalOpen, setModalOpen] = useState(false);
  const [editingSensor, setEditingSensor] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const combinedSearch = (search || globalSearch).trim().toLowerCase();

  const filtered = useMemo(() => {
    return sensors.filter((s) => {
      const matchesSearch =
        !combinedSearch ||
        s.id.toLowerCase().includes(combinedSearch) ||
        s.name.toLowerCase().includes(combinedSearch) ||
        s.location.toLowerCase().includes(combinedSearch) ||
        s.type.toLowerCase().includes(combinedSearch);
      const matchesType = typeFilter === 'all' || s.type === typeFilter;
      const matchesStatus = statusFilter === 'all' || s.status === statusFilter;
      return matchesSearch && matchesType && matchesStatus;
    });
  }, [sensors, combinedSearch, typeFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pagedSensors = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  function openAdd() {
    setEditingSensor(null);
    setForm(emptyForm);
    setFormError('');
    setModalOpen(true);
  }

  function openEdit(sensor) {
    setEditingSensor(sensor);
    setForm({
      name: sensor.name,
      type: sensor.type,
      location: sensor.location,
      unit: sensor.unit,
      latestReading: String(sensor.latestReading),
      minThreshold: String(sensor.minThreshold),
      maxThreshold: String(sensor.maxThreshold),
      status: sensor.status,
      protocol: sensor.protocol || 'MQTT',
      description: sensor.description || '',
    });
    setFormError('');
    setModalOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    if (!form.name.trim()) {
      setFormError('Sensor name is required.');
      return;
    }

    const payload = {
      name: form.name.trim(),
      type: form.type,
      location: form.location,
      unit: form.unit || UNIT_BY_TYPE[form.type] || '',
      latestReading: Number(form.latestReading) || 0,
      baseline: Number(form.latestReading) || 0,
      minThreshold: Number(form.minThreshold) || 0,
      maxThreshold: Number(form.maxThreshold) || 100,
      status: form.status,
      protocol: form.protocol,
      description: form.description,
    };

    try {
      if (editingSensor) {
        await updateSensor(editingSensor.id, payload);
      } else {
        await addSensor(payload);
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(err?.message || 'Failed to save sensor.');
    }
  }

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h2 className="page-header__title">Sensors</h2>
          <p className="page-header__subtitle">
            Manage and monitor all registered industrial sensors
          </p>
        </div>
        <Button onClick={openAdd}>
          <Plus size={15} />
          Add Sensor
        </Button>
      </div>

      <div className="grid-kpi-4">
        <KpiCard label="Total Sensors" value={sensors.length} icon={Cpu} accent="cyan" />
        <KpiCard
          label="Online"
          value={sensors.filter((s) => s.status === 'online').length}
          icon={Wifi}
          accent="green"
        />
        <KpiCard
          label="Warning"
          value={sensors.filter((s) => s.status === 'warning').length}
          icon={AlertTriangle}
          accent="warning"
        />
        <KpiCard
          label="Offline"
          value={sensors.filter((s) => s.status === 'offline').length}
          icon={WifiOff}
          accent="critical"
        />
      </div>

      <div className="card card--overflow-hidden">
        <div className="filter-bar">
          <SearchBar
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search sensors by ID, name, or location..."
          />
          <div className="filter-bar__controls">
            <Dropdown
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value);
                setPage(1);
              }}
              options={[
                { value: 'all', label: 'All Types' },
                ...SENSOR_TYPES.map((t) => ({ value: t, label: t })),
              ]}
              className="filter-bar__select"
            />
            <Dropdown
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              options={[
                { value: 'all', label: 'All Status' },
                { value: 'online', label: 'Online' },
                { value: 'warning', label: 'Warning' },
                { value: 'offline', label: 'Offline' },
              ]}
              className="filter-bar__select"
            />
          </div>
        </div>

        <SensorTable
          sensors={pagedSensors}
          onEdit={openEdit}
          onDelete={(sensor) => setDeleteTarget(sensor)}
        />

        <div className="pagination">
          <span>
            Showing {pagedSensors.length} of {filtered.length} sensors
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

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingSensor ? `Edit Sensor ${editingSensor.id}` : 'Add New Sensor'}
        subtitle="Changes persist immediately to SQLite via FastAPI."
      >
        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {formError && <div className="form-alert form-alert--error">{formError}</div>}
          <div className="form-grid-2">
            <Input
              id="sensor-name"
              label="Sensor Name"
              placeholder="e.g. Furnace Temp Sensor"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            />
            <Dropdown
              id="sensor-type"
              label="Sensor Type"
              value={form.type}
              options={SENSOR_TYPES}
              onChange={(e) => {
                const nextType = e.target.value;
                setForm((f) => ({ ...f, type: nextType, unit: UNIT_BY_TYPE[nextType] || f.unit }));
              }}
            />
            <Dropdown
              id="sensor-location"
              label="Location"
              value={form.location}
              options={SENSOR_LOCATIONS}
              onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
            />
            <Dropdown
              id="sensor-status"
              label="Status"
              value={form.status}
              options={[
                { value: 'online', label: 'Online' },
                { value: 'warning', label: 'Warning' },
                { value: 'offline', label: 'Offline' },
              ]}
              onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
            />
            <Input
              id="sensor-reading"
              label={`Current Reading (${form.unit})`}
              type="number"
              step="0.01"
              value={form.latestReading}
              onChange={(e) => setForm((f) => ({ ...f, latestReading: e.target.value }))}
            />
            <Dropdown
              id="sensor-protocol"
              label="Protocol"
              value={form.protocol}
              options={['MQTT', 'Modbus TCP', 'OPC-UA', 'HTTP']}
              onChange={(e) => setForm((f) => ({ ...f, protocol: e.target.value }))}
            />
            <Input
              id="sensor-min"
              label="Min Threshold"
              type="number"
              step="0.1"
              value={form.minThreshold}
              onChange={(e) => setForm((f) => ({ ...f, minThreshold: e.target.value }))}
            />
            <Input
              id="sensor-max"
              label="Max Threshold"
              type="number"
              step="0.1"
              value={form.maxThreshold}
              onChange={(e) => setForm((f) => ({ ...f, maxThreshold: e.target.value }))}
            />
          </div>
          <div className="field">
            <label htmlFor="sensor-desc" className="field__label">
              Description
            </label>
            <textarea
              id="sensor-desc"
              rows={2}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Optional hardware notes..."
              className="field__textarea"
            />
          </div>

          <div className="modal__actions">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">{editingSensor ? 'Save Changes' : 'Add Sensor'}</Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Sensor"
        size="sm"
      >
        <p style={{ fontSize: 13, color: '#CBD5E1' }}>
          Are you sure you want to remove{' '}
          <strong className="text-primary">
            {deleteTarget?.id} ({deleteTarget?.name})
          </strong>{' '}
          from the mock registry?
        </p>
        <div className="modal__actions">
          <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={async () => {
              await deleteSensor(deleteTarget.id);
              setDeleteTarget(null);
            }}
          >
            Delete
          </Button>
        </div>
      </Modal>
    </div>
  );
}
