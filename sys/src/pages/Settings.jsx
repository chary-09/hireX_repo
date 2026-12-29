import React, { useEffect, useState } from 'react';
import { Save, Sliders, Bell, Shield, Globe } from 'lucide-react';
import { useAppData } from '../hooks/useAppData.js';
import Input from '../components/common/Input.jsx';
import Dropdown from '../components/common/Dropdown.jsx';
import Button from '../components/common/Button.jsx';

function ToggleRow({ label, description, checked, onChange }) {
  return (
    <div className="toggle-row">
      <div>
        <div className="toggle-row__label">{label}</div>
        {description && <div className="toggle-row__desc">{description}</div>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`toggle-switch ${checked ? 'toggle-switch--on' : ''}`.trim()}
      >
        <span className="toggle-switch__thumb" />
      </button>
    </div>
  );
}

export default function Settings() {
  const { settings, saveSettings, addToast } = useAppData();
  const [form, setForm] = useState(settings);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  function update(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      await saveSettings({
        ...form,
        rollingWindowSize: Number(form.rollingWindowSize),
        zScoreThreshold: Number(form.zScoreThreshold),
        upperDeviation: Number(form.upperDeviation),
        lowerDeviation: Number(form.lowerDeviation),
        dataRetentionDays: Number(form.dataRetentionDays),
        refreshIntervalSec: Number(form.refreshIntervalSec),
        sessionTimeoutMin: Number(form.sessionTimeoutMin),
      });
    } catch (err) {
      addToast(err?.message || 'Failed to save settings', 'error');
    }
  }

  return (
    <form onSubmit={handleSubmit} className="page-stack page-stack--narrow">
      <div className="page-header">
        <div>
          <h2 className="page-header__title">Settings</h2>
          <p className="page-header__subtitle">
            Configure system parameters, anomaly detection thresholds, and notifications
          </p>
        </div>
        <Button type="submit">
          <Save size={15} />
          Save Changes
        </Button>
      </div>

      <section className="card card--padded">
        <div className="card__header card__header--divider">
          <div className="card__title-row">
            <Globe size={16} className="text-cyan" />
            <h3 className="card__title">General Settings</h3>
          </div>
        </div>
        <div className="form-grid-2">
          <Input
            id="s-site"
            label="Workspace / Site Name"
            value={form.siteName}
            onChange={(e) => update('siteName', e.target.value)}
          />
          <Dropdown
            id="s-tz"
            label="Timezone"
            value={form.timezone}
            onChange={(e) => update('timezone', e.target.value)}
            options={['UTC+05:30 (IST)', 'UTC+00:00 (UTC)', 'UTC-05:00 (EST)', 'UTC+01:00 (CET)']}
          />
          <Input
            id="s-retention"
            type="number"
            label="Data Retention (Days)"
            value={form.dataRetentionDays}
            onChange={(e) => update('dataRetentionDays', e.target.value)}
          />
          <Input
            id="s-refresh"
            type="number"
            label="Dashboard Refresh Interval (sec)"
            value={form.refreshIntervalSec}
            onChange={(e) => update('refreshIntervalSec', e.target.value)}
          />
        </div>
      </section>

      <section className="card card--padded">
        <div className="card__header card__header--divider">
          <div className="card__title-row">
            <Sliders size={16} className="text-accent" />
            <h3 className="card__title">Anomaly Detection Settings</h3>
          </div>
        </div>
        <div className="form-grid-2" style={{ marginBottom: 12 }}>
          <Input
            id="s-window"
            type="number"
            min="2"
            max="60"
            label="Rolling Window Size"
            value={form.rollingWindowSize}
            onChange={(e) => update('rollingWindowSize', e.target.value)}
          />
          <Input
            id="s-zscore"
            type="number"
            step="0.1"
            min="1"
            max="6"
            label="Z-Score Threshold"
            value={form.zScoreThreshold}
            onChange={(e) => update('zScoreThreshold', e.target.value)}
          />
          <Input
            id="s-upper"
            type="number"
            step="0.5"
            label="Upper Deviation (σ)"
            value={form.upperDeviation}
            onChange={(e) => update('upperDeviation', e.target.value)}
          />
          <Input
            id="s-lower"
            type="number"
            step="0.5"
            label="Lower Deviation (σ)"
            value={form.lowerDeviation}
            onChange={(e) => update('lowerDeviation', e.target.value)}
          />
        </div>
        <div style={{ borderTop: '1px solid #26364A' }}>
          <ToggleRow
            label="Enable Alerts"
            description="Automatically create incidents when a reading crosses statistical thresholds."
            checked={form.enableAlerts}
            onChange={(v) => update('enableAlerts', v)}
          />
        </div>
      </section>

      <section className="card card--padded">
        <div className="card__header card__header--divider">
          <div className="card__title-row">
            <Bell size={16} className="text-warning" />
            <h3 className="card__title">Notification Preferences</h3>
          </div>
        </div>
        <ToggleRow
          label="Email Notifications"
          description="Deliver critical and high-severity anomaly digests via email."
          checked={form.emailNotifications}
          onChange={(v) => update('emailNotifications', v)}
        />
        <ToggleRow
          label="SMS Notifications"
          description="Send instant SMS alerts to on-call plant operators."
          checked={form.smsNotifications}
          onChange={(v) => update('smsNotifications', v)}
        />
        <ToggleRow
          label="Webhook Integrations"
          description="Forward anomaly JSON payloads to Slack / PagerDuty endpoints."
          checked={form.webhookAlerts}
          onChange={(v) => update('webhookAlerts', v)}
        />
        <ToggleRow
          label="Critical Only During Off-Hours"
          description="Suppress low/medium alerts between 10:00 PM and 6:00 AM."
          checked={form.criticalOnlyOffHours}
          onChange={(v) => update('criticalOnlyOffHours', v)}
        />
      </section>

      <section className="card card--padded">
        <div className="card__header card__header--divider">
          <div className="card__title-row">
            <Shield size={16} className="text-critical" />
            <h3 className="card__title">Security Settings</h3>
          </div>
        </div>
        <ToggleRow
          label="Two-Factor Authentication (2FA)"
          description="Require TOTP verification for administrator accounts."
          checked={form.twoFactorAuth}
          onChange={(v) => update('twoFactorAuth', v)}
        />
        <ToggleRow
          label="Auto-Acknowledge Low Severity"
          description="Automatically acknowledge transient low-severity sensor spikes."
          checked={form.autoAckLowSeverity}
          onChange={(v) => update('autoAckLowSeverity', v)}
        />
        <div style={{ maxWidth: 280, paddingTop: 10 }}>
          <Input
            id="s-timeout"
            type="number"
            label="Session Timeout (Minutes)"
            value={form.sessionTimeoutMin}
            onChange={(e) => update('sessionTimeoutMin', e.target.value)}
          />
        </div>
      </section>
    </form>
  );
}
