import { CheckCircle2, Moon, Sun, X } from 'lucide-react';
import { useTheme } from '../App';

export function Button({ variant = 'primary', size, className = '', type = 'button', ...props }) {
  return (
    <button
      type={type}
      className={`btn btn-${variant}${size ? ` btn-${size}` : ''}${className ? ` ${className}` : ''}`}
      {...props}
    />
  );
}

export function Card({ className = '', children, ...props }) {
  return <section className={`card${className ? ` ${className}` : ''}`} {...props}>{children}</section>;
}

export function Badge({ tone = 'primary', className = '', children, ...props }) {
  return <span className={`badge badge-${tone}${className ? ` ${className}` : ''}`} {...props}>{children}</span>;
}

export function Input({ label, id, hint, className = '', ...props }) {
  return (
    <div className={`form-group${className ? ` ${className}` : ''}`}>
      {label && <label className="form-label" htmlFor={id}>{label}</label>}
      <input id={id} className="form-input" {...props} />
      {hint && <span className="form-hint">{hint}</span>}
    </div>
  );
}

export function Modal({ title, description, compact = false, onClose, children, labelledBy }) {
  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose?.();
      }}
    >
      <section
        className={`modal-card${compact ? ' modal-compact' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
      >
        {(title || onClose) && (
          <header className="modal-header">
            <div>
              {title && <h2 className="modal-title" id={labelledBy}>{title}</h2>}
              {description && <p className="modal-description">{description}</p>}
            </div>
            {onClose && (
              <button type="button" className="icon-button" onClick={onClose} aria-label="Close dialog">
                <X size={18} />
              </button>
            )}
          </header>
        )}
        {children}
      </section>
    </div>
  );
}

export function Toast({ type = 'success', children }) {
  const Icon = type === 'error' ? X : CheckCircle2;
  return (
    <div className={`toast toast-${type}`} role={type === 'error' ? 'alert' : 'status'}>
      <Icon size={18} aria-hidden="true" />
      <span>{children}</span>
    </div>
  );
}

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const Icon = theme === 'light' ? Moon : Sun;
  return (
    <button
      type="button"
      className="icon-button"
      onClick={toggleTheme}
      aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
      title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
    >
      <Icon size={18} aria-hidden="true" />
    </button>
  );
}

export function Brand({ subtitle = 'Student Management System', className = '' }) {
  return (
    <span className={`brand${className ? ` ${className}` : ''}`}>
      <span className="brand-mark" aria-hidden="true">
        <span style={{ fontSize: '.78rem', fontWeight: 800, letterSpacing: '-.08em' }}>SM</span>
      </span>
      <span className="brand-copy">
        Student Management System
        <span className="brand-sub">{subtitle}</span>
      </span>
    </span>
  );
}
