import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Badge, Button, Modal } from './UI';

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
          ? student.marks.map((mark) => ({
              subject: mark.subject || '',
              score: String(mark.score ?? ''),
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

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, submitting]);

  if (!isOpen) return null;

  const handleAddMarkRow = () => setMarks((current) => [...current, { subject: '', score: '' }]);
  const handleRemoveMarkRow = (index) => setMarks((current) => current.filter((_, rowIndex) => rowIndex !== index));
  const handleMarkChange = (index, field, value) => {
    setMarks((current) => current.map((row, rowIndex) => rowIndex === index ? { ...row, [field]: value } : row));
  };

  const validMarksPreview = marks
    .filter((mark) => mark.subject.trim() && mark.score !== '' && !Number.isNaN(Number(mark.score)))
    .map((mark) => Number(mark.score));
  const avgPreview = validMarksPreview.length
    ? (validMarksPreview.reduce((sum, score) => sum + score, 0) / validMarksPreview.length).toFixed(1)
    : '0.0';

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (name.trim().length < 2) {
      setError('Student name must be at least 2 characters.');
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
      cleanedMarks.push({ subject: row.subject.trim(), score: numScore });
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
    <Modal
      title={mode === 'edit' ? 'Edit student record' : 'Add a student'}
      description="Keep student details and academic progress up to date."
      onClose={() => !submitting && onClose()}
      labelledBy="student-modal-title"
    >
      {error && <div className="alert alert-error" role="alert">{error}</div>}
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label className="form-label" htmlFor="modal-name">Full name <span aria-hidden="true">*</span></label>
          <input id="modal-name" className="form-input" value={name} onChange={(event) => setName(event.target.value)} placeholder="Enter student full name" required minLength={2} maxLength={100} autoComplete="name" />
        </div>
        <div className="form-section-title">Contact & enrollment</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
          <div className="form-group">
            <label className="form-label" htmlFor="modal-roll">Roll number</label>
            <input id="modal-roll" className="form-input mono" value={rollNumber} onChange={(event) => setRollNumber(event.target.value)} placeholder="e.g. STU2025031" />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="modal-email">Email address</label>
            <input id="modal-email" type="email" className="form-input" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="student@example.edu" autoComplete="email" />
          </div>
        </div>
        <div className="form-group">
          <label className="form-label" htmlFor="modal-message">Notes <span className="form-hint">(optional)</span></label>
          <textarea id="modal-message" className="form-textarea" value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Add an academic note" maxLength={1000} />
        </div>

        <div className="form-section-title">
          <span>Academic marks <Badge tone="teal">Average {avgPreview}%</Badge></span>
          <Button type="button" variant="outline" size="sm" onClick={handleAddMarkRow}><Plus size={15} /> Add subject</Button>
        </div>
        <div className="marks-editor-list">
          {marks.length === 0 && <p className="form-hint">No subjects added yet. Add a subject to record marks.</p>}
          {marks.map((row, index) => (
            <div className="mark-row" key={index}>
              <input className="form-input" aria-label={`Subject name ${index + 1}`} placeholder="Subject (e.g. DBMS)" value={row.subject} onChange={(event) => handleMarkChange(index, 'subject', event.target.value)} />
              <input className="form-input mono" aria-label={`Score for subject ${index + 1}`} type="number" min="0" max="100" step="0.5" placeholder="0–100" value={row.score} onChange={(event) => handleMarkChange(index, 'score', event.target.value)} />
              <button type="button" className="icon-button danger" onClick={() => handleRemoveMarkRow(index)} aria-label={`Remove subject ${index + 1}`} title="Remove subject"><Trash2 size={15} /></button>
            </div>
          ))}
        </div>

        <label className="enrollment-toggle">
          <input type="checkbox" checked={isActive} onChange={(event) => setIsActive(event.target.checked)} />
          <span>Active student enrollment</span>
        </label>

        <div className="modal-actions">
          <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>Cancel</Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? <><span className="spinner" /> Saving…</> : mode === 'edit' ? 'Save changes' : 'Create student'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
