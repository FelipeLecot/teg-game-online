import type { ClientGameState } from '@teg/shared';
import { useI18n } from '../../lib/i18n.tsx';
import {
  continentById,
  objectiveProgress,
  playerById,
} from '../../lib/gameUtils.ts';

export default function ObjectiveCard({
  state,
  youId,
}: {
  state: ClientGameState;
  youId?: string;
}) {
  const { t, lang } = useI18n();
  const objective = state.you?.objective;
  if (!youId || !objective) return null;

  const progress = objectiveProgress(state, youId, objective);
  const complete = progress.length > 0 && progress.every((item) => item.done);

  return (
    <section className="panel objective-panel">
      <header className="panel-header">
        <h2>{t('objective')}</h2>
        {complete && <span className="badge success">{t('objectiveDone')}</span>}
      </header>
      <p className="objective-description">{objective.description[lang]}</p>
      <ul className="objective-progress">
        {progress.map((item, index) => {
          let label = t('countries');
          if (item.condition.type === 'countries') {
            label = continentById(state, item.condition.continentId)?.name[lang] ?? label;
          } else if (item.condition.type === 'any') {
            label = t('totalCountries');
          } else if (item.condition.type === 'cluster') {
            label = t('connectedCountries');
          } else if (item.condition.type === 'destroy') {
            const target = playerById(state, item.condition.targetPlayerId);
            label = t('destroyTarget', { name: target?.name ?? '—' });
          }
          const percent = item.target > 0 ? Math.min(100, (item.current / item.target) * 100) : 0;
          const current = Math.min(item.current, item.target);
          return (
            <li key={index} className={item.done ? 'done' : ''}>
              <div className="progress-label">
                <span>{label}</span>
                <strong>
                  {item.condition.type === 'destroy'
                    ? item.done
                      ? t('targetEliminated')
                      : '0/1'
                    : `${current}/${item.target}`}
                </strong>
              </div>
              <div className="progress-track">
                <span style={{ width: `${item.condition.type === 'destroy' ? (item.done ? 100 : 0) : percent}%` }} />
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
