import type { CSSProperties, KeyboardEvent } from 'react';
import type { ClientGameState } from '@teg/shared';
import { useI18n } from '../../lib/i18n.tsx';
import { colorHex, countryById, playerById } from '../../lib/gameUtils.ts';
import {
  STANDARD_BRIDGES,
  STANDARD_MAP_GEOMETRY,
  STANDARD_MAP_VIEWBOX,
  type Point,
} from '../../lib/standardMapGeometry.ts';

type Props = {
  state: ClientGameState;
  youId?: string;
  previewId?: string;
  selectedOrigin?: string;
  selectedTarget?: string;
  targets: Set<string>;
  effectTargets?: Set<string>;
  neighborIds: Set<string>;
  onCountryClick: (countryId: string) => void;
  onPreviewStart: (countryId: string) => void;
  onPreviewEnd: (countryId: string) => void;
  disabled: boolean;
};

const mixHex = (foreground: string, background: string, ratio: number): string => {
  const parse = (hex: string): [number, number, number] => {
    const clean = hex.replace('#', '');
    const full =
      clean.length === 3
        ? clean
            .split('')
            .map((char) => char + char)
            .join('')
        : clean;
    return [
      parseInt(full.slice(0, 2), 16),
      parseInt(full.slice(2, 4), 16),
      parseInt(full.slice(4, 6), 16),
    ];
  };
  const [fr, fg, fb] = parse(foreground);
  const [br, bg, bb] = parse(background);
  const channel = (front: number, back: number) =>
    Math.round(front * ratio + back * (1 - ratio))
      .toString(16)
      .padStart(2, '0');
  return `#${channel(fr, br)}${channel(fg, bg)}${channel(fb, bb)}`;
};

const pointString = (points: Point[]): string =>
  points.map(([x, y]) => `${x},${y}`).join(' ');

const labelLines = (name: string): string[] => {
  const words = name.trim().split(/\s+/);
  if (words.length > 1 && name.length > 9) {
    const middle = Math.ceil(words.length / 2);
    return [words.slice(0, middle).join(' '), words.slice(middle).join(' ')];
  }
  return [name];
};

export default function StandardMap({
  state,
  youId,
  previewId,
  selectedOrigin,
  selectedTarget,
  targets,
  effectTargets,
  neighborIds,
  onCountryClick,
  onPreviewStart,
  onPreviewEnd,
  disabled,
}: Props) {
  const { t, lang } = useI18n();

  const handleKeyDown = (event: KeyboardEvent<SVGGElement>, countryId: string) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onCountryClick(countryId);
    }
  };

  const countryFill = (playerId?: string): string => {
    const owner = playerId ? playerById(state, playerId) : undefined;
    return owner ? mixHex(colorHex(owner.color), '#121923', 0.34) : '#1b2634';
  };

  return (
    <svg
      className="standard-map"
      viewBox={`0 0 ${STANDARD_MAP_VIEWBOX.width} ${STANDARD_MAP_VIEWBOX.height}`}
      role="group"
      aria-label={t('mapMode')}
    >
      <g className="map-bridges" aria-hidden="true">
        {STANDARD_BRIDGES.map((bridge) => (
          <g key={`${bridge.a}-${bridge.b}`}>
            <polygon points={pointString(bridge.halfA)} fill={countryFill(state.owners[bridge.a])} />
            <polygon points={pointString(bridge.halfB)} fill={countryFill(state.owners[bridge.b])} />
          </g>
        ))}
      </g>

      {Object.entries(STANDARD_MAP_GEOMETRY).map(([id, item]) => {
        const country = countryById(state, id);
        if (!country) return null;
        const ownerId = state.owners[id];
        const owner = ownerId ? playerById(state, ownerId) : undefined;
        const isMine = ownerId === youId;
        const isOrigin = selectedOrigin === id;
        const isTarget = selectedTarget === id;
        const isValidTarget = targets.has(id);
        const isEffectTarget = effectTargets?.has(id) ?? false;
        const isNeighbor = neighborIds.has(id);
        const isPreviewed = previewId === id;
        const name = country.name[lang];
        const lines = labelLines(name);
        const fontSize = lines.length > 1 ? 13.5 : name.length > 9 ? 12 : 15.5;
        const fill = owner
          ? mixHex(colorHex(owner.color), '#121923', isMine ? 0.5 : 0.34)
          : '#1b2634';
        const label = `${name}: ${owner?.name ?? t('unclaimed')}`;

        return (
          <g
            key={id}
            className={[
              'map-country',
              owner ? 'owned' : '',
              isMine ? 'mine' : '',
              isPreviewed ? 'previewed' : '',
              isOrigin ? 'selected-origin' : '',
              isTarget ? 'selected-target' : '',
              isValidTarget ? 'valid-target' : '',
              isEffectTarget ? 'effect-target' : '',
              isNeighbor ? 'neighbor-preview' : '',
              owner?.eliminated ? 'owner-eliminated' : '',
            ]
              .filter(Boolean)
              .join(' ')}
            style={{ '--owner': colorHex(owner?.color) } as CSSProperties}
            role="button"
            tabIndex={0}
            aria-label={label}
            aria-disabled={disabled || undefined}
            aria-pressed={isOrigin || isTarget}
            onClick={() => onCountryClick(id)}
            onKeyDown={(event) => handleKeyDown(event, id)}
            onMouseEnter={() => onPreviewStart(id)}
            onMouseLeave={() => onPreviewEnd(id)}
            onFocus={() => onPreviewStart(id)}
            onBlur={() => onPreviewEnd(id)}
          >
            <title>{label}</title>
            {item.polygons.map((polygon, index) => (
              <polygon key={index} points={pointString(polygon)} fill={fill} />
            ))}
            {lines.map((line, index) => (
              <text
                key={line}
                className="map-country-label"
                x={item.center[0]}
                y={item.center[1] + (index - (lines.length - 1) / 2) * fontSize * 1.05}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={fontSize}
              >
                {line}
              </text>
            ))}
          </g>
        );
      })}
    </svg>
  );
}
