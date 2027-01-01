import React from 'react';
import type { DiceCard as DiceCardType } from '@teg/shared';

type Props = {
  values: DiceCardType;
  index?: number;
  total?: number;
  selected?: boolean;
  disabled?: boolean;
  compact?: boolean;
  onClick?: () => void;
};

const DiceCard = ({
  values,
  selected = false,
  disabled = false,
  compact = false,
  onClick,
}: Props) => {
  const average = (values[0] + values[1] + values[2]) / 3;
  const hue = Math.round(218 - average * 24);

  return (
    <button
      type="button"
      className={`dice-card${selected ? ' selected' : ''}${compact ? ' compact' : ''}`}
      style={{ '--hue': hue } as React.CSSProperties}
      onClick={onClick}
      disabled={disabled || !onClick}
      aria-pressed={selected}
      aria-label={`Dice card ${values.join('-')}`}
    >
      <span className="dice-values">
        {values.map((value, valueIndex) => (
          <span key={valueIndex}>{value}</span>
        ))}
      </span>
      <span className="dice-id">{values.join('')}</span>
    </button>
  );
};

export default DiceCard;
