import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import App from './App.jsx';
import './styles.css';

const root = document.getElementById('root');
const app = (
  <StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <App />
    </BrowserRouter>
  </StrictMode>
);

// Built pages arrive already drawn (scripts/seo-pages.js), so the script takes over the HTML
// that's there. The dev server's page and 404.html arrive empty, and are drawn here.
if (root.firstChild) hydrateRoot(root, app);
else createRoot(root).render(app);
