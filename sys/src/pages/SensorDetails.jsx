import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Activity,
  Gauge,
  TrendingDown,
  TrendingUp,
  BarChart2,
  Upload,
  Sparkles,
  Plus,
} from 'lucide-react';
import { useAppData } from '../hooks/useAppData.js';
import { ROUTES } from '../utils/constants.js';
import * as sensorService from '../services/sensorService.js';
import Badge from '../components/common/Badge.jsx';
import KpiCard from '../components/common/KpiCard.jsx';
import Loading from '../components/common/Loading.jsx';
import SensorLineChart from '../components/charts/SensorLineChart.jsx';
import StatisticsChart from '../components/charts/StatisticsChart.jsx';
import Button from '../components/common/Button.jsx';
import Input from '../components/common/Input.jsx';

export default function SensorDetails() {
  const { id } = useParams();
  const fileInputRef = useRef(null);
  const {
    sensors,
    updateSensor,
    submitSensorReading,
    uploadSensorCsv,
    generateSensorSample,
    addToast,
  } = useAppData();

  const [activeTab, setActiveTab] = useState('readings');
  const [readings, setReadings] = useState([]);
  const [loadingReadings, setLoadingReadings] = useState(true);
  const [newReadingValue, setNewReadingValue] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const sensor = sensors.find((s) => s.id === id) || null;
  const [minThreshold, setMinThreshold] = useState(String(sensor?.minThreshold ?? 0));
  const [maxThreshold, setMaxThreshold] = useState(String(sensor?.maxThreshold ?? 100));

  useEffect(() => {
    if (sensor) {
      setMinThreshold(String(sensor.minThreshold ?? 0));
      setMaxThreshold(String(sensor.maxThreshold ?? 100));
    }
  }, [sensor?.id, sensor?.minThreshold, sensor?.maxThreshold]);

  const loadReadings = useCallback(async () => {
    if (!id) return;
    setLoadingReadings(true);
    try {
      const rows = await sensorService.getSensorReadings(id, 100);
      setReadings(rows);
    } catch (err) {
      addToast(err?.message || 'Failed to load readings', 'error');
    } finally {
      setLoadingReadings(false);
    }
  }, [id, addToast]);

  useEffect(() => {
    loadReadings();
  }, [loadReadings]);

  const stats = useMemo(() => {
    if (!readings.length) {
      return { mean: '0.00', std: '0.00', min: '0.00', max: '0.00', anomalies: 0 };
    }
    const values = readings.map((r) => r.value);
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    const variance = values.reduce((a, v) => a + Math.pow(v - mean, 2), 0) / values.length;
    return {
      mean: mean.toFixed(2),
      std: Math.sqrt(variance).toFixed(2),
      min: Math.min(...values).toFixed(2),
      max: Math.max(...values).toFixed(2),
      anomalies: readings.filter((r) => r.isAnomaly).length,
    };
  }, [readings]);

  if (!sensor) {
    return (
      <div className="card card--padded" style={{ textAlign: 'center', padding: 40 }}>
        <p className="text-secondary">Sensor &ldquo;{id}&rdquo; was not found.</p>
        <Link to={ROUTES.SENSORS} className="card__link" style={{ marginTop: 12 }}>
          Back to Sensors
        </Link>
      </div>
    );
  }

  const distributionData = [
    { bucket: 'Below Min', count: readings.filter((r) => r.value < r.lowerThreshold).length },
    {
      bucket: 'Normal Low',
      count: readings.filter((r) => r.value >= r.lowerThreshold && r.value < Number(stats.mean)).length,
    },
    {
      bucket: 'Normal High',
      count: readings.filter((r) => r.value >= Number(stats.mean) && r.value <= r.upperThreshold).length,
    },
    { bucket: 'Above Max', count: readings.filter((r) => r.value > r.upperThreshold).length },
  ];

  async function handleSaveConfig(e) {
    e.preventDefault();
    try {
      await updateSensor(sensor.id, {
        minThreshold: Number(minThreshold),
        maxThreshold: Number(maxThreshold),
      });
      await loadReadings();
    } catch (err) {
      addToast(err?.message || 'Failed to update thresholds', 'error');
    }
  }

  async function handleAddReading(e) {
    e.preventDefault();
    if (newReadingValue === '' || Number.isNaN(Number(newReadingValue))) {
      addToast('Enter a valid numeric reading value', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await submitSensorReading(sensor.id, Number(newReadingValue));
      setNewReadingValue('');
      await loadReadings();
    } catch (err) {
      addToast(err?.message || 'Failed to submit reading', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCsvSelected(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setSubmitting(true);
    try {
      await uploadSensorCsv(sensor.id, file);
      await loadReadings();
    } catch (err) {
      addToast(err?.message || 'CSV upload failed', 'error');
    } finally {
      setSubmitting(false);
      e.target.value = '';
    }
  }

  async function handleGenerateSample() {
    setSubmitting(true);
    try {
      await generateSensorSample(sensor.id, 24, 3);
      await loadReadings();
    } catch (err) {
      addToast(err?.message || 'Failed to generate sample data', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="page-stack">
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Link to={ROUTES.SENSORS} className="back-btn" aria-label="Back to sensors">
            <ArrowLeft size={15} />
          </Link>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <h2 className="page-header__title">
                {sensor.id} — {sensor.name}
              </h2>
              <Badge variant={sensor.status} dot>
                {sensor.status}
              </Badge>
            </div>
            <p className="page-header__subtitle">
              {sensor.type} • {sensor.location} • {sensor.protocol} • Firmware {sensor.firmware}
            </p>
          </div>
        </div>
        <div className="page-header__actions">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            style={{ display: 'none' }}
            onChange={handleCsvSelected}
          />
          <Button
            variant="secondary"
            size="sm"
            disabled={submitting}
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload size={14} />
            Upload CSV
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={submitting}
            onClick={handleGenerateSample}
          >
            <Sparkles size={14} />
            Generate Sample
          </Button>
          <Link to={`${ROUTES.ANALYTICS}?sensor=${sensor.id}`}>
            <Button size="sm">Open in Analytics</Button>
          </Link>
        </div>
      </div>

      <div className="grid-kpi-5">
        <KpiCard
          label="Current Reading"
          value={`${sensor.latestReading} ${sensor.unit}`}
          icon={Gauge}
          accent="green"
        />
        <KpiCard
          label="Rolling Mean"
          value={`${stats.mean} ${sensor.unit}`}
          icon={Activity}
          accent="cyan"
        />
        <KpiCard label="Std Deviation" value={stats.std} icon={BarChart2} accent="warning" />
        <KpiCard
          label="Minimum"
          value={`${stats.min} ${sensor.unit}`}
          icon={TrendingDown}
          accent="blue"
        />
        <KpiCard
          label="Maximum"
          value={`${stats.max} ${sensor.unit}`}
          icon={TrendingUp}
          accent="critical"
        />
      </div>

      {/* Submit Single Reading Bar */}
      <form
        onSubmit={handleAddReading}
        className="card card--padded"
        style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', gap: 12 }}
      >
        <div style={{ flex: '1 1 220px', maxWidth: 300 }}>
          <Input
            id="new-reading-val"
            type="number"
            step="0.01"
            label={`Submit New Reading (${sensor.unit})`}
            placeholder={`e.g. ${sensor.baseline}`}
            value={newReadingValue}
            onChange={(e) => setNewReadingValue(e.target.value)}
          />
        </div>
        <Button type="submit" disabled={submitting}>
          <Plus size={14} />
          Submit Reading
        </Button>
        <span className="card__subtitle" style={{ marginLeft: 'auto' }}>
          CSV format: <code>timestamp,value</code> (or <code>value</code> column)
        </span>
      </form>

      <div className="tab-line">
        {[
          { id: 'readings', label: 'Readings' },
          { id: 'statistics', label: 'Statistics' },
          { id: 'config', label: 'Configuration' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`tab-line__btn ${activeTab === tab.id ? 'tab-line__btn--active' : ''}`.trim()}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loadingReadings ? (
        <Loading message="Loading sensor readings from SQLite..." />
      ) : (
        <>
          {activeTab === 'readings' && (
            <div className="page-stack">
              <section className="card card--padded">
                <div className="card__header">
                  <div>
                    <h3 className="card__title">{sensor.type} Readings (with Anomalies)</h3>
                    <p className="card__subtitle">
                      {stats.anomalies} anomalies highlighted across {readings.length} stored
                      readings
                    </p>
                  </div>
                  <Badge variant={stats.anomalies > 0 ? 'warning' : 'online'}>
                    {stats.anomalies} anomalies
                  </Badge>
                </div>
                <SensorLineChart
                  data={readings}
                  unit={sensor.unit}
                  height={290}
                  showRollingMean
                  showThresholds
                  upperThreshold={sensor.maxThreshold}
                  lowerThreshold={sensor.minThreshold}
                />
              </section>

              <section className="card card--overflow-hidden">
                <div className="card__header card__header--bar">
                  <h3 className="card__title">Reading History</h3>
                </div>
                <div className="table-wrap table-wrap--scroll-y">
                  <table className="data-table data-table--sticky">
                    <thead>
                      <tr>
                        <th>Timestamp</th>
                        <th>Value</th>
                        <th>Rolling Mean</th>
                        <th>Z-Score</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {readings.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="data-table__empty">
                            No readings yet. Submit a reading, upload CSV, or click Generate Sample.
                          </td>
                        </tr>
                      ) : (
                        readings.map((row) => (
                          <tr key={row.id ?? row.index}>
                            <td>{row.timestamp}</td>
                            <td className="font-semibold text-primary">
                              {row.value} {sensor.unit}
                            </td>
                            <td className="text-cyan">
                              {row.rollingMean} {sensor.unit}
                            </td>
                            <td
                              className={`font-mono ${row.isAnomaly ? 'text-critical' : 'text-secondary'}`}
                            >
                              {row.zScore}
                            </td>
                            <td>
                              <Badge variant={row.isAnomaly ? 'critical' : 'normal'}>
                                {row.isAnomaly ? 'Anomaly' : 'Normal'}
                              </Badge>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          )}

          {activeTab === 'statistics' && (
            <div className="grid-2">
              <section className="card card--padded">
                <h3 className="card__title">Reading Distribution</h3>
                <p className="card__subtitle" style={{ marginBottom: 14 }}>
                  Count of readings grouped by statistical control zones
                </p>
                <StatisticsChart
                  data={distributionData}
                  xKey="bucket"
                  height={250}
                  bars={[{ key: 'count', name: 'Readings', color: '#22D3EE' }]}
                />
              </section>

              <section className="card card--padded">
                <h3 className="card__title" style={{ marginBottom: 10 }}>
                  Sensor Metadata
                </h3>
                <dl className="meta-list">
                  {[
                    ['Sensor ID', sensor.id],
                    ['Description', sensor.description],
                    ['Location', sensor.location],
                    ['Communication Protocol', sensor.protocol],
                    ['Polling Interval', `${sensor.intervalSec}s`],
                    ['Firmware Version', sensor.firmware],
                    ['Last Updated', sensor.updatedAt],
                  ].map(([k, v]) => (
                    <div key={k} className="meta-list__row">
                      <dt>{k}</dt>
                      <dd>{v}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            </div>
          )}

          {activeTab === 'config' && (
            <form
              onSubmit={handleSaveConfig}
              className="card card--padded"
              style={{ maxWidth: 520, display: 'flex', flexDirection: 'column', gap: 16 }}
            >
              <div>
                <h3 className="card__title">Threshold Configuration</h3>
                <p className="card__subtitle">
                  Adjust operational bounds for {sensor.id}. Backend recomputes anomaly flags.
                </p>
              </div>
              <div className="form-grid-2">
                <Input
                  id="cfg-min"
                  label={`Lower Threshold (${sensor.unit})`}
                  type="number"
                  step="0.1"
                  value={minThreshold}
                  onChange={(e) => setMinThreshold(e.target.value)}
                />
                <Input
                  id="cfg-max"
                  label={`Upper Threshold (${sensor.unit})`}
                  type="number"
                  step="0.1"
                  value={maxThreshold}
                  onChange={(e) => setMaxThreshold(e.target.value)}
                />
              </div>
              <div>
                <Button type="submit">Save Thresholds</Button>
              </div>
            </form>
          )}
        </>
      )}
    </div>
  );
}
