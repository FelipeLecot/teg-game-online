import type { CSSProperties } from 'react';
import type { ClientGameState } from '@teg/shared';
import { useI18n } from '../../lib/i18n.tsx';
import {
  colorHex,
  controlsContinent,
  countryById,
  modifierScopeIcon,
  modifiersForCountry,
  playerById,
  validAttackTargets,
} from '../../lib/gameUtils.ts';

type Props = {
  state: ClientGameState;
  youId?: string;
  selectedOrigin?: string;
  selectedTarget?: string;
  effectTargets?: Set<string>;
  onCountryClick: (countryId: string) => void;
  disabled: boolean;
};

export default function Board({
  state,
  youId,
  selectedOrigin,
  selectedTarget,
  effectTargets,
  onCountryClick,
  disabled,
}: Props) {
  const { t, lang } = useI18n();
  const targets = new Set(youId ? validAttackTargets(state, youId, selectedOrigin) : []);

  return (
    <div className="board">
      {state.continents.map((continent) => {
        const controller = state.players.find(
          (player) => !player.eliminated && controlsContinent(state, player.id, continent.id),
        );
        return (
          <section className="continent" key={continent.id}>
            <header className="continent-header">
              <div>
                <h2>{continent.name[lang]}</h2>
                <span className="continent-meta">
                  {continent.countries.length} {t('countries').toLowerCase()} · {t('bonus', { bonus: continent.bonus })}
                </span>
              </div>
              {controller && (
                <span
                  className="continent-controller"
                  style={{ borderColor: colorHex(controller.color) }}
                  title={`${controller.name} ${t('controls')}`}
                >
                  <span
                    className="dot"
                    style={{ background: colorHex(controller.color) }}
                  />
                  {controller.name}
                </span>
              )}
            </header>
            <div className="country-grid">
              {continent.countries.map((countryId) => {
                const country = countryById(state, countryId);
                if (!country) return null;
                const ownerId = state.owners[countryId];
                const owner = playerById(state, ownerId);
                const isMine = ownerId === youId;
                const isOrigin = selectedOrigin === countryId;
                const isTarget = selectedTarget === countryId;
                const isValidTarget = targets.has(countryId);
                const isEffectTarget = effectTargets?.has(countryId) ?? false;
                const modifiers = modifiersForCountry(state, countryId);

                return (
                  <button
                    type="button"
                    key={countryId}
                    className={[
                      'country-tile',
                      isMine ? 'mine' : 'enemy',
                      isOrigin ? 'selected-origin' : '',
                      isTarget ? 'selected-target' : '',
                      isValidTarget ? 'valid-target' : '',
                      isEffectTarget ? 'effect-target' : '',
                      owner?.eliminated ? 'owner-eliminated' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    style={
                      {
                        '--owner': colorHex(owner?.color),
                        '--owner-soft': `${colorHex(owner?.color)}33`,
                      } as CSSProperties
                    }
                    onClick={() => onCountryClick(countryId)}
                    disabled={disabled}
                    title={`${country.name[lang]} — ${owner?.name ?? '—'}`}
                  >
                    <span className="country-owner-dot" />
                    <span className="country-name">{country.name[lang]}</span>
                    {modifiers.length > 0 && (
                      <span className="country-modifiers">
                        {modifiers.map((modifier) => (
                          <span
                            key={modifier.id}
                            className={`modifier-chip${modifier.value > 0 ? ' positive' : ' negative'}`}
                            title={modifier.label[lang]}
                          >
                            {modifier.value > 0 ? '+' : ''}
                            {modifier.value}
                            {modifierScopeIcon(modifier.scope)}
                          </span>
                        ))}
                      </span>
                    )}
                    {isOrigin && <span className="country-tag">{t('fromCountry')}</span>}
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
