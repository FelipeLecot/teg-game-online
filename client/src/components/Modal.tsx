import React from 'react';

type Props = {
  title?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  onClose?: () => void;
  wide?: boolean;
  dismissable?: boolean;
};

export default function Modal({ title, children, footer, onClose, wide, dismissable = true }: Props) {
  const close = () => {
    if (dismissable) onClose?.();
  };

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <section
        className={`modal-card${wide ? ' modal-wide' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={typeof title === 'string' ? title : undefined}
      >
        {(title || (dismissable && onClose)) && (
          <header className="modal-header">
            <h2>{title}</h2>
            {dismissable && onClose && (
              <button className="icon-button" onClick={close} aria-label="Close">
                ×
              </button>
            )}
          </header>
        )}
        <div className="modal-body">{children}</div>
        {footer && <footer className="modal-footer">{footer}</footer>}
      </section>
    </div>
  );
}
