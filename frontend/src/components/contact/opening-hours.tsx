'use client';

import { useSyncExternalStore } from 'react';
import { clock, openNow } from '@/lib/opening-times';
import { openingTimes } from '@/content/business';

const everyMinute = (onChange: () => void) => {
  const timer = setInterval(onChange, 60_000);
  return () => clearInterval(timer);
};

/** The week's hours. What is true right now is added in the browser, because the page itself may be stored for a while. */
export function OpeningHours() {
  const minute = useSyncExternalStore(everyMinute, () => Math.floor(Date.now() / 60_000), () => null);
  const now = minute === null ? null : openNow(new Date(minute * 60_000));
  return (
    <>
      <p className="min-h-8 text-lead">{now?.text}</p>
      <table className="mt-4 w-full max-w-[24rem]">
        <caption className="sr-only">Opening hours, India time</caption>
        <tbody>
          {openingTimes.map(({ day, opens, closes }, index) => (
            <tr key={day} className={`border-t border-teal/20 ${now?.today === index ? 'font-medium' : 'text-stone'}`}>
              <th scope="row" className="py-2 text-left [font-weight:inherit]">
                {day}
              </th>
              <td className="py-2 text-right tabular-nums">
                {clock(opens)} to {clock(closes)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
