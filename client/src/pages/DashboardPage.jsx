import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity, ChevronLeft, ChevronRight, GraduationCap, LayoutDashboard,
  LogOut, Menu, Plus, Power, Search, ShieldCheck, SlidersHorizontal,
  SquarePen, Trash2, Users,
} from 'lucide-react';
import {
  clearAuthSession, createStudent, deleteStudent, getAllStudents,
  getStoredUser, getToken, patchStudent, updateStudent,
} from '../api/studentService';
import StudentModal from '../components/StudentModal';
import { Badge, Button, Modal, ThemeToggle, Toast } from '../components/UI';

function initials(name = '') {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0] || '').join('').toUpperCase() || 'ST';
}

function StudentSkeleton() {
  return (
    <div aria-label="Loading student records" aria-busy="true">
      {Array.from({ length: 6 }, (_, index) => (
        <div className="skeleton-row" key={index}>
          <div className="skeleton skeleton-avatar" />
          <div className="skeleton-lines">
            <div className="skeleton skeleton-line" style={{ width: '76%' }} />
            <div className="skeleton skeleton-line" style={{ width: '58%' }} />
          </div>
          <div className="skeleton skeleton-line" style={{ width: '13%', marginLeft: 'auto' }} />
          <div className="skeleton skeleton-line" style={{ width: '10%' }} />
          <div className="skeleton skeleton-line" style={{ width: '12%' }} />
        </div>
      ))}
    </div>
  );
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const [user, setUser] = useState(() => getStoredUser());
  const [students, setStudents] = useState([]);
  const [summaryStudents, setSummaryStudents] = useState(null);
  const [summaryRefresh, setSummaryRefresh] = useState(0);
  const [metricsError, setMetricsError] = useState('');
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [sort, setSort] = useState('-enrolledAt');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [modalState, setModalState] = useState({ isOpen: false, mode: 'add', student: null });
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const showToast = useCallback((type, text) => setToast({ type, text }), []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!getToken()) {
      navigate('/login', { replace: true });
    } else {
      setUser(getStoredUser());
    }
  }, [navigate]);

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
      const res = await getAllStudents({ page, limit, search: debouncedSearch, sort });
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

  useEffect(() => {
    let active = true;
    if (!getToken()) return undefined;
    getAllStudents({ page: 1, limit: 100, search: debouncedSearch, sort })
      .then((res) => {
        if (active) {
          setSummaryStudents(res.data || []);
          setMetricsError('');
        }
      })
      .catch((err) => {
        if (active) {
          setSummaryStudents(null);
          setMetricsError(err.message || 'Could not load student summaries.');
        }
      });
    return () => { active = false; };
  }, [debouncedSearch, sort, total, summaryRefresh]);

  const metrics = summaryStudents || students;
  const activeCount = useMemo(() => metrics.filter((student) => student.isActive).length, [metrics]);
  const inactiveCount = metrics.length - activeCount;
  const averageMarks = useMemo(() => (
    metrics.length
      ? (metrics.reduce((sum, student) => sum + (Number(student.avgMarks) || 0), 0) / metrics.length).toFixed(1)
      : '0.0'
  ), [metrics]);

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
    setSummaryStudents(null);
    setSummaryRefresh((current) => current + 1);
  };

  const handleToggleActive = async (student) => {
    try {
      const nextStatus = !student.isActive;
      await patchStudent(student._id, { isActive: nextStatus });
      setStudents((current) => current.map((item) => item._id === student._id ? { ...item, isActive: nextStatus } : item));
      setSummaryStudents((current) => current?.map((item) => item._id === student._id ? { ...item, isActive: nextStatus } : item) || null);
      showToast('success', `${student.name} marked as ${nextStatus ? 'Active' : 'Inactive'}.`);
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
      setSummaryStudents(null);
      setSummaryRefresh((current) => current + 1);
      if (students.length === 1 && page > 1) {
        setPage((current) => current - 1);
      } else {
        await fetchStudents();
      }
    } catch (err) {
      showToast('error', err.message || 'Could not delete student.');
      setConfirmDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  const isAdmin = user?.role === 'admin';
  const pageNumbers = useMemo(
    () => Array.from({ length: totalPages }, (_, index) => index + 1),
    [totalPages]
  );
  const closeModal = () => setModalState({ isOpen: false, mode: 'add', student: null });

  return (
    <div className="dashboard">
      {mobileNavOpen && <button className="sidebar-scrim" type="button" aria-label="Close navigation" onClick={() => setMobileNavOpen(false)} />}
      <aside className={`sidebar${mobileNavOpen ? ' open' : ''}`} aria-label="Dashboard navigation">
        <div className="sidebar-brand">
          <Link to="/" className="brand" onClick={() => setMobileNavOpen(false)}>
            <span className="brand-mark" aria-hidden="true"><GraduationCap size={21} /></span>
            <span className="brand-copy">Student Manager<span className="brand-sub">Management workspace</span></span>
          </Link>
        </div>
        <div className="sidebar-nav-label">Workspace</div>
        <nav>
          <a className="sidebar-link active" href="#overview" onClick={() => setMobileNavOpen(false)} aria-current="page">
            <LayoutDashboard size={17} /> Overview
          </a>
          <a className="sidebar-link" href="#student-records" onClick={() => setMobileNavOpen(false)}>
            <Users size={17} /> Student records
          </a>
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-user">
            <span className="sidebar-avatar">{initials(user?.name)}</span>
            <span className="sidebar-user-info">
              <span className="sidebar-user-name">{user?.name || 'Account'}</span>
              <span className="sidebar-user-role">{user?.role || 'User'} account</span>
            </span>
          </div>
          <Button variant="ghost" className="sidebar-logout" onClick={handleLogout}>
            <LogOut size={17} /> Sign out
          </Button>
        </div>
      </aside>

      <main className="dashboard-main" id="overview">
        <header className="dashboard-topbar">
          <button type="button" className="icon-button mobile-menu-button" onClick={() => setMobileNavOpen(true)} aria-label="Open navigation">
            <Menu size={19} />
          </button>
          <div className="topbar-welcome">
            <h1 className="topbar-title">Student overview</h1>
            <p className="topbar-subtitle">A clear view of your academic community</p>
          </div>
          <div className="topbar-actions">
            <div className="user-chip">
              <span className="user-chip-name">{user?.name || 'Account'}</span>
              <Badge tone={isAdmin ? 'orange' : 'teal'}>{user?.role || 'User'}</Badge>
            </div>
            <ThemeToggle />
            <button type="button" className="icon-button desktop-logout" onClick={handleLogout} aria-label="Sign out" title="Sign out">
              <LogOut size={17} />
            </button>
          </div>
        </header>

        <div className="dashboard-content">
          <section className="page-heading-row" aria-label="Dashboard heading">
            <div>
              <h2 className="page-title">Dashboard</h2>
              <p className="page-description">Manage student profiles, enrollment, and academic progress.</p>
            </div>
            <Button onClick={() => setModalState({ isOpen: true, mode: 'add', student: null })}>
              <Plus size={17} /> Add student
            </Button>
          </section>

          <section className="stats-grid" aria-label="Student statistics">
            <article className="stat-card">
              <div className="stat-top"><span className="stat-label">Total students</span><span className="stat-icon"><Users size={18} /></span></div>
              <div className="stat-value">{total}</div>
              <div className="stat-sub">{debouncedSearch ? 'Matching your search' : 'Across all student records'}</div>
            </article>
            <article className="stat-card">
              <div className="stat-top"><span className="stat-label">Active students</span><span className="stat-icon"><UserRoundCheckIcon /></span></div>
              <div className="stat-value">{activeCount}</div>
              <div className="stat-sub">{summaryStudents ? 'Currently enrolled' : 'On this page'}</div>
            </article>
            <article className="stat-card">
              <div className="stat-top"><span className="stat-label">Inactive students</span><span className="stat-icon"><Power size={18} /></span></div>
              <div className="stat-value">{inactiveCount}</div>
              <div className="stat-sub">{summaryStudents ? 'Not currently active' : 'On this page'}</div>
            </article>
            <article className="stat-card">
              <div className="stat-top"><span className="stat-label">Average marks</span><span className="stat-icon"><Activity size={18} /></span></div>
              <div className="stat-value">{averageMarks}<span style={{ fontSize: '.9rem', letterSpacing: 0 }}>%</span></div>
              <div className="stat-sub">{summaryStudents ? 'Average across matching students' : 'Current page average'}</div>
            </article>
          </section>
          {metricsError && <div className="alert alert-error" role="status">{metricsError}</div>}

          <section className="card table-card" id="student-records" aria-labelledby="student-table-title">
            <div className="table-card-header">
              <div>
                <h2 className="table-heading" id="student-table-title">Student records</h2>
                <p className="table-heading-sub">{total} {total === 1 ? 'student' : 'students'} in this view</p>
              </div>
              <Badge tone="primary"><GraduationCap size={13} /> Records</Badge>
            </div>

            <div className="toolbar">
              <div className="toolbar-filters">
                <div className="input-wrap search-box">
                  <Search size={17} className="input-leading" aria-hidden="true" />
                  <input
                    type="search"
                    className="form-input"
                    placeholder="Search by student name…"
                    value={searchInput}
                    onChange={(event) => setSearchInput(event.target.value)}
                    aria-label="Search students by name"
                  />
                </div>
                <div className="input-wrap">
                  <SlidersHorizontal size={16} className="input-leading" aria-hidden="true" />
                  <select
                    className="form-select"
                    value={sort}
                    onChange={(event) => { setSort(event.target.value); setPage(1); }}
                    aria-label="Sort students"
                  >
                    <option value="-enrolledAt">Newest enrolled</option>
                    <option value="name">Name (A–Z)</option>
                    <option value="-name">Name (Z–A)</option>
                    <option value="-marks">Marks (high to low)</option>
                    <option value="marks">Marks (low to high)</option>
                  </select>
                </div>
              </div>
            </div>

            {error && <div className="alert alert-error" role="alert" style={{ margin: '0 20px 15px' }}>{error}</div>}
            <div className="table-wrap">
              {loading ? (
                <StudentSkeleton />
              ) : students.length === 0 ? (
                <div className="empty-state">
                  <span className="empty-icon"><GraduationCap size={25} /></span>
                  <h3>No students found</h3>
                  <p>{debouncedSearch ? 'Try another name or clear your search to see more records.' : 'Add your first student to begin building your records.'}</p>
                  {!debouncedSearch && <Button size="sm" className="empty-action" onClick={() => setModalState({ isOpen: true, mode: 'add', student: null })}><Plus size={15} /> Add a student</Button>}
                </div>
              ) : (
                <table className="students-table">
                  <thead>
                    <tr>
                      <th scope="col">Student</th>
                      <th scope="col">Roll number</th>
                      <th scope="col">Subject marks</th>
                      <th scope="col">Average</th>
                      <th scope="col">Status</th>
                      <th scope="col"><span className="sr-only">Actions</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {students.map((student) => {
                      const average = Math.max(0, Math.min(100, Number(student.avgMarks) || 0));
                      return (
                        <tr key={student._id}>
                          <td>
                            <div className="student-cell">
                              <span className="student-avatar" aria-hidden="true">{initials(student.name)}</span>
                              <span>
                                <span className="student-name">{student.name}</span>
                                <span className="student-email">{student.email || 'No email provided'}</span>
                                {student.message && <span className="student-note" title={student.message}>{student.message}</span>}
                              </span>
                            </div>
                          </td>
                          <td className="mono">{student.rollNumber || '—'}</td>
                          <td>
                            {student.marks?.length ? (
                              <div className="marks-pills">
                                {student.marks.map((mark, index) => <span className="mark-pill" key={`${mark.subject}-${index}`}>{mark.subject}: {mark.score}</span>)}
                              </div>
                            ) : <span className="form-hint">No marks added</span>}
                          </td>
                          <td className="average-cell">
                            <span className="average-value"><span>{average.toFixed(1)}%</span></span>
                            <span className="progress-track" aria-label={`Average marks ${average.toFixed(1)} percent`}><span className="progress-fill" style={{ display: 'block', width: `${average}%` }} /></span>
                          </td>
                          <td><Badge tone={student.isActive ? 'success' : 'muted'}>{student.isActive ? 'Active' : 'Inactive'}</Badge></td>
                          <td>
                            <div className="row-actions">
                              <button type="button" className="icon-button" onClick={() => setModalState({ isOpen: true, mode: 'edit', student })} aria-label={`Edit ${student.name}`} title="Edit student">
                                <SquarePen size={16} />
                              </button>
                              <button type="button" className="icon-button" onClick={() => handleToggleActive(student)} aria-label={`Mark ${student.name} ${student.isActive ? 'inactive' : 'active'}`} title={`Mark ${student.isActive ? 'inactive' : 'active'}`}>
                                <Power size={16} />
                              </button>
                              {isAdmin && (
                                <button type="button" className="icon-button danger" onClick={() => setConfirmDelete(student)} aria-label={`Delete ${student.name}`} title="Delete student">
                                  <Trash2 size={16} />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>

            <footer className="table-footer">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <label className="pagination-info" htmlFor="rows-per-page">Rows per page</label>
                <select
                  id="rows-per-page"
                  className="form-select"
                  style={{ width: 75, minHeight: 34, padding: '5px 8px', fontSize: '.78rem' }}
                  value={limit}
                  onChange={(event) => { setLimit(Number(event.target.value)); setPage(1); }}
                  aria-label="Rows per page"
                >
                  <option value={5}>5</option><option value={10}>10</option><option value={20}>20</option>
                </select>
                <span className="pagination-info">Page {page} of {totalPages}</span>
              </div>
              <div className="pagination-controls" aria-label="Pagination">
                <button type="button" className="page-btn" aria-label="Previous page" disabled={page <= 1 || loading} onClick={() => setPage((current) => Math.max(1, current - 1))}><ChevronLeft size={17} /></button>
                {pageNumbers.map((number) => (
                  <button type="button" key={number} className={`page-btn${number === page ? ' active' : ''}`} aria-label={`Page ${number}`} aria-current={number === page ? 'page' : undefined} disabled={loading} onClick={() => setPage(number)}>{number}</button>
                ))}
                <button type="button" className="page-btn" aria-label="Next page" disabled={page >= totalPages || loading} onClick={() => setPage((current) => Math.min(totalPages, current + 1))}><ChevronRight size={17} /></button>
              </div>
            </footer>
          </section>
        </div>
      </main>

      <StudentModal isOpen={modalState.isOpen} mode={modalState.mode} student={modalState.student} onClose={closeModal} onSave={handleSaveStudent} />

      {confirmDelete && (
        <Modal
          compact
          title="Delete student?"
          description="This action cannot be undone."
          onClose={() => !deleting && setConfirmDelete(null)}
          labelledBy="delete-dialog-title"
        >
          <p style={{ margin: '0 0 20px', color: 'var(--text-secondary)', fontSize: '.88rem' }}>
            Permanently remove <strong style={{ color: 'var(--text)' }}>{confirmDelete.name}</strong> from the student records?
          </p>
          <div className="modal-actions">
            <Button variant="outline" onClick={() => setConfirmDelete(null)} disabled={deleting}>Cancel</Button>
            <Button variant="danger" onClick={handleDeleteConfirmed} disabled={deleting}>
              {deleting ? <><span className="spinner" /> Deleting…</> : <><Trash2 size={16} /> Delete student</>}
            </Button>
          </div>
        </Modal>
      )}
      {toast && <Toast type={toast.type}>{toast.text}</Toast>}
    </div>
  );
}

function UserRoundCheckIcon() {
  return <ShieldCheck size={18} />;
}
