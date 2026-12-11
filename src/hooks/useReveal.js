import { useEffect } from 'react';
import { useLocation } from 'react-router';

// The first page a visit opens shows whatever is already on screen straight away; only
// what's further down waits to rise in. Hiding what's on screen and fading it in made the
// page count as shown (to browsers, and Google's page speed measurements) a second later,
// and the page's built HTML, which shows everything, would flash.
let firstPage = true;

// Adds `is-visible` to each `.reveal` element the first time it scrolls into view, so
// sections can rise in (see "Scroll reveal" in styles.css). Runs again on every page change.
export default function useReveal() {
  const { pathname } = useLocation();

  useEffect(() => {
    if (!('IntersectionObserver' in window)) return undefined;
    const showOnScreenNow = firstPage;
    firstPage = false;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '0px 0px -6% 0px', threshold: 0.08 },
    );

    const onScreen = (node) => {
      const box = node.getBoundingClientRect();
      return box.top < window.innerHeight && box.bottom > 0;
    };
    const watch = (root) =>
      root.querySelectorAll('.reveal:not(.is-visible)').forEach((node) => {
        // `is-instant` turns off the fade, which would otherwise still run.
        if (showOnScreenNow && onScreen(node)) node.classList.add('is-visible', 'is-instant');
        else observer.observe(node);
      });
    watch(document);
    document.documentElement.classList.add('has-reveal');

    // A page's code may download after this has run (every page but Home), and the page is
    // drawn then, so also watch for `.reveal` elements added later.
    const additions = new MutationObserver((mutations) => {
      mutations.forEach((mutation) =>
        mutation.addedNodes.forEach((node) => {
          if (node.nodeType !== Node.ELEMENT_NODE) return;
          if (node.matches('.reveal:not(.is-visible)')) {
            if (showOnScreenNow && onScreen(node)) node.classList.add('is-visible', 'is-instant');
            else observer.observe(node);
          }
          watch(node);
        }),
      );
    });
    additions.observe(document.body, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
      additions.disconnect();
    };
  }, [pathname]);
}
