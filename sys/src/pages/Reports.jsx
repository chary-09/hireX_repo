import React, { useEffect, useState } from 'react';
import { Download, Printer, FileBarChart2, CheckCircle2 } from 'lucide-react';
import { useAppData } from '../hooks/useAppData.js';
import * as sensorService from '../services/sensorService.js';
import Dropdown from '../components/common/Dropdown.jsx';
import Input from '../components/common/Input.jsx';
import Button from '../components/common/Button.jsx';
import StatisticsChart from '../components/charts/StatisticsChart.jsx';

export default function Reports() {
  const { sensors, addToast } = useAppData();

  const [reportType, setReportType] = useState('Sensor Performance');
  const [sensorId, setSensorId] = useState('all');
  const [startDate, setStartDate] = useState('2026-12-18');
  const [endDate, setEndDate] = useState('2026-12-29');
  const [report, setReport] = useState(null);
  const [generatedAt, setGeneratedAt] = useState('—');

  async function fetchReport(typeVal = reportType, scopeVal = sensorId) {
    try {
      const res = await sensorService.getReport({ reportType: typeVal, sensorId: scopeVal });
      setReport(res);
      setGeneratedAt(
        new Intl.DateTimeFormat('en-US', {
          month: 'short',
          day: '2-digit',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }).format(new Date())
      );
    } catch (err) {
      addToast(err?.message || 'Failed to load report', 'error');
    }
  }

  useEffect(() => {
    fetchReport('Sensor Performance', 'all');
  }, []);

  async function handleGenerate(e) {
    e.preventDefault();
    await fetchReport(reportType, sensorId);
    addToast(`${reportType} report generated`);
  }

  async function handleExportCsv() {
    try {
      await sensorService.downloadReportCsv(sensorId);
      addToast('CSV report downloaded from backend');
    } catch (err) {
      addToast(err?.message || 'Failed to export CSV', 'error');
    }
  }

  const summary = report?.summary || {
    totalReadings: 0,
    anomalies: 0,
    anomalyRate: '0.00',
    resolvedAlerts: 0,
  };
  const chartData = report?.chartData || [];

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h2 className="page-header__title">Reports</h2>
          <p className="page-header__subtitle">
            Generate and download operational telemetry &amp; anomaly reports from SQLite
          </p>
        </div>
        <div className="page-header__actions no-print">
          <Button variant="secondary" onClick={() => window.print()}>
            <Printer size={15} />
            Print / PDF
          </Button>
          <Button onClick={handleExportCsv}>
            <Download size={15} />
            Export CSV
          </Button>
        </div>
      </div>

      <div className="grid-1-2">
        <form
          onSubmit={handleGenerate}
          className="card card--padded card--fit"
          style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
        >
          <div className="card__header card__header--divider">
            <div className="card__title-row">
              <FileBarChart2 size={16} className="text-accent" />
              <h3 className="card__title">Report Parameters</h3>
            </div>
          </div>

          <Dropdown
            id="rep-type"
            label="Report Type"
            value={reportType}
            onChange={(e) => setReportType(e.target.value)}
            options={[
              'Sensor Performance',
              'Anomaly Summary',
              'Alert Resolution SLA',
              'System Uptime Audit',
            ]}
          />

          <Dropdown
            id="rep-sensor"
            label="Sensor Scope"
            value={sensorId}
            onChange={(e) => setSensorId(e.target.value)}
            options={[
              { value: 'all', label: 'All Sensors' },
              ...sensors.map((s) => ({ value: s.id, label: `${s.id} — ${s.name}` })),
            ]}
          />

          <div className="form-grid-2">
            <Input
              id="rep-start"
              type="date"
              label="Start Date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
            <Input
              id="rep-end"
              type="date"
              label="End Date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>

          <Button type="submit" fullWidth>
            Generate Report
          </Button>

          <div
            style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: '#94A3B8' }}
          >
            <CheckCircle2 size={13} className="text-accent" />
            <span>Last generated: {generatedAt}</span>
          </div>
        </form>

        <div className="page-stack">
          <div className="grid-kpi-4">
            <div className="summary-tile">
              <div className="summary-tile__label">Total Readings</div>
              <div className="summary-tile__value text-primary">
                {summary.totalReadings.toLocaleString()}
              </div>
            </div>
            <div className="summary-tile">
              <div className="summary-tile__label">Anomalies</div>
              <div className="summary-tile__value text-critical">{summary.anomalies}</div>
            </div>
            <div className="summary-tile">
              <div className="summary-tile__label">Anomaly Rate</div>
              <div className="summary-tile__value text-warning">{summary.anomalyRate}%</div>
            </div>
            <div className="summary-tile">
              <div className="summary-tile__label">Resolved Alerts</div>
              <div className="summary-tile__value text-accent">{summary.resolvedAlerts}</div>
            </div>
          </div>

          <section className="card card--padded">
            <div style={{ marginBottom: 14 }}>
              <h3 className="card__title">Report Preview — {reportType}</h3>
              <p className="card__subtitle">
                Scope: {sensorId === 'all' ? 'All Sensors' : sensorId} • Live SQLite aggregation
              </p>
            </div>
            <StatisticsChart
              data={chartData}
              xKey="date"
              height={265}
              bars={[
                { key: 'normal', name: 'Normal Readings', color: '#16A36A' },
                { key: 'anomalies', name: 'Anomalies', color: '#EF4444' },
              ]}
            />
          </section>
        </div>
      </div>
    </div>
  );
}
