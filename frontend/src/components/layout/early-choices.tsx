'use client';

import { useEffect } from 'react';

/**
 * On a slow connection people move a slider or pick an option before the scripts have arrived. The browser shows
 * their choice, but React does not know about it. This repeats each such choice once React is listening.
 */
export function EarlyChoices() {
  useEffect(() => {
    const inputs = [...document.querySelectorAll('input')];
    const chosen = inputs.filter(({ type, checked, defaultChecked }) => checked !== defaultChecked && (type === 'checkbox' || (type === 'radio' && checked)));
    for (const input of inputs) if (input.type === 'radio' || input.type === 'checkbox') input.checked = input.defaultChecked;
    for (const input of chosen) input.click();

    // React only reports a value that differs from the last one it saw, so it is shown the original one first.
    const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
    for (const input of inputs) {
      const { type, value, defaultValue } = input;
      if (type !== 'range' || value === defaultValue) continue;
      input.value = defaultValue;
      setValue.call(input, value);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }
  }, []);
  return null;
}
