import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Download } from 'lucide-react';
import { useAppData } from '../hooks/useAppData.js';
import * as sensorService from '../services/sensorService.js';
import { exportToCsv } from '../utils/formatDate.js';
import Dropdown from '../components/common/Dropdown.jsx';
import Button from '../components/common/Button.jsx';
import Loading from '../components/common/Loading.jsx';
import AnomalyChart from '../components/charts/AnomalyChart.jsx';
import StatisticsChart from '../components/charts/StatisticsChart.jsx';

export default function Analytics() {
  const [searchParams] = useSearchParams();
  const { sensors, settings, addToast } = useAppData();

  const [sensorId, setSensorId] = useState(searchParams.get('sensor') || '');
  const [metric, setMetric] = useState('reading');
  const [range, setRange] = useState('24h');
  const [showStd, setShowStd] = useState(false);

  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!sensorId && sensors.length > 0) {
      setSensorId(sensors[0].id);
    }
  }, [sensorId, sensors]);

  const sensor = sensors.find((s) => s.id === sensorId) || sensors[0];

  useEffect(() => {
    if (!sensor?.id) return;
    let active = true;
    setLoading(true);
    sensorService
      .getSensorAnalytics(sensor.id, { range })
      .then((res) => {
        if (active) setAnalytics(res);
      })
      .catch((err) => {
        if (active) addToast(err?.message || 'Failed to fetch analytics', 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [sensor?.id, range, settings.rollingWindowSize, settings.zScoreThreshold, addToast]);

  const series = analytics?.series || [];
  const summary = analytics?.summary || {
    total: 0,
    anomalies: 0,
    rate: '0.00',
    mean: '0.00',
    std: '0.00',
    rollingWindow: settings.rollingWindowSize,
    zThreshold: settings.zScoreThreshold,
  };
  const distribution = analytics?.distribution || [];

  function handleExport() {
    exportToCsv(`analytics-${sensor?.id}-${range}.csv`, series);
    addToast(`Exported analytics CSV for ${sensor?.id}`);
  }

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h2 className="page-header__title">Analytics</h2>
          <p className="page-header__subtitle">
            Pandas + NumPy rolling statistics and Z-score anomaly detection
          </p>
        </div>
        <Button onClick={handleExport} disabled={!series.length}>
          <Download size={15} />
          Export CSV
        </Button>
      </div>

      <div className="card card--padded form-grid-4">
        <Dropdown
          id="an-sensor"
          label="Sensor"
          value={sensor?.id || ''}
          onChange={(e) => setSensorId(e.target.value)}
          options={sensors.map((s) => ({ value: s.id, label: `${s.id} — ${s.name}` }))}
        />
        <Dropdown
          id="an-metric"
          label="Metric"
          value={metric}
          onChange={(e) => setMetric(e.target.value)}
          options={[
            { value: 'reading', label: sensor?.type || 'Reading' },
            { value: 'std', label: 'Rolling Std Dev' },
          ]}
        />
        <Dropdown
          id="an-range"
          label="Date Range"
          value={range}
          onChange={(e) => setRange(e.target.value)}
          options={[
            { value: '24h', label: 'Last 24 Intervals' },
            { value: '7d', label: 'Last 60 Intervals' },
            { value: '30d', label: 'Last 150 Intervals' },
          ]}
        />
        <label className="check-box-row">
          <span>Show Rolling Std Dev</span>
          <input
            type="checkbox"
            checked={showStd || metric === 'std'}
            onChange={(e) => setShowStd(e.target.checked)}
          />
        </label>
      </div>

      {loading && !analytics ? (
        <Loading message="Computing rolling statistics..." />
      ) : (
        <>
          <div className="grid-3-1">
            <section className="card card--padded">
              <div className="card__header">
                <div>
                  <h3 className="card__title">Rolling Statistics &amp; Anomaly Detection</h3>
                  <p className="card__subtitle">
                    {sensor?.id} ({sensor?.location}) • Green: Actual • Cyan: Rolling Mean • Red
                    dashed: Upper • Blue dashed: Lower
                  </p>
                </div>
              </div>
              <AnomalyChart
                data={series}
                unit={sensor?.unit || ''}
                height={330}
                showStdBand={showStd || metric === 'std'}
              />
            </section>

            <section
              className="card card--padded"
              style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}
            >
              <div>
                <h3 className="card__title" style={{ marginBottom: 10 }}>
                  Summary
                </h3>
                <dl className="meta-list">
                  <div className="meta-list__row">
                    <dt>Total Readings</dt>
                    <dd>{summary.total}</dd>
                  </div>
                  <div className="meta-list__row">
                    <dt>Anomalies</dt>
                    <dd className="text-critical">{summary.anomalies}</dd>
                  </div>
                  <div className="meta-list__row">
                    <dt>Anomaly Rate</dt>
                    <dd className="text-warning">{summary.rate}%</dd>
                  </div>
                  <div className="meta-list__row">
                    <dt>Mean Value</dt>
                    <dd className="text-cyan">
                      {summary.mean} {sensor?.unit}
                    </dd>
                  </div>
                  <div className="meta-list__row">
                    <dt>Std Deviation</dt>
                    <dd>{summary.std}</dd>
                  </div>
                  <div className="meta-list__row">
                    <dt>Rolling Window</dt>
                    <dd>{summary.rollingWindow}</dd>
                  </div>
                  <div className="meta-list__row">
                    <dt>Threshold (z)</dt>
                    <dd>{summary.zThreshold}</dd>
                  </div>
                </dl>
              </div>
              <p className="card__subtitle" style={{ marginTop: 14 }}>
                Tune window size &amp; Z-score threshold in{' '}
                <span className="text-accent">Settings</span>.
              </p>
            </section>
          </div>

          <section className="card card--padded">
            <h3 className="card__title">Anomaly &amp; Z-Score Distribution</h3>
            <p className="card__subtitle" style={{ marginBottom: 12 }}>
              Histogram of readings binned by standardized deviation from rolling mean
            </p>
            <StatisticsChart
              data={distribution}
              xKey="label"
              height={230}
              bars={[{ key: 'count', name: 'Readings', color: '#22D3EE' }]}
            />
          </section>
        </>
      )}
    </div>
  );
}
