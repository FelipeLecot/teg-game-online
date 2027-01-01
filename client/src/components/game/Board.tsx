import { useState, type CSSProperties } from 'react';
import type { ClientGameState } from '@teg/shared';
import { useI18n } from '../../lib/i18n.tsx';
import {
  colorHex,
  controlsContinent,
  countryById,
  playerById,
  validAttackTargets,
} from '../../lib/gameUtils.ts';
import { STANDARD_MAP_GEOMETRY_BY_ID } from '../../lib/standardMapGeometry.ts';
import StandardMap from './StandardMap.tsx';

type Props = {
  state: ClientGameState;
  youId?: string;
  selectedOrigin?: string;
  selectedTarget?: string;
  effectTargets?: Set<string>;
  onCountryClick: (countryId: string) => void;
  disabled: boolean;
};

const playerInitials = (name: string | undefined): string => {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return parts[0].slice(0, 2).toUpperCase();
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
  const [previewId, setPreviewId] = useState<string | undefined>();
  const targets = new Set(youId ? validAttackTargets(state, youId, selectedOrigin) : []);
  const previewCountryId = previewId ?? selectedOrigin ?? selectedTarget;
  const previewCountry = previewCountryId ? countryById(state, previewCountryId) : undefined;
  const previewOwner = previewCountry
    ? playerById(state, state.owners[previewCountry.id])
    : undefined;
  const neighborIds = new Set(previewCountry?.neighbors ?? []);
  const useDrawnMap =
    state.mapMode === 'standard' &&
    state.countries.length > 0 &&
    state.countries.every((country) => STANDARD_MAP_GEOMETRY_BY_ID.has(country.id));

  return (
    <div className="board-shell">
      <div className="board-preview">
        {previewCountry
          ? t('bordersPreview', {
              country: previewCountry.name[lang],
              owner: previewOwner?.name ?? t('unclaimed'),
              names: previewCountry.neighbors
                .map((neighborId) => countryById(state, neighborId)?.name[lang] ?? neighborId)
                .join(', '),
            })
          : t('bordersHint')}
      </div>
      {useDrawnMap ? (
        <StandardMap
          state={state}
          youId={youId}
          previewId={previewId}
          selectedOrigin={selectedOrigin}
          selectedTarget={selectedTarget}
          targets={targets}
          effectTargets={effectTargets}
          neighborIds={neighborIds}
          onCountryClick={onCountryClick}
          onPreviewStart={setPreviewId}
          onPreviewEnd={(countryId) =>
            setPreviewId((current) => (current === countryId ? undefined : current))
          }
          disabled={disabled}
        />
      ) : (
        <div className="board">
        {state.continents.map((continent, index) => {
          const controller = state.players.find(
            (player) => !player.eliminated && controlsContinent(state, player.id, continent.id),
          );
          return (
            <section className={`continent continent-slot-${index}`} key={continent.id}>
              <header className="continent-header">
                <div>
                  <h2>{continent.name[lang]}</h2>
                  <span className="continent-meta">
                    {continent.countries.length} {t('countries').toLowerCase()} ·{' '}
                    {t('bonus', { bonus: continent.bonus })}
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
                  const isNeighbor = neighborIds.has(countryId);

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
                        isNeighbor ? 'neighbor-preview' : '',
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
                      onMouseEnter={() => setPreviewId(countryId)}
                      onMouseLeave={() =>
                        setPreviewId((current) => (current === countryId ? undefined : current))
                      }
                      onFocus={() => setPreviewId(countryId)}
                      onBlur={() =>
                        setPreviewId((current) => (current === countryId ? undefined : current))
                      }
                      aria-disabled={disabled || undefined}
                      aria-pressed={isOrigin || isTarget}
                      aria-label={`${country.name[lang]}: ${owner?.name ?? t('unclaimed')}`}
                      title={`${country.name[lang]}: ${owner?.name ?? t('unclaimed')}`}
                    >
                      {owner && (
                        <span className="country-owner-badge" aria-hidden="true">
                          {playerInitials(owner.name)}
                        </span>
                      )}
                      <span className="country-name">{country.name[lang]}</span>
                      {isOrigin && <span className="country-tag">{t('fromCountry')}</span>}
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
        </div>
      )}
    </div>
  );
}
