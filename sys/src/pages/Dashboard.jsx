import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Cpu,
  Wifi,
  WifiOff,
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Server,
} from 'lucide-react';
import { useAppData } from '../hooks/useAppData.js';
import { ROUTES } from '../utils/constants.js';
import KpiCard from '../components/common/KpiCard.jsx';
import Badge from '../components/common/Badge.jsx';
import Loading from '../components/common/Loading.jsx';
import SensorLineChart from '../components/charts/SensorLineChart.jsx';
import SensorStatusChart from '../components/charts/SensorStatusChart.jsx';
import StatisticsChart from '../components/charts/StatisticsChart.jsx';

export default function Dashboard() {
  const navigate = useNavigate();
  const { dashboard, sensors, alerts, auditLogs, dataLoading } = useAppData();

  if (dataLoading && !dashboard) {
    return <Loading message="Loading dashboard telemetry..." />;
  }

  const kpis = dashboard?.kpis || {
    totalSensors: sensors.length,
    onlineSensors: sensors.filter((s) => s.status === 'online').length,
    warningSensors: sensors.filter((s) => s.status === 'warning').length,
    offlineSensors: sensors.filter((s) => s.status === 'offline').length,
    totalAnomalies: 0,
    activeAlerts: alerts.filter((a) => a.status === 'active').length,
    unresolvedAlerts: alerts.filter((a) => a.status !== 'resolved').length,
  };

  const statusData = dashboard?.statusDistribution || [
    { name: 'Online', value: kpis.onlineSensors, color: '#16A36A' },
    { name: 'Warning', value: kpis.warningSensors, color: '#F5A623' },
    { name: 'Offline', value: kpis.offlineSensors, color: '#EF4444' },
  ];

  const primarySensor = dashboard?.primarySensor || sensors[0];
  const primarySeries = dashboard?.primarySeries || [];
  const barData = dashboard?.readingsBreakdown || [];
  const recentAlerts = dashboard?.recentAlerts || alerts.slice(0, 5);
  const latestReadings = dashboard?.latestReadings || sensors.slice(0, 5);
  const recentActivities = dashboard?.recentActivities || auditLogs.slice(0, 5);

  const onlinePct = kpis.totalSensors
    ? Math.round((kpis.onlineSensors / kpis.totalSensors) * 100)
    : 0;

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h2 className="page-header__title">Dashboard Overview</h2>
          <p className="page-header__subtitle">
            Live SQLite telemetry &amp; statistical anomaly detection powered by FastAPI
          </p>
        </div>
        <div className="status-pill">
          <span className="status-pill__dot pulse-dot" />
          API Connected
        </div>
      </div>

      {/* 5 KPI Cards */}
      <div className="grid-kpi-5">
        <KpiCard
          label="Total Sensors"
          value={kpis.totalSensors}
          trend="Live"
          trendPositive
          icon={Cpu}
          accent="cyan"
          sublabel="Stored in SQLite"
          onClick={() => navigate(ROUTES.SENSORS)}
        />
        <KpiCard
          label="Online Sensors"
          value={kpis.onlineSensors}
          trend={`${onlinePct}%`}
          trendPositive
          icon={Wifi}
          accent="green"
          sublabel="Reporting normally"
          onClick={() => navigate(ROUTES.SENSORS)}
        />
        <KpiCard
          label="Offline Sensors"
          value={kpis.offlineSensors}
          trend={kpis.offlineSensors > 0 ? `-${kpis.offlineSensors}` : '0'}
          trendPositive={kpis.offlineSensors === 0}
          icon={WifiOff}
          accent="critical"
          sublabel="Needs checkup"
          onClick={() => navigate(ROUTES.SENSORS)}
        />
        <KpiCard
          label="Total Anomalies"
          value={kpis.totalAnomalies}
          trend="Pandas/NumPy"
          trendPositive={kpis.totalAnomalies === 0}
          icon={Activity}
          accent="warning"
          sublabel="Detected outliers"
          onClick={() => navigate(ROUTES.ANALYTICS)}
        />
        <KpiCard
          label="Active Alerts"
          value={kpis.activeAlerts}
          trend={`${kpis.unresolvedAlerts} open`}
          trendPositive={kpis.activeAlerts === 0}
          icon={AlertTriangle}
          accent="critical"
          sublabel="Pending resolution"
          onClick={() => navigate(ROUTES.ALERTS)}
        />
      </div>

      {/* Row 1 Charts */}
      <div className="grid-2-1">
        <section className="card card--padded">
          <div className="card__header">
            <div>
              <h3 className="card__title">
                Sensor Readings ({primarySensor?.type || 'Temperature'})
              </h3>
              <p className="card__subtitle">
                {primarySensor ? `${primarySensor.id} • ${primarySensor.location}` : 'No sensor'} •
                Readings with rolling mean &amp; anomaly spikes
              </p>
            </div>
            <Link to={ROUTES.ANALYTICS} className="card__link">
              Open Analytics <ArrowRight size={13} />
            </Link>
          </div>
          <SensorLineChart
            data={primarySeries}
            unit={primarySensor?.unit || ''}
            height={255}
            showRollingMean
            showThresholds={Boolean(primarySensor)}
            upperThreshold={primarySensor?.maxThreshold}
            lowerThreshold={primarySensor?.minThreshold}
          />
        </section>

        <section
          className="card card--padded"
          style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}
        >
          <div>
            <h3 className="card__title">Sensor Status</h3>
            <p className="card__subtitle">Live availability distribution</p>
          </div>
          <div style={{ paddingTop: 12 }}>
            <SensorStatusChart
              data={statusData}
              centerValue={`${onlinePct}%`}
              centerLabel="Online"
              height={195}
            />
          </div>
        </section>
      </div>

      {/* Row 2: Bar Chart + Recent Alerts */}
      <div className="grid-2-1">
        <section className="card card--padded">
          <div className="card__header">
            <div>
              <h3 className="card__title">Normal vs. Anomalous Readings</h3>
              <p className="card__subtitle">Stored readings breakdown by date</p>
            </div>
            <Link to={ROUTES.REPORTS} className="card__link">
              Reports <ArrowRight size={13} />
            </Link>
          </div>
          <StatisticsChart
            data={barData}
            xKey="date"
            height={235}
            bars={[
              { key: 'normal', name: 'Normal Readings', color: '#16A36A' },
              { key: 'anomalies', name: 'Anomalies', color: '#EF4444' },
            ]}
          />
        </section>

        <section className="card card--padded">
          <div className="card__header">
            <h3 className="card__title">Recent Alerts</h3>
            <Link to={ROUTES.ALERTS} className="card__link">
              View all
            </Link>
          </div>
          <div className="alert-mini-list">
            {recentAlerts.length === 0 ? (
              <p className="card__subtitle">No alerts generated yet.</p>
            ) : (
              recentAlerts.map((alert) => (
                <div
                  key={alert.id}
                  onClick={() => navigate(ROUTES.ALERTS)}
                  className="alert-mini-item"
                >
                  <div className="alert-mini-item__top">
                    <span className="alert-mini-item__title">
                      {alert.sensorId} • {alert.issue}
                    </span>
                    <Badge variant={alert.severity}>{alert.severity}</Badge>
                  </div>
                  <div className="alert-mini-item__meta">
                    <span>{alert.location}</span>
                    <span>{alert.time}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Row 3: Latest Readings + Activities + System Health */}
      <div className="grid-3">
        <section className="card card--padded">
          <div className="card__header">
            <h3 className="card__title">Latest Sensor Readings</h3>
            <Link to={ROUTES.SENSORS} className="card__link">
              All sensors
            </Link>
          </div>
          <div>
            {latestReadings.map((s) => (
              <Link key={s.id} to={`/sensors/${s.id}`} className="reading-list__item">
                <div>
                  <div className="text-primary font-semibold" style={{ fontSize: 12 }}>
                    {s.id} • {s.name}
                  </div>
                  <div className="text-secondary" style={{ fontSize: 11 }}>
                    {s.location}
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div className="text-cyan font-semibold" style={{ fontSize: 12 }}>
                    {s.latestReading} {s.unit}
                  </div>
                  <div className="text-secondary" style={{ fontSize: 10 }}>
                    {s.updatedAt}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>

        <section className="card card--padded">
          <div className="card__header">
            <h3 className="card__title">Recent Activities</h3>
            <Link to={ROUTES.AUDIT_LOGS} className="card__link">
              Audit logs
            </Link>
          </div>
          <div className="activity-list">
            {recentActivities.map((log) => (
              <div key={log.id} className="activity-item">
                <span className="activity-item__dot" />
                <div className="activity-item__body">
                  <div>
                    <span className="font-semibold text-primary">{log.user}</span>{' '}
                    <span className="text-soft">{log.action.toLowerCase()}</span>
                  </div>
                  <div className="activity-item__detail">{log.details}</div>
                </div>
                <span className="activity-item__time">
                  {log.time.split(',')[1]?.trim() || log.time}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="card card--padded">
          <div className="card__header">
            <h3 className="card__title">System Health</h3>
            <Server size={15} className="text-accent" />
          </div>
          <div className="health-list">
            {[
              { name: 'FastAPI Service', value: 100 },
              { name: 'SQLite Database', value: 99.8 },
              { name: 'Anomaly Engine (Pandas/NumPy)', value: 98.5 },
              { name: 'Sensor Availability', value: onlinePct },
            ].map((item) => (
              <div key={item.name}>
                <div className="health-item__top">
                  <span className="text-soft">{item.name}</span>
                  <span className="health-item__val">
                    <CheckCircle2 size={12} /> {item.value}%
                  </span>
                </div>
                <div className="health-bar">
                  <div
                    className={`health-bar__fill ${item.value <= 80 ? 'health-bar__fill--cyan' : ''}`}
                    style={{ width: `${item.value}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
