import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, BadgeCheck, BookOpenCheck, Database, GraduationCap, Search,
  ShieldCheck, UserRoundCheck,
} from 'lucide-react';
import { createStudent, getToken } from '../api/studentService';
import { Badge, Button, Card, ThemeToggle } from '../components/UI';

const FEATURES = [
  {
    icon: ShieldCheck,
    title: 'JWT security',
    description: 'Protected sessions and automatic token refresh keep records secure.',
  },
  {
    icon: Search,
    title: 'Search & pagination',
    description: 'Find student records quickly with flexible sorting and page controls.',
  },
  {
    icon: UserRoundCheck,
    title: 'Role-based access',
    description: 'Admin and Staff permissions keep every action in the right hands.',
  },
  {
    icon: Database,
    title: 'Reliable REST API',
    description: 'A straightforward API powers a consistent records management workflow.',
  },
];

export default function HomePage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [status, setStatus] = useState('idle');
  const [feedback, setFeedback] = useState('');

  const isLoggedIn = Boolean(getToken());

  const handleSubmit = async (event) => {
    event.preventDefault();
    setStatus('loading');
    setFeedback('');

    try {
      const payload = {
        name: name.trim(),
        email: email.trim() || undefined,
        rollNumber: rollNumber.trim() || undefined,
      };
      if (payload.name.length < 2) {
        throw new Error('Please enter a name with at least 2 characters.');
      }
      const res = await createStudent(payload);
      setStatus('success');
      setFeedback(`Student registered successfully! Record ID: ${res.id}`);
      setName('');
      setEmail('');
      setRollNumber('');
    } catch (err) {
      setStatus('error');
      setFeedback(err.message || 'Registration failed. Please check the entered details.');
    }
  };

  return (
    <>
      <header className="navbar">
        <div className="container navbar-inner">
          <Link to="/" className="brand" aria-label="Student Management System home">
            <span className="brand-mark" aria-hidden="true"><GraduationCap size={22} /></span>
            <span className="brand-copy">
              Student Management System
              <span className="brand-sub">A simpler way to manage student records</span>
            </span>
          </Link>
          <nav className="nav-actions" aria-label="Main navigation">
            <Link to="/" className="nav-link" aria-current="page">Home</Link>
            {isLoggedIn && <Link to="/dashboard" className="nav-link">Dashboard</Link>}
            <ThemeToggle />
            <Link to={isLoggedIn ? '/dashboard' : '/login'} className="btn btn-primary btn-sm">
              {isLoggedIn ? 'Dashboard' : 'Login'}
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </nav>
        </div>
      </header>

      <main className="home-main">
        <div className="container">
          <div className="hero-grid">
            <section className="hero-copy" aria-labelledby="home-title">
              <div className="hero-eyebrow"><Badge tone="primary"><BookOpenCheck size={13} /> Academic records, made simple</Badge></div>
              <h1 className="hero-title" id="home-title">
                Every student story, <span>all in one place.</span>
              </h1>
              <p className="hero-desc">
                A thoughtful, secure workspace for managing student records. Spend less time
                organizing data and more time helping students thrive.
              </p>
              <div className="hero-actions">
                <Link to={isLoggedIn ? '/dashboard' : '/login'} className="btn btn-primary">
                  Login to Dashboard <ArrowRight size={17} aria-hidden="true" />
                </Link>
                <a href="#student-registration" className="btn btn-outline">
                  Register a Student <GraduationCap size={17} aria-hidden="true" />
                </a>
              </div>
              <div className="hero-proof"><BadgeCheck size={17} aria-hidden="true" /> Secure access · clear insights · easier administration</div>

              <h2 className="feature-heading">Everything you need to stay organized</h2>
              <div className="feature-grid">
                {FEATURES.map(({ icon: Icon, title, description }) => (
                  <article className="feature-item" key={title}>
                    <span className="feature-icon"><Icon size={18} aria-hidden="true" /></span>
                    <h3>{title}</h3>
                    <p>{description}</p>
                  </article>
                ))}
              </div>
            </section>

            <Card className="registration-card" id="student-registration">
              <div className="registration-intro">
                <Badge tone="teal"><GraduationCap size={13} /> Student enrollment</Badge>
                <h2>Register a student</h2>
                <p>Add a student record to the system. Email and roll number are optional.</p>
              </div>

              {status === 'success' && <div className="alert alert-success" role="status">{feedback}</div>}
              {status === 'error' && <div className="alert alert-error" role="alert">{feedback}</div>}

              <form onSubmit={handleSubmit}>
                <div className="form-group">
                  <label className="form-label" htmlFor="register-name">Student name <span aria-hidden="true">*</span></label>
                  <input
                    id="register-name"
                    className="form-input"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="e.g. Alex Morgan"
                    required
                    minLength={2}
                    maxLength={100}
                    autoComplete="name"
                    aria-describedby="register-name-hint"
                  />
                  <span className="form-hint" id="register-name-hint">Enter at least 2 characters.</span>
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="register-email">Student email</label>
                  <input
                    id="register-email"
                    type="email"
                    className="form-input"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="student@example.edu"
                    autoComplete="email"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="register-roll">Roll number</label>
                  <input
                    id="register-roll"
                    className="form-input mono"
                    value={rollNumber}
                    onChange={(event) => setRollNumber(event.target.value)}
                    placeholder="e.g. STU2025001"
                  />
                </div>
                <Button type="submit" variant="accent" disabled={status === 'loading'} className="w-full">
                  {status === 'loading' ? <><span className="spinner" /> Registering student…</> : <>Register student <ArrowRight size={16} /></>}
                </Button>
              </form>
            </Card>
          </div>
        </div>
      </main>
      <footer className="home-footer">
        <div className="container footer-inner">
          <span>© {new Date().getFullYear()} Student Management System</span>
          <span>Thoughtful tools for better student support</span>
        </div>
      </footer>
    </>
  );
}
