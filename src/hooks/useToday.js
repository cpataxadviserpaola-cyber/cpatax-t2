import { useSyncExternalStore } from 'react';

// Today's date (midnight, local time), for anything shown that depends on it: the next IRS
// deadline, the tax calendar, the footer's year.
//
// Each page's HTML is built ahead of time (scripts/seo-pages.js) for the day of the build,
// and #root carries that day in data-date. When the site's script takes over such a page, it
// first draws it for that same day, so it matches the HTML it takes over, and then redraws it
// for today. Pages drawn in the browser alone use today straight away.

const toKey = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

let buildDay = toKey(new Date());

// Called before building the pages, with the day they're built for.
export function setBuildDay(date) {
  buildDay = toKey(date);
}

export const buildDayKey = () => buildDay;

const subscribe = () => () => {};
const today = () => toKey(new Date());
const pageDay = () =>
  (typeof document === 'undefined' ? buildDay : document.getElementById('root')?.dataset.date) ?? today();

export default function useToday() {
  const [year, month, day] = useSyncExternalStore(subscribe, today, pageDay).split('-').map(Number);
  return new Date(year, month - 1, day);
}
