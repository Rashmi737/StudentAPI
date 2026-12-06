import { useState } from 'react';
import { Link } from 'react-router-dom';
import { createStudent, getToken } from '../api/studentService';

export default function HomePage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [status, setStatus] = useState('idle'); // 'idle' | 'loading' | 'success' | 'error'
  const [feedback, setFeedback] = useState('');

  const isLoggedIn = Boolean(getToken());

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus('loading');
    setFeedback('');

    try {
      const payload = {
        name: name.trim(),
        email: email.trim() || undefined,
        rollNumber: rollNumber.trim() || undefined,
      };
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
          <Link to="/" className="brand">
            <span className="brand-mark">SM</span>
            <span>
              Student Management System
              <span className="brand-sub">REST API &amp; Records Portal</span>
            </span>
          </Link>

          <nav className="nav-actions">
            <Link to="/" className="btn btn-outline btn-sm">
              Home
            </Link>
            {isLoggedIn && (
              <Link to="/dashboard" className="btn btn-outline btn-sm">
                Dashboard
              </Link>
            )}
            <Link to="/login" className="btn btn-primary btn-sm">
              Admin Login
            </Link>
          </nav>
        </div>
      </header>

      <main className="home-main">
        <div className="container">
          <div className="hero-grid">
            <section>
              <div className="hero-eyebrow">
                <span className="badge badge-teal">Academic Records Platform</span>
              </div>
              <h1 className="hero-title">
                <span>Student Management System</span>
              </h1>
              <p className="hero-desc">
                Manage student records securely with a fast REST API.
              </p>

              <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                <Link to={isLoggedIn ? '/dashboard' : '/login'} className="btn btn-primary">
                  Login to Dashboard
                </Link>
                <a href="#student-registration" className="btn btn-outline">
                  Register a Student
                </a>
              </div>

              <div className="feature-grid">
                <div className="feature-item">
                  <h3>Secure JWT login</h3>
                  <p>
                    Signed Bearer tokens with automatic session refresh and hardened API security.
                  </p>
                </div>
                <div className="feature-item">
                  <h3>Search &amp; pagination</h3>
                  <p>
                    Fast name filtering, configurable page sizes, and average marks sorting.
                  </p>
                </div>
                <div className="feature-item">
                  <h3>Role-based access</h3>
                  <p>
                    Separate Admin and Staff permissions protecting record updates and deletions.
                  </p>
                </div>
              </div>
            </section>

            <section id="student-registration" className="card">
              <div style={{ marginBottom: '18px' }}>
                <span className="badge badge-orange" style={{ marginBottom: '10px' }}>
                  Public Registration · POST /api/students
                </span>
                <h2 style={{ margin: '0 0 6px', fontSize: '1.35rem' }}>
                  Student Registration
                </h2>
                <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                  Register a new student record directly into the database. Email and roll number
                  are optional.
                </p>
              </div>

              {status === 'success' && (
                <div className="alert alert-success" role="status">
                  {feedback}
                </div>
              )}
              {status === 'error' && (
                <div className="alert alert-error" role="alert">
                  {feedback}
                </div>
              )}

              <form onSubmit={handleSubmit}>
                <div className="form-group">
                  <label className="form-label" htmlFor="register-name">
                    Student Name *
                  </label>
                  <input
                    id="register-name"
                    className="form-input"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter student full name"
                    required
                    minLength={2}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="register-email">
                    Student Email
                  </label>
                  <input
                    id="register-email"
                    type="email"
                    className="form-input"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="student@example.edu"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="register-roll">
                    Roll Number
                  </label>
                  <input
                    id="register-roll"
                    className="form-input mono"
                    value={rollNumber}
                    onChange={(e) => setRollNumber(e.target.value)}
                    placeholder="e.g. STU2025001"
                  />
                </div>

                <button
                  type="submit"
                  className="btn btn-accent"
                  style={{ width: '100%' }}
                  disabled={status === 'loading'}
                >
                  {status === 'loading' ? 'Registering Student...' : 'Register Student'}
                </button>
              </form>
            </section>
          </div>
        </div>
      </main>
    </>
  );
}
