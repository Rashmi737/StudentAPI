import { useEffect, useState } from 'react';

export default function StudentModal({ isOpen, mode, student, onClose, onSave }) {
  const [name, setName] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [marks, setMarks] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (mode === 'edit' && student) {
      setName(student.name || '');
      setRollNumber(student.rollNumber || '');
      setEmail(student.email || '');
      setMessage(student.message || '');
      setIsActive(student.isActive !== undefined ? student.isActive : true);
      setMarks(
        Array.isArray(student.marks)
          ? student.marks.map((m) => ({
              subject: m.subject || '',
              score: String(m.score ?? ''),
            }))
          : []
      );
    } else {
      setName('');
      setRollNumber('');
      setEmail('');
      setMessage('');
      setIsActive(true);
      setMarks([{ subject: 'DBMS', score: '' }]);
    }
  }, [isOpen, mode, student]);

  if (!isOpen) return null;

  const handleAddMarkRow = () => {
    setMarks((prev) => [...prev, { subject: '', score: '' }]);
  };

  const handleRemoveMarkRow = (idx) => {
    setMarks((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleMarkChange = (idx, field, value) => {
    setMarks((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, [field]: value } : row))
    );
  };

  const validMarksPreview = marks
    .filter((m) => m.subject.trim() && m.score !== '' && !Number.isNaN(Number(m.score)))
    .map((m) => Number(m.score));
  const avgPreview =
    validMarksPreview.length > 0
      ? (
          validMarksPreview.reduce((sum, val) => sum + val, 0) /
          validMarksPreview.length
        ).toFixed(1)
      : '0.0';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!name.trim()) {
      setError('Student name is required.');
      return;
    }

    const cleanedMarks = [];
    for (const row of marks) {
      const hasSubject = row.subject.trim().length > 0;
      const hasScore = row.score !== '' && row.score !== null;
      if (!hasSubject && !hasScore) continue;
      if (!hasSubject) {
        setError('Each mark row must have a subject name.');
        return;
      }
      const numScore = Number(row.score);
      if (Number.isNaN(numScore) || numScore < 0 || numScore > 100) {
        setError(`Score for ${row.subject.trim()} must be between 0 and 100.`);
        return;
      }
      cleanedMarks.push({
        subject: row.subject.trim(),
        score: numScore,
      });
    }

    const payload = {
      name: name.trim(),
      rollNumber: rollNumber.trim() || undefined,
      email: email.trim() || undefined,
      message: message.trim() || undefined,
      isActive,
      marks: cleanedMarks,
    };

    try {
      setSubmitting(true);
      await onSave(payload);
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to save student.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-card">
        <div className="modal-header">
          <h2 style={{ margin: 0 }}>
            {mode === 'edit' ? 'Edit Student Record' : 'Add New Student'}
          </h2>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={onClose}
            disabled={submitting}
          >
            Close
          </button>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="modal-name">
              Full Name *
            </label>
            <input
              id="modal-name"
              className="form-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter student full name"
              required
            />
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '12px',
            }}
          >
            <div className="form-group">
              <label className="form-label" htmlFor="modal-roll">
                Roll Number
              </label>
              <input
                id="modal-roll"
                className="form-input mono"
                value={rollNumber}
                onChange={(e) => setRollNumber(e.target.value)}
                placeholder="e.g. STU2025031"
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="modal-email">
                Email
              </label>
              <input
                id="modal-email"
                type="email"
                className="form-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@example.edu"
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="modal-message">
              Notes (Optional)
            </label>
            <input
              id="modal-message"
              className="form-input"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Optional academic note"
            />
          </div>

          <div className="form-group">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '6px',
              }}
            >
              <span className="form-label">
                Inline Marks Editor (Avg: <strong style={{ color: '#5eead4' }}>{avgPreview}</strong>)
              </span>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={handleAddMarkRow}
              >
                + Add Subject
              </button>
            </div>

            <div className="marks-editor-list">
              {marks.length === 0 && (
                <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                  No subjects added yet. Click &ldquo;+ Add Subject&rdquo; to enter marks.
                </p>
              )}
              {marks.map((row, idx) => (
                <div className="mark-row" key={idx}>
                  <input
                    className="form-input"
                    placeholder="Subject (e.g. DBMS)"
                    value={row.subject}
                    onChange={(e) => handleMarkChange(idx, 'subject', e.target.value)}
                  />
                  <input
                    className="form-input mono"
                    type="number"
                    min="0"
                    max="100"
                    step="0.5"
                    placeholder="0-100"
                    value={row.score}
                    onChange={(e) => handleMarkChange(idx, 'score', e.target.value)}
                  />
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => handleRemoveMarkRow(idx)}
                    title="Remove subject"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="form-group" style={{ flexDirection: 'row', alignItems: 'center', gap: '10px' }}>
            <input
              id="modal-active"
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              style={{ width: '18px', height: '18px', accentColor: 'var(--teal)' }}
            />
            <label htmlFor="modal-active" className="form-label" style={{ margin: 0, cursor: 'pointer' }}>
              Active Student Enrollment
            </label>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' }}>
            <button
              type="button"
              className="btn btn-outline"
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting
                ? 'Saving...'
                : mode === 'edit'
                  ? 'Save Changes (PUT)'
                  : 'Create Student'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
