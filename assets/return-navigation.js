(() => {
  const site = new URL('../', document.currentScript.src);
  const back = document.querySelector('[data-return-link]');
  const fallbackLabel = back?.textContent;
  const library = document.querySelector('#results');
  const query = document.querySelector('#search');
  const capability = document.querySelector('#domain');
  const storageKey = 'portfolio-return:' + site.pathname;
  const navigationType = performance.getEntriesByType('navigation')[0]?.type;

  function sitePage(url) {
    if (url.origin !== site.origin || !url.pathname.startsWith(site.pathname)) return false;
    const path = url.pathname.slice(site.pathname.length);
    return /^(?:(?:cases\/)?[a-z0-9-]+\.html)?$/.test(path);
  }

  function withoutHash(href) {
    const url = new URL(href);
    url.hash = '';
    return url.href;
  }

  // A referrer alone cannot distinguish an ordinary visit from a new tab.
  // Bound the one-use marker to an actual same-tab link and both documents.
  try {
    const pending = JSON.parse(sessionStorage.getItem(storageKey));
    sessionStorage.removeItem(storageKey);
    if (back && navigationType === 'navigate' && pending && document.referrer &&
        pending.to === withoutHash(location.href) &&
        Date.now() - pending.time < 30000 &&
        withoutHash(pending.from) === withoutHash(document.referrer) &&
        sitePage(new URL(pending.from))) {
      history.replaceState({ ...history.state, portfolioBack: 1 }, '');
    }
  } catch {
    // The static link remains available when browser storage is restricted.
  }

  if (back && history.state?.portfolioBack) back.textContent = '← Back';

  let libraryTimer;
  function rememberLibrary() {
    clearTimeout(libraryTimer);
    const portfolioLibrary = { query: query.value, capability: capability.value, scroll: scrollY };
    try {
      history.replaceState({ ...history.state, portfolioLibrary }, '');
    } catch {
      // Filtering and navigation still work if the browser limits history writes.
    }
  }

  function scheduleLibrarySave() {
    clearTimeout(libraryTimer);
    libraryTimer = setTimeout(rememberLibrary, 350);
  }

  if (library) {
    history.scrollRestoration = 'manual';
    query.addEventListener('input', scheduleLibrarySave);
    capability.addEventListener('change', scheduleLibrarySave);
    window.addEventListener('scroll', scheduleLibrarySave, { passive: true });
  }

  let nextPage;
  let nextAnchor;
  let markerTimer;
  window.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.altKey ||
        event.ctrlKey || event.metaKey || event.shiftKey) return;
    const link = event.target.closest('a[href]');
    if (!link || (link.target && link.target !== '_self') || link.hasAttribute('download')) return;

    // Save before traversal. WebKit may expose the incoming entry during pagehide.
    if (library) rememberLibrary();

    if (link === back && history.state?.portfolioBack) {
      event.preventDefault();
      history.go(-history.state.portfolioBack);
      return;
    }
    const target = new URL(link.href);
    if (link === back || !sitePage(target)) return;
    if (withoutHash(target.href) === withoutHash(location.href)) {
      if (target.href !== location.href && history.state?.portfolioBack) {
        nextAnchor = { href: target.href, distance: history.state.portfolioBack + 1 };
      }
      return;
    }
    nextPage = target.href;
    clearTimeout(markerTimer);
    markerTimer = setTimeout(() => { nextPage = undefined; }, 30000);
  });

  window.addEventListener('hashchange', () => {
    // A case contents link adds a same-document history entry.
    if (nextAnchor?.href === location.href && !history.state?.portfolioBack) {
      history.replaceState({ ...history.state, portfolioBack: nextAnchor.distance }, '');
    }
    nextAnchor = undefined;
    if (back) back.textContent = history.state?.portfolioBack ? '← Back' : fallbackLabel;
  });

  window.addEventListener('pagehide', () => {
    clearTimeout(libraryTimer);
    if (!nextPage) return;
    try {
      sessionStorage.setItem(storageKey, JSON.stringify({
        from: location.href,
        to: withoutHash(nextPage),
        time: Date.now(),
      }));
    } catch {
      // Ordinary links still work without session storage.
    }
    nextPage = undefined;
    clearTimeout(markerTimer);
  });

  if (library) {
    window.addEventListener('pageshow', () => {
      const saved = history.state?.portfolioLibrary;
      if (!saved) return;
      query.value = saved.query;
      capability.value = saved.capability;
      query.dispatchEvent(new Event('input'));
      scrollTo(0, saved.scroll);
    });
  }
})();
