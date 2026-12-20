import React from 'react';
import { useI18n } from '../lib/i18n.tsx';

type Props = {
  title?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  onClose?: () => void;
  wide?: boolean;
  dismissable?: boolean;
};

const FOCUSABLE_SELECTOR = [
  'button:not([disabled])',
  '[href]',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

const modalStack: symbol[] = [];

export default function Modal({ title, children, footer, onClose, wide, dismissable = true }: Props) {
  const { t } = useI18n();
  const cardRef = React.useRef<HTMLElement>(null);
  const titleId = React.useId();
  const onCloseRef = React.useRef(onClose);
  const dismissableRef = React.useRef(dismissable);
  onCloseRef.current = onClose;
  dismissableRef.current = dismissable;

  React.useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const card = cardRef.current;
    const token = Symbol('modal');
    modalStack.push(token);
    card?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (modalStack[modalStack.length - 1] !== token) return;
      if (event.key === 'Escape') {
        if (dismissableRef.current && onCloseRef.current) {
          event.preventDefault();
          onCloseRef.current();
        }
        return;
      }
      if (event.key !== 'Tab') return;
      const nodes = card
        ? Array.from(card.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
            (node) => node.getClientRects().length > 0,
          )
        : [];
      if (nodes.length === 0) {
        event.preventDefault();
        card?.focus();
        return;
      }
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      const active = document.activeElement;
      if (event.shiftKey) {
        if (active === first || active === card || !card?.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (active === last || active === card || !card?.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown, true);
    return () => {
      document.removeEventListener('keydown', handleKeyDown, true);
      const index = modalStack.lastIndexOf(token);
      if (index >= 0) modalStack.splice(index, 1);
      previous?.focus?.();
    };
  }, []);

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
        ref={cardRef}
        className={`modal-card${wide ? ' modal-wide' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        tabIndex={-1}
      >
        {(title || (dismissable && onClose)) && (
          <header className="modal-header">
            <h2 id={titleId}>{title}</h2>
            {dismissable && onClose && (
              <button type="button" className="icon-button" onClick={close} aria-label={t('close')}>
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
