import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, ShieldCheck, User } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth.js';
import { useAppData } from '../../hooks/useAppData.js';
import { ROUTES } from '../../utils/constants.js';
import Button from '../../components/common/Button.jsx';
import Input from '../../components/common/Input.jsx';
import iotPlant from '../../assets/images/iot-plant.svg';

export default function Login() {
  const navigate = useNavigate();
  const { login, register, loading } = useAuth();
  const { addToast } = useAppData();

  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [department, setDepartment] = useState('Plant Operations');
  const [email, setEmail] = useState('bhanu@iot.com');
  const [password, setPassword] = useState('admin123');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError('Please enter your email address and password.');
      return;
    }

    if (mode === 'register') {
      if (!name.trim()) {
        setError('Please enter your full name.');
        return;
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters.');
        return;
      }
    }

    try {
      if (mode === 'register') {
        await register({ name: name.trim(), email: email.trim(), password, department });
        addToast('Account created and signed in');
      } else {
        await login({ email: email.trim(), password, rememberMe });
        addToast('Signed in successfully');
      }
      navigate(ROUTES.DASHBOARD);
    } catch (err) {
      setError(err?.message || 'Authentication failed. Ensure the FastAPI backend is running.');
    }
  }

  return (
    <div className="auth-screen">
      <div className="auth-card">
        <section className="auth-brand-panel">
          <div>
            <div className="auth-logo">
              <img src="/favicon.svg" alt="IoT Monitor" className="auth-logo__img" />
              <div>
                <div className="auth-logo__name">IoT Monitor</div>
                <div className="auth-logo__tag">Industrial SaaS Suite</div>
              </div>
            </div>

            <h1 className="auth-hero-title">
              Industrial IoT Monitoring &amp; Anomaly Detection Platform
            </h1>
            <p className="auth-hero-text">
              Real-time sensor telemetry, statistical rolling threshold analysis, and automated
              incident response across all manufacturing zones.
            </p>
          </div>

          <img
            src={iotPlant}
            alt="Connected industrial manufacturing plant telemetry"
            className="auth-illustration"
          />

          <div className="auth-note">
            <ShieldCheck size={15} className="text-accent" />
            <span>Protected by JWT authentication • FastAPI + SQLite backend</span>
          </div>
        </section>

        <section className="auth-form-panel">
          <div className="auth-form-inner">
            <div className="tab-pills" style={{ marginBottom: 20 }}>
              <button
                type="button"
                className={`tab-pill ${mode === 'login' ? 'tab-pill--active' : ''}`.trim()}
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
              >
                Sign In
              </button>
              <button
                type="button"
                className={`tab-pill ${mode === 'register' ? 'tab-pill--active' : ''}`.trim()}
                onClick={() => {
                  setMode('register');
                  setEmail('');
                  setPassword('');
                  setError('');
                }}
              >
                Register
              </button>
            </div>

            <h2 className="auth-form__title">
              {mode === 'login' ? 'Welcome Back' : 'Create Account'}
            </h2>
            <p className="auth-form__subtitle">
              {mode === 'login'
                ? 'Sign in to your account to continue'
                : 'Register to access the IoT monitoring workspace'}
            </p>

            <form onSubmit={handleSubmit} noValidate className="auth-form">
              {error && (
                <div role="alert" className="form-alert form-alert--error">
                  {error}
                </div>
              )}

              {mode === 'register' && (
                <>
                  <Input
                    id="reg-name"
                    type="text"
                    label="Full Name"
                    placeholder="e.g. Priya Sharma"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    leftIcon={<User size={15} />}
                  />
                  <Input
                    id="reg-dept"
                    type="text"
                    label="Department"
                    placeholder="Plant Operations"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                  />
                </>
              )}

              <Input
                id="login-email"
                type="email"
                label="Email address"
                placeholder="bhanu@iot.com"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                leftIcon={<Mail size={15} />}
              />

              <Input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                label="Password"
                placeholder={mode === 'register' ? 'Minimum 6 characters' : 'Enter your password'}
                autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                leftIcon={<Lock size={15} />}
                rightAction={
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="inline-icon-btn"
                  >
                    {showPassword ? <Eye size={15} /> : <EyeOff size={15} />}
                  </button>
                }
              />

              {mode === 'login' && (
                <div className="auth-options">
                  <label className="auth-checkbox">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                    />
                    Remember me
                  </label>

                  <Link to={ROUTES.FORGOT_PASSWORD} className="auth-link">
                    Forgot password?
                  </Link>
                </div>
              )}

              <Button type="submit" fullWidth size="lg" disabled={loading}>
                {loading
                  ? mode === 'login'
                    ? 'Signing In...'
                    : 'Creating Account...'
                  : mode === 'login'
                  ? 'Sign In'
                  : 'Create Account'}
              </Button>
            </form>

            {mode === 'login' && (
              <div className="auth-footer">
                Demo account: <strong className="text-primary">bhanu@iot.com</strong> /{' '}
                <strong className="text-primary">admin123</strong>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
