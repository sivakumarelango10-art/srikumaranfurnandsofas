'use client';

import { useId } from 'react';

interface ChoiceProps<T extends string> {
  legend: string;
  options: { value: T; label: string; picture?: React.ReactNode }[];
  value: T;
  onChange: (value: T) => void;
  /** Lays the options out, for example grid-cols-3. */
  className?: string;
}

/** One choice from a few. Real radio buttons, so arrow keys work. */
export function Choice<T extends string>({ legend, options, value, onChange, className = 'grid-cols-3' }: ChoiceProps<T>) {
  const name = useId();
  return (
    <fieldset>
      <legend className="font-medium">{legend}</legend>
      <div className={`mt-3 grid pt-px pl-px ${className}`}>
        {options.map((option) => (
          <label
            key={option.value}
            className="-mt-px -ml-px flex min-h-12 cursor-pointer flex-col items-center justify-center gap-1.5 border border-teal/25 px-2 py-2.5 text-center leading-tight transition-colors duration-200 hover:bg-linen has-checked:border-teal has-checked:bg-teal has-checked:text-ivory has-focus-visible:relative has-focus-visible:z-1 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-teal"
          >
            <input type="radio" name={name} value={option.value} checked={option.value === value} onChange={() => onChange(option.value)} className="sr-only" />
            {option.picture}
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
