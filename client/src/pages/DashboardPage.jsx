import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  clearAuthSession,
  createStudent,
  deleteStudent,
  getAllStudents,
  getStoredUser,
  getToken,
  patchStudent,
  updateStudent,
} from '../api/studentService';
import StudentModal from '../components/StudentModal';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [user, setUser] = useState(() => getStoredUser());

  const [students, setStudents] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [sort, setSort] = useState('-enrolledAt');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null); // { type: 'success' | 'error', text: string }

  const [modalState, setModalState] = useState({
    isOpen: false,
    mode: 'add',
    student: null,
  });
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const showToast = useCallback((type, text) => {
    setToast({ type, text });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  // Guard if token was removed
  useEffect(() => {
    if (!getToken()) {
      navigate('/login', { replace: true });
    } else {
      setUser(getStoredUser());
    }
  }, [navigate]);

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchStudents = useCallback(async () => {
    if (!getToken()) return;
    setLoading(true);
    setError('');
    try {
      const res = await getAllStudents({
        page,
        limit,
        search: debouncedSearch,
        sort,
      });
      setStudents(res.data || []);
      setTotal(res.total ?? 0);
      setTotalPages(Math.max(1, res.totalPages ?? 1));
    } catch (err) {
      setError(err.message || 'Failed to load students.');
    } finally {
      setLoading(false);
    }
  }, [page, limit, debouncedSearch, sort]);

  useEffect(() => {
    fetchStudents();
  }, [fetchStudents]);

  const activeOnPage = useMemo(
    () => students.filter((s) => s.isActive).length,
    [students]
  );

  const avgMarksPage = useMemo(() => {
    if (students.length === 0) return '0.0';
    const sum = students.reduce((acc, s) => acc + (Number(s.avgMarks) || 0), 0);
    return (sum / students.length).toFixed(1);
  }, [students]);

  const handleLogout = () => {
    clearAuthSession();
    navigate('/login', { replace: true });
  };

  const handleSaveStudent = async (payload) => {
    if (modalState.mode === 'edit' && modalState.student) {
      await updateStudent(modalState.student._id, payload);
      showToast('success', `Updated ${payload.name} successfully.`);
    } else {
      await createStudent(payload);
      showToast('success', `Added ${payload.name} successfully.`);
      setPage(1);
    }
    await fetchStudents();
  };

  const handleToggleActive = async (student) => {
    try {
      const nextStatus = !student.isActive;
      await patchStudent(student._id, { isActive: nextStatus });
      setStudents((prev) =>
        prev.map((s) => (s._id === student._id ? { ...s, isActive: nextStatus } : s))
      );
      showToast(
        'success',
        `${student.name} marked as ${nextStatus ? 'Active' : 'Inactive'}.`
      );
    } catch (err) {
      showToast('error', err.message || 'Failed to update status.');
    }
  };

  const handleDeleteConfirmed = async () => {
    if (!confirmDelete) return;
    setDeleting(true);
    try {
      await deleteStudent(confirmDelete._id);
      showToast('success', `Deleted ${confirmDelete.name}.`);
      setConfirmDelete(null);
      if (students.length === 1 && page > 1) {
        setPage((p) => p - 1);
      } else {
        await fetchStudents();
      }
    } catch (err) {
      // Nicely display 403 Forbidden or any server error
      showToast('error', err.message || 'Could not delete student.');
      setConfirmDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  const isAdmin = user?.role === 'admin';
  const pageNumbers = useMemo(() => {
    const pages = [];
    for (let i = 1; i <= totalPages; i++) {
      pages.push(i);
    }
    return pages;
  }, [totalPages]);

  return (
    <>
      <header className="navbar">
        <div className="container navbar-inner">
          <Link to="/" className="brand">
            <span className="brand-mark">SM</span>
            <span>
              Student Management System
              <span className="brand-sub">Admin &amp; Staff Dashboard</span>
            </span>
          </Link>

          <div className="nav-actions">
            {user && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>{user.name}</span>
                <span className={`badge ${isAdmin ? 'badge-orange' : 'badge-teal'}`}>
                  {user.role}
                </span>
              </div>
            )}
            <Link to="/" className="btn btn-outline btn-sm">
              Home
            </Link>
            <button type="button" className="btn btn-outline btn-sm" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="dashboard-shell">
        <div className="container">
          <section className="stats-grid">
            <div className="stat-card">
              <div className="stat-label">Total Students</div>
              <div className="stat-value">{total}</div>
              <div className="stat-sub">Matching current filter</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Active (Current Page)</div>
              <div className="stat-value" style={{ color: 'var(--teal)' }}>
                {activeOnPage}{' '}
                <span style={{ fontSize: '1rem', color: 'var(--text-secondary)', fontWeight: 500 }}>
                  / {students.length}
                </span>
              </div>
              <div className="stat-sub">Toggle status inline with PATCH</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Avg Marks (Current Page)</div>
              <div className="stat-value" style={{ color: 'var(--orange)' }}>
                {avgMarksPage}%
              </div>
              <div className="stat-sub">Computed via MongoDB aggregation</div>
            </div>
          </section>

          <section className="toolbar">
            <div className="toolbar-filters">
              <input
                type="search"
                className="form-input search-box"
                placeholder="Search students by name..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                aria-label="Search students by name"
              />

              <select
                className="form-select sort-select"
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value);
                  setPage(1);
                }}
                aria-label="Sort students"
              >
                <option value="-enrolledAt">Newest Enrolled</option>
                <option value="name">Name (A → Z)</option>
                <option value="-name">Name (Z → A)</option>
                <option value="-marks">Marks (High → Low)</option>
                <option value="marks">Marks (Low → High)</option>
              </select>
            </div>

            <button
              type="button"
              className="btn btn-primary"
              onClick={() =>
                setModalState({ isOpen: true, mode: 'add', student: null })
              }
            >
              + Add Student
            </button>
          </section>

          {error && <div className="alert alert-error">{error}</div>}

          <div className="table-wrap">
            {loading ? (
              <div className="empty-state">Loading student records...</div>
            ) : students.length === 0 ? (
              <div className="empty-state">
                <p style={{ margin: '0 0 12px', fontSize: '1rem', color: 'var(--text-primary)' }}>
                  No students found.
                </p>
                <p style={{ margin: 0, fontSize: '0.88rem' }}>
                  {debouncedSearch
                    ? 'Try clearing or changing your search query.'
                    : 'Click "+ Add Student" to create a new record.'}
                </p>
              </div>
            ) : (
              <table className="students-table">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Roll Number</th>
                    <th>Subject Marks</th>
                    <th>Average</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((student) => (
                    <tr key={student._id}>
                      <td>
                        <div style={{ fontWeight: 700 }}>{student.name}</div>
                        <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                          {student.email || 'No email'}
                        </div>
                        {student.message && (
                          <div
                            style={{
                              fontSize: '0.78rem',
                              color: '#fdba74',
                              marginTop: '4px',
                              maxWidth: '240px',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                            title={student.message}
                          >
                            Note: {student.message}
                          </div>
                        )}
                      </td>
                      <td className="mono" style={{ fontSize: '0.86rem' }}>
                        {student.rollNumber || '—'}
                      </td>
                      <td>
                        {student.marks && student.marks.length > 0 ? (
                          <div className="marks-pills">
                            {student.marks.map((m, idx) => (
                              <span className="mark-pill mono" key={idx}>
                                {m.subject}: {m.score}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span style={{ color: 'var(--text-muted)', fontSize: '0.84rem' }}>
                            No marks
                          </span>
                        )}
                      </td>
                      <td className="mono" style={{ fontWeight: 700, color: '#5eead4' }}>
                        {Number(student.avgMarks ?? 0).toFixed(1)}
                      </td>
                      <td>
                        <button
                          type="button"
                          className={`badge ${student.isActive ? 'badge-success' : 'badge-muted'}`}
                          style={{ cursor: 'pointer' }}
                          onClick={() => handleToggleActive(student)}
                          title="Click to toggle active status (PATCH)"
                        >
                          {student.isActive ? 'Active' : 'Inactive'}
                        </button>
                      </td>
                      <td>
                        <div className="row-actions">
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() =>
                              setModalState({ isOpen: true, mode: 'edit', student })
                            }
                          >
                            Edit
                          </button>
                          {isAdmin && (
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => setConfirmDelete(student)}
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <div className="pagination-bar">
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                Rows per page:
              </span>
              <select
                className="form-select"
                style={{ width: 'auto', padding: '6px 10px' }}
                value={limit}
                onChange={(e) => {
                  setLimit(Number(e.target.value));
                  setPage(1);
                }}
                aria-label="Rows per page"
              >
                <option value={5}>5</option>
                <option value={10}>10</option>
                <option value={20}>20</option>
              </select>
              <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                Page {page} of {totalPages}
              </span>
            </div>

            <div className="page-buttons">
              <button
                type="button"
                className="page-btn"
                disabled={page <= 1 || loading}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Prev
              </button>
              {pageNumbers.map((num) => (
                <button
                  type="button"
                  key={num}
                  className={`page-btn ${num === page ? 'active' : ''}`}
                  disabled={loading}
                  onClick={() => setPage(num)}
                >
                  {num}
                </button>
              ))}
              <button
                type="button"
                className="page-btn"
                disabled={page >= totalPages || loading}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next
              </button>
            </div>
          </div>
        </div>
      </main>

      <StudentModal
        isOpen={modalState.isOpen}
        mode={modalState.mode}
        student={modalState.student}
        onClose={() => setModalState({ isOpen: false, mode: 'add', student: null })}
        onSave={handleSaveStudent}
      />

      {confirmDelete && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card" style={{ maxWidth: '440px' }}>
            <h2 style={{ margin: '0 0 10px' }}>Confirm Delete</h2>
            <p style={{ margin: '0 0 20px', color: 'var(--text-secondary)' }}>
              Are you sure you want to permanently remove{' '}
              <strong style={{ color: 'var(--text-primary)' }}>{confirmDelete.name}</strong>?
              This action cannot be undone.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setConfirmDelete(null)}
                disabled={deleting}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={handleDeleteConfirmed}
                disabled={deleting}
              >
                {deleting ? 'Deleting...' : 'Delete Student'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div
          className={`toast ${toast.type === 'error' ? 'toast-error' : 'toast-success'}`}
          role="status"
        >
          {toast.text}
        </div>
      )}
    </>
  );
}
