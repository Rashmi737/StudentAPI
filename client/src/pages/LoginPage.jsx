import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, ArrowRight, Eye, EyeOff, KeyRound, LockKeyhole,
  ShieldCheck, Sparkles, UserRound, UsersRound,
} from 'lucide-react';
import { loginUser, registerUser } from '../api/studentService';
import { Badge, Button, ThemeToggle } from '../components/UI';

const DEMO_ACCOUNTS = [
  {
    key: 'admin',
    title: 'Administrator',
    badge: 'ADMIN',
    badgeClass: 'orange',
    icon: ShieldCheck,
    email: 'admin@demo.com',
    password: 'Admin@123',
    description: 'Full access to manage and maintain every student record.',
    buttonLabel: 'Continue as Admin',
  },
  {
    key: 'staff',
    title: 'Staff member',
    badge: 'STAFF',
    badgeClass: 'teal',
    icon: UsersRound,
    email: 'staff@demo.com',
    password: 'Staff@123',
    description: 'Manage records and keep student information up to date.',
    buttonLabel: 'Continue as Staff',
  },
];

export default function LoginPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [demoLoadingKey, setDemoLoadingKey] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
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
          <Link to="/" className="brand" aria-label="Back to Student Management System home">
            <span className="brand-mark" aria-hidden="true"><UsersRound size={20} /></span>
            <span className="brand-copy">Student Management System<span className="brand-sub">Your secure records workspace</span></span>
          </Link>
          <nav className="nav-actions" aria-label="Login navigation">
            <Link to="/" className="btn btn-outline btn-sm"><ArrowLeft size={15} /> <span className="back-label">Back to home</span></Link>
            <ThemeToggle />
          </nav>
        </div>
      </header>

      <main className="login-shell">
        <div className="container">
          <div className="login-layout">
            <section className="login-brand-panel">
              <div className="login-brand-content">
                <Link to="/" className="brand" aria-label="Student Management System">
                  <span className="brand-mark" aria-hidden="true"><UsersRound size={20} /></span>
                  <span className="brand-copy">Student Management System<span className="brand-sub">Secure · Simple · Student-first</span></span>
                </Link>
                <h1 className="login-brand-title">Good records make room for great outcomes.</h1>
                <p className="login-brand-description">Sign in to a calmer, clearer way to manage your students and stay on top of every detail.</p>
                <ul className="login-benefits">
                  <li><ShieldCheck size={18} /> Secure, role-based access</li>
                  <li><Sparkles size={18} /> Fast search and useful insights</li>
                  <li><LockKeyhole size={18} /> Protected sessions with token refresh</li>
                </ul>
              </div>
              <div className="login-brand-footer">A smarter workspace for your academic community.</div>
            </section>

            <section className="login-right" aria-label="Sign in">
              <div className="login-forms">
                <Badge tone="primary"><KeyRound size={13} /> Secure account access</Badge>
                <h2 className="login-heading" style={{ marginTop: 13 }}>{mode === 'login' ? 'Welcome back' : 'Create your account'}</h2>
                <p className="login-subheading">{mode === 'login' ? 'Sign in to continue to your dashboard.' : 'Register a staff account to access student records.'}</p>

                {error && <div className="alert alert-error" role="alert">{error}</div>}

                <form onSubmit={handleSubmit}>
                  {mode === 'register' && (
                    <div className="form-group">
                      <label className="form-label" htmlFor="auth-name">Full name</label>
                      <div className="input-wrap">
                        <UserRound size={17} className="input-leading" aria-hidden="true" />
                        <input id="auth-name" className="form-input" value={name} onChange={(event) => setName(event.target.value)} placeholder="Enter your full name" required minLength={2} autoComplete="name" />
                      </div>
                    </div>
                  )}
                  <div className="form-group">
                    <label className="form-label" htmlFor="auth-email">Email address</label>
                    <div className="input-wrap">
                      <span className="input-leading" aria-hidden="true">@</span>
                      <input id="auth-email" type="email" className="form-input" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@school.edu" required autoComplete="email" />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="auth-password">Password</label>
                    <div className="input-wrap has-trailing">
                      <LockKeyhole size={16} className="input-leading" aria-hidden="true" />
                      <input
                        id="auth-password"
                        type={showPassword ? 'text' : 'password'}
                        className="form-input"
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        placeholder="Enter your password"
                        required
                        minLength={mode === 'register' ? 8 : 1}
                        autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                      />
                      <span className="input-trailing">
                        <button type="button" className="password-toggle" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? 'Hide password' : 'Show password'}>
                          {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                        </button>
                      </span>
                    </div>
                    {mode === 'register' && <span className="form-hint">Use at least 8 characters.</span>}
                  </div>
                  <Button type="submit" className="w-full" disabled={loading || Boolean(demoLoadingKey)}>
                    {loading ? <><span className="spinner" /> Working…</> : <>{mode === 'login' ? 'Sign in to dashboard' : 'Create staff account'} <ArrowRight size={16} /></>}
                  </Button>
                </form>

                <button
                  type="button"
                  className="btn btn-ghost w-full"
                  style={{ marginTop: 8 }}
                  onClick={() => { setMode((current) => current === 'login' ? 'register' : 'login'); setError(''); }}
                >
                  {mode === 'login' ? 'Need an account? Register' : 'Already registered? Sign in'}
                </button>

                <div className="login-divider">or try a demo account</div>
                <div className="demo-heading">
                  <h2>DEMO LOGINS</h2>
                  <span className="form-hint">One-click access</span>
                </div>
                <div className="demo-cards">
                  {DEMO_ACCOUNTS.map((account) => {
                    const Icon = account.icon;
                    return (
                      <article className="demo-card" key={account.key}>
                        <div className="demo-card-top">
                          <div className="demo-card-title"><Icon size={17} color="var(--primary)" /> {account.title}</div>
                          <Badge tone={account.badgeClass}>{account.badge}</Badge>
                        </div>
                        <div className="demo-credentials">
                          <div>Email: <span>{account.email}</span></div>
                          <div>Password: <span>{account.password}</span></div>
                        </div>
                        <p className="form-hint" style={{ margin: '0 0 11px' }}>{account.description}</p>
                        <div className="demo-actions">
                          <Button
                            type="button"
                            variant={account.key === 'admin' ? 'primary' : 'outline'}
                            size="sm"
                            onClick={() => handleOneClickDemo(account)}
                            disabled={loading || Boolean(demoLoadingKey)}
                          >
                            {demoLoadingKey === account.key ? <><span className="spinner" /> Signing in…</> : account.buttonLabel}
                          </Button>
                          <Button type="button" variant="ghost" size="sm" onClick={() => handleFillForm(account)} disabled={loading || Boolean(demoLoadingKey)}>
                            Fill form
                          </Button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            </section>
          </div>
        </div>
      </main>
    </>
  );
}
