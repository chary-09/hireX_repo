import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, ArrowLeft, CheckCircle2, ShieldCheck } from 'lucide-react';
import { ROUTES } from '../../utils/constants.js';
import * as authService from '../../services/authService.js';
import Button from '../../components/common/Button.jsx';
import Input from '../../components/common/Input.jsx';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [sentMessage, setSentMessage] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSentMessage('');

    const trimmed = email.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError('Please enter a valid email address.');
      return;
    }

    setLoading(true);
    try {
      const res = await authService.forgotPassword(trimmed);
      setSentMessage(res?.message || `Reset link prepared for ${trimmed} (mock mode).`);
    } catch (err) {
      setError(err?.message || 'Unable to send reset link. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-screen">
      <div className="auth-card auth-card--compact">
        <section className="auth-brand-panel auth-brand-panel--center">
          <div className="forgot-icon-wrap">
            <Mail size={40} />
            <span className="forgot-icon-badge">
              <ShieldCheck size={14} />
            </span>
          </div>
          <div className="auth-logo">
            <img src="/favicon.svg" alt="IoT Monitor" style={{ width: 28, height: 28 }} />
            <span className="auth-logo__name" style={{ fontSize: 18 }}>
              IoT Monitor
            </span>
          </div>
          <p className="auth-hero-text" style={{ marginTop: 0, maxWidth: 250, fontSize: 12 }}>
            Recover secure access to your industrial monitoring workspace and sensor alert
            controls.
          </p>
        </section>

        <section className="auth-form-panel">
          <h1 className="auth-form__title" style={{ fontSize: 21 }}>
            Forgot Password
          </h1>
          <p className="auth-form__subtitle">
            Enter your email address to receive a password reset link.
          </p>

          <form onSubmit={handleSubmit} noValidate className="auth-form">
            {error && (
              <div role="alert" className="form-alert form-alert--error">
                {error}
              </div>
            )}

            {sentMessage && (
              <div role="status" className="form-alert form-alert--success">
                <CheckCircle2 size={15} className="text-accent" />
                <span>{sentMessage}</span>
              </div>
            )}

            <Input
              id="reset-email"
              type="email"
              label="Email address"
              placeholder="bhanu@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              leftIcon={<Mail size={15} />}
            />

            <Button type="submit" fullWidth size="lg" disabled={loading}>
              {loading ? 'Sending...' : 'Send Reset Link'}
            </Button>
          </form>

          <div className="back-login-link">
            <Link to={ROUTES.LOGIN}>
              <ArrowLeft size={14} />
              Back to Login
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
