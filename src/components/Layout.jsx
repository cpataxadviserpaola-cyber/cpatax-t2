import { Suspense, useEffect } from 'react';
import { Outlet } from 'react-router';
import ScrollManager from './ScrollManager.jsx';
import PageSeo from './PageSeo.jsx';
import Header from './Header.jsx';
import Footer from './Footer.jsx';
import useReveal from '../hooks/useReveal.js';

// Shown together with the first page (it sits beside it in the same Suspense), so once the
// browser has drawn that page it lets the analytics and Clarity scripts download (see
// loadTags in index.html). Fetched any earlier, they held up the page's first screen.
function LoadTagsAfterFirstPage() {
  useEffect(() => {
    requestAnimationFrame(() => setTimeout(() => window.loadTags?.()));
  }, []);
  return null;
}

export default function Layout() {
  useReveal();

  return (
    <>
      <ScrollManager />
      <PageSeo />
      <a className="skip-link" href="#main">Skip to Main Content</a>
      <Header />
      <main id="main">
        {/* A page's code (every page but Home) downloads the first time it's opened; until then
            the page keeps its height so the footer doesn't jump up. */}
        <Suspense fallback={<div className="page-loading" aria-busy="true" />}>
          <Outlet />
          <LoadTagsAfterFirstPage />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
