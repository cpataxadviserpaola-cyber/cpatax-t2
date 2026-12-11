import { StrictMode } from 'react';
import { prerenderToNodeStream } from 'react-dom/static';
import { StaticRouter } from 'react-router';
import App from './App.jsx';
import { buildDayKey, setBuildDay } from './hooks/useToday.js';

// Draws a page's HTML at build time (see scripts/seo-pages.js), so it shows before the site's
// script has downloaded; the script then takes it over (src/main.jsx). Waits for each page's
// own code, so the whole page is drawn. `url` includes the site's base folder; `date` is the
// day the page is drawn for, returned as `day` for #root's data-date (src/hooks/useToday.js).
export async function render(url, date) {
  setBuildDay(date);
  const errors = [];
  const { prelude } = await prerenderToNodeStream(
    <StrictMode>
      <StaticRouter basename={import.meta.env.BASE_URL} location={url}>
        <App />
      </StaticRouter>
    </StrictMode>,
    {
      onError: (error) => errors.push(error),
      // Write every part of the page in place. React otherwise moves big parts to the end
      // of the HTML with a script to put them back, which helps a page sent in pieces, not a
      // file sent whole.
      progressiveChunkSize: Infinity,
    },
  );
  let html = '';
  for await (const chunk of prelude) html += chunk;
  if (errors.length) throw errors[0];
  return { html, day: buildDayKey() };
}
