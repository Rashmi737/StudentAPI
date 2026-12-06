import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { loginUser, registerUser } from '../api/studentService';

const DEMO_ACCOUNTS = [
  {
    key: 'admin',
    title: 'Admin Account',
    badge: 'ADMIN',
    badgeClass: 'badge-orange',
    email: 'admin@demo.com',
    password: 'Admin@123',
    description: 'Full access: view, create, edit, toggle active, and delete records.',
    buttonLabel: 'Login as Admin',
  },
  {
    key: 'staff',
    title: 'Staff Account',
    badge: 'STAFF',
    badgeClass: 'badge-teal',
    email: 'staff@demo.com',
    password: 'Staff@123',
    description: 'Standard access: view, create, edit, and toggle active (403 on delete).',
    buttonLabel: 'Login as Staff',
  },
];

export default function LoginPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [demoLoadingKey, setDemoLoadingKey] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'login') {
        await loginUser({ email: email.trim(), password });
      } else {
        await registerUser({ name: name.trim(), email: email.trim(), password });
      }
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleOneClickDemo = async (account) => {
    setError('');
    setDemoLoadingKey(account.key);
    try {
      await loginUser({ email: account.email, password: account.password });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || `Failed to log in as ${account.key}.`);
    } finally {
      setDemoLoadingKey('');
    }
  };

  const handleFillForm = (account) => {
    setMode('login');
    setError('');
    setEmail(account.email);
    setPassword(account.password);
  };

  return (
    <>
      <header className="navbar">
        <div className="container navbar-inner">
          <Link to="/" className="brand">
            <span className="brand-mark">SM</span>
            <span>
              Student Management System
              <span className="brand-sub">Authentication &amp; Role Access</span>
            </span>
          </Link>

          <nav className="nav-actions">
            <Link to="/" className="btn btn-outline btn-sm">
              ← Back to Home
            </Link>
          </nav>
        </div>
      </header>

      <main className="login-shell">
        <div className="container login-grid">
          <section className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px', gap: '10px', flexWrap: 'wrap' }}>
              <h1 style={{ margin: 0, fontSize: '1.5rem' }}>
                {mode === 'login' ? 'Sign In' : 'Create Staff Account'}
              </h1>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => {
                  setMode((m) => (m === 'login' ? 'register' : 'login'));
                  setError('');
                }}
              >
                {mode === 'login' ? 'Need an account? Register' : 'Have an account? Sign In'}
              </button>
            </div>

            {error && (
              <div className="alert alert-error" role="alert">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit}>
              {mode === 'register' && (
                <div className="form-group">
                  <label className="form-label" htmlFor="auth-name">
                    Full Name
                  </label>
                  <input
                    id="auth-name"
                    className="form-input"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter full name"
                    required
                    minLength={2}
                  />
                </div>
              )}

              <div className="form-group">
                <label className="form-label" htmlFor="auth-email">
                  Email Address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  className="form-input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@demo.com"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="auth-password">
                  Password {mode === 'register' && '(min 8 characters)'}
                </label>
                <input
                  id="auth-password"
                  type="password"
                  className="form-input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  required
                  minLength={mode === 'register' ? 8 : 1}
                />
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                style={{ width: '100%' }}
                disabled={loading || Boolean(demoLoadingKey)}
              >
                {loading
                  ? 'Authenticating...'
                  : mode === 'login'
                    ? 'Sign In to Dashboard'
                    : 'Register Staff Account'}
              </button>
            </form>
          </section>

          <section className="card">
            <div className="demo-panel-header">
              <div>
                <span className="badge badge-teal" style={{ marginBottom: '8px' }}>
                  Instant Access
                </span>
                <h2 style={{ margin: 0, fontSize: '1.3rem' }}>DEMO LOGINS</h2>
              </div>
            </div>
            <p style={{ margin: '0 0 18px', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
              Test both RBAC roles immediately with one click, or click &ldquo;Fill Form&rdquo; to
              inspect the credentials before signing in.
            </p>

            <div className="demo-cards">
              {DEMO_ACCOUNTS.map((acct) => (
                <div className="demo-card" key={acct.key}>
                  <div className="demo-card-top">
                    <strong style={{ fontSize: '1.02rem' }}>{acct.title}</strong>
                    <span className={`badge ${acct.badgeClass}`}>{acct.badge}</span>
                  </div>

                  <p style={{ margin: '0 0 12px', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                    {acct.description}
                  </p>

                  <div className="demo-creds mono">
                    <div>
                      <span style={{ color: 'var(--text-muted)' }}>Email: </span>
                      <span>{acct.email}</span>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-muted)' }}>Password: </span>
                      <span>{acct.password}</span>
                    </div>
                  </div>

                  <div className="demo-actions">
                    <button
                      type="button"
                      className={`btn btn-sm ${acct.key === 'admin' ? 'btn-accent' : 'btn-primary'}`}
                      onClick={() => handleOneClickDemo(acct)}
                      disabled={loading || Boolean(demoLoadingKey)}
                    >
                      {demoLoadingKey === acct.key ? 'Logging in...' : acct.buttonLabel}
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => handleFillForm(acct)}
                      disabled={loading || Boolean(demoLoadingKey)}
                    >
                      Fill Form
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </main>
    </>
  );
}
