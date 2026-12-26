'use client';

import { useId } from 'react';

interface RangeProps {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  /** Adds buttons for one centimetre at a time, which a finger on the slider cannot manage. */
  exact?: boolean;
}

/** A size, chosen along a tape measure. */
export function Range({ label, value, min, max, onChange, exact = false }: RangeProps) {
  const id = useId();
  const feet = value / 30.48;
  const inches = Math.round((feet % 1) * 12);
  const imperial = `${Math.floor(feet) + (inches === 12 ? 1 : 0)} ft ${inches % 12} in`;
  const step = (by: 1 | -1, word: string, sign: string) => (
    <button
      type="button"
      aria-label={`${label}: 1 cm ${word}`}
      disabled={value + by < min || value + by > max}
      onClick={() => onChange(value + by)}
      className="size-12 text-2xl disabled:opacity-40"
    >
      {sign}
    </button>
  );
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <label htmlFor={id} className="font-medium">
          {label}
        </label>
        <div className="flex items-center">
          {exact && step(-1, 'less', '\u2212')}
          <output htmlFor={id} className="tabular-nums">
            {value} cm <span className="text-stone">({imperial})</span>
          </output>
          {exact && step(1, 'more', '+')}
        </div>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={1}
        value={value}
        aria-valuetext={`${value} centimetres, ${imperial}`}
        onChange={(event) => onChange(event.target.valueAsNumber)}
        className="tape"
        style={{ '--tick': `${(10 / (max - min)) * 100}%`, '--fill': (value - min) / (max - min) } as React.CSSProperties}
      />
    </div>
  );
}
