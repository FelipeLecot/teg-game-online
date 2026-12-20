import React from 'react';
import { useI18n } from '../lib/i18n.tsx';

export function Toast({
  message,
  onDismiss,
}: {
  message: string | null;
  onDismiss: () => void;
}) {
  const { t } = useI18n();

  React.useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(onDismiss, 6000);
    return () => window.clearTimeout(timer);
  }, [message, onDismiss]);

  if (!message) return null;

  return (
    <div className="toast" role="alert">
      <span>{message}</span>
      <button type="button" className="icon-button" onClick={onDismiss} aria-label={t('close')}>
        ×
      </button>
    </div>
  );
}
