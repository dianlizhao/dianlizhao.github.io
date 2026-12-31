// Visitor statistics (Google Analytics 4), opt-in only.
// Nothing is requested from Google until the visitor chooses Accept.
// Never offered where the browser sends Global Privacy Control.
// To switch everything off: set enabled to false. The banner disappears too.
(() => {
  const CONFIG = {
    enabled: true,
    measurementId: 'G-GY4F304T54',
    hostname: 'dianlizhao.github.io',
    choiceDays: 365,
    cookieSeconds: 34128000, // 395 days
    notice: 1, // version of the banner text; listed in CONSENT-NOTICES.md. A new version asks everyone again
    campaigns: { // the only campaign labels that are passed on
      utm_source: ['linkedin'],
      utm_medium: ['social'],
      utm_campaign: ['insights', 'book_launch'],
      utm_content: ['announcement', 'continuous-capability', 'customer-expectations', 'customer-story-workflow', 'decision-support', 'developer-patterns', 'focused-quality-diagnostic', 'information-integration', 'payment-controls', 'quality-judgment', 'review-sequencing', 'risk-tolerance', 'settlement-operations', 'strategic-engagement', 'writing-with-ais', 'ai-authority', 'how-would-we-know', 'more-work-more-people', 'time-ai-saves', 'who-answers-for-the-number', 'who-trains-new-hires'],
    },
    pages: ['about.html', 'case-library.html', 'cases/continuous-capability.html', 'cases/customer-expectations.html', 'cases/customer-story-workflow.html', 'cases/decision-support.html', 'cases/developer-patterns.html', 'cases/focused-quality-diagnostic.html', 'cases/information-integration.html', 'cases/payment-controls.html', 'cases/quality-judgment.html', 'cases/review-sequencing.html', 'cases/risk-tolerance.html', 'cases/settlement-operations.html', 'cases/strategic-engagement.html', 'cases/writing-with-ais.html', 'index.html', 'insights.html', 'privacy.html', 'questions/ai-authority.html', 'questions/how-would-we-know.html', 'questions/more-work-more-people.html', 'questions/time-ai-saves.html', 'questions/who-answers-for-the-number.html', 'questions/who-trains-new-hires.html', 'rights.html'], // filled in by apply.py
  };
  const ID = CONFIG.measurementId;
  if (!CONFIG.enabled || !/^G-[A-Z0-9]{4,}$/.test(ID) || location.hostname !== CONFIG.hostname) return;

  const KEY = 'portfolio-analytics-choice';
  const root = new URL('../', document.currentScript.src);
  let active = false;
  let started = false;
  let sealed = false;
  let activeId = '';
  let refused = false; // Decline was chosen here but could not be saved

  // --- Choice -------------------------------------------------------------
  function blocked() {
    if (navigator.globalPrivacyControl) return 'Your browser sends a Global Privacy Control signal, so visitor statistics stay off.';
    // Without a place to keep the choice, a later Decline could be lost, so statistics are never offered.
    try {
      localStorage.setItem(KEY + '-test', '1');
      localStorage.removeItem(KEY + '-test');
    } catch {
      return 'This browser does not keep choices for this site, so visitor statistics stay off.';
    }
    return '';
  }
  // The saved choice: { choice, time, notice, id }. The id is a random number made when the visitor accepts.
  function readSaved() {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(KEY)); } catch { /* none */ }
    if (!saved || !['accepted', 'declined'].includes(saved.choice)) return null;
    if (saved.choice === 'accepted' && !/^[0-9a-f]{16}$/.test(saved.id)) return null;
    if (saved.notice !== CONFIG.notice) return null;
    // The time must be a real moment, not in the future, and at most a year ago.
    if (!Number.isSafeInteger(saved.time) || saved.time > Date.now()) return null;
    if (Date.now() - saved.time >= CONFIG.choiceDays * 864e5) return null;
    return saved;
  }
  function readChoice() {
    return readSaved()?.choice || null;
  }
  function saveChoice(choice) {
    const saved = { choice, time: Date.now(), notice: CONFIG.notice };
    if (choice === 'accepted') saved.id = [...crypto.getRandomValues(new Uint8Array(8))].map((n) => n.toString(16).padStart(2, '0')).join('');
    try {
      localStorage.setItem(KEY, JSON.stringify(saved));
      if (localStorage.getItem(KEY) === JSON.stringify(saved)) return true;
    } catch { /* handled below */ }
    forget(); // an earlier Accept must not outlive a choice that could not be saved
    return false;
  }
  function forget() {
    try { localStorage.removeItem(KEY); return localStorage.getItem(KEY) === null; } catch { return false; }
  }
  // The record of consent goes with every event, so no data reaches Google Analytics without it:
  // version of the question, when Accept was chosen (UTC), and the random number.
  function consentRecord(saved) {
    return 'v' + saved.notice + '_' + new Date(saved.time).toISOString().slice(0, 19) + 'Z_' + saved.id;
  }
  // Brings this page in line with the saved choice: on load, when another tab changes it,
  // when a page comes back from memory, and when the choice has run out.
  function sync(keepSettings) {
    if (refused) { stop(); return; }
    if (blocked()) {
      forget();
      stop();
      closeBanner();
      return;
    }
    const saved = readSaved();
    const choice = saved?.choice;
    // A page that is running under one Accept never goes on under another; it stays off until it is loaded again.
    if (choice !== 'accepted' || (active && saved.id !== activeId)) stop();
    else if (active) watchExpiry();
    else start(saved);
    if (!choice) { if (!banner) showBanner(false); }
    else if (!(keepSettings && banner)) closeBanner();
  }

  // --- Values that leave the browser -------------------------------------
  function page(pathname) { // only pages this site has; "/" and "/index.html" are one page
    const name = pathname.slice(root.pathname.length) || 'index.html';
    if (!CONFIG.pages.includes(name)) return root.href + '404.html';
    return root.href + (name === 'index.html' ? '' : name);
  }
  function cleanLocation() {
    if (is404) return root.href + '404.html';
    const out = new URL(page(location.pathname));
    const query = new URLSearchParams(location.search);
    for (const [name, allowed] of Object.entries(CONFIG.campaigns)) {
      const value = query.get(name);
      if (allowed.includes(value)) out.searchParams.set(name, value);
    }
    return out.href;
  }
  function cleanReferrer() {
    try {
      const from = new URL(document.referrer);
      return from.origin === location.origin ? page(from.pathname) : from.protocol + '//' + from.host + '/';
    } catch {
      return '';
    }
  }

  const main = document.querySelector('main');
  const contentId = main?.dataset.contentId;
  const contentType = main?.dataset.contentType;
  const is404 = main?.dataset.page === '404';

  function gtag() { window.dataLayer.push(arguments); }
  function send(name, params) {
    if (active && (blocked() || readChoice() !== 'accepted' || readSaved().id !== activeId)) sync();
    if (active) gtag('event', name, params);
  }

  // Google's tag holds events for a few seconds before sending them. This tells the browser itself to refuse
  // requests to other sites from this page, so what was still waiting is dropped. It lasts until the next page load.
  function seal() {
    if (sealed || !started) return;
    sealed = true;
    const rule = document.createElement('meta');
    rule.httpEquiv = 'Content-Security-Policy';
    rule.content = "connect-src 'self'; img-src 'self' data:";
    document.head.append(rule);
  }
  let expiry;
  function watchExpiry() { // a page can stay open past the day the choice runs out
    clearTimeout(expiry);
    if (!active) return;
    const saved = readSaved();
    const left = saved ? saved.time + CONFIG.choiceDays * 864e5 - Date.now() : 0;
    if (left <= 0) sync(); else expiry = setTimeout(watchExpiry, Math.min(left, 864e5));
  }
  function start(saved) {
    // Google's tag keeps the record it was started with, so a page is started once, under one record.
    if (started || sealed || saved?.choice !== 'accepted') return;
    started = true;
    window['ga-disable-' + ID] = false;
    active = true;
    activeId = saved.id;
    watchExpiry();
    window.dataLayer = window.dataLayer || [];
    gtag('consent', 'default', {
      ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
      analytics_storage: 'granted',
    });
    gtag('js', new Date());
    const config = {
      page_location: cleanLocation(),
      page_referrer: cleanReferrer(),
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      cookie_expires: CONFIG.cookieSeconds,
      consent_record: consentRecord(saved),
    };
    if (new URLSearchParams(location.search).get('analytics_debug') === '1') config.debug_mode = true;
    gtag('config', ID, config); // sends the one page_view
    const tag = document.createElement('script');
    tag.async = true;
    tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID;
    document.head.append(tag);
    if (is404) send('site_404', {});
    if (contentId) send('content_open', { content_id: contentId, content_type: contentType });
    watchScroll();
    watchBook();
  }
  function stop() {
    active = false;
    clearTimeout(expiry);
    window['ga-disable-' + ID] = true;
    seal();
    if (started) gtag('consent', 'update', { analytics_storage: 'denied' });
    for (const part of document.cookie.split('; ')) {
      const name = part.split('=')[0];
      if (!/^_ga(_|$)/.test(name)) continue;
      for (const domain of ['', '; domain=' + location.hostname, '; domain=.' + location.hostname]) {
        document.cookie = name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + domain;
      }
    }
  }

  // --- Links --------------------------------------------------------------
  function placement(link) {
    const inside = [
      ['header', 'header'], ['footer', 'footer'], ['.return-navigation', 'back_link'],
      ['#book', 'book'], ['#questions', 'home_insights'], ['#cases', 'home_cases'],
      ['#contact', 'home_contact'], ['#how-i-work', 'how_i_work'], ['#results', 'case_list'],
      ['.insight-list', 'insight_list'], ['.discussion', 'discussion'],
      ['.article-links', 'article_end'],
    ];
    for (const [selector, name] of inside) if (link.closest(selector)) return name;
    return contentId ? 'article' : 'page';
  }
  function target(url) {
    let path = url.pathname.slice(root.pathname.length).replace(/\.html$/, '');
    if (path === '' || path === 'index') path = 'home';
    const section = /^#(book|how-i-work|cases|questions|contact)$/.exec(url.hash);
    return (path + (section ? '#' + section[1] : '')).slice(0, 100);
  }
  function onLink(event) {
    if (!active || (event.type === 'auxclick' && event.button !== 1)) return;
    const link = event.target.closest?.('a[href]');
    if (!link) return;
    const url = new URL(link.href, location.href);
    const where = placement(link);
    if (link.dataset.store) {
      send('book_store_click', {
        book_id: link.dataset.book, store: link.dataset.store,
        edition_language: link.dataset.editionLanguage, book_format: link.dataset.bookFormat,
        placement: where,
      });
    } else if (url.protocol === 'mailto:' || url.protocol === 'tel:') {
      send('contact_click', { contact_type: url.protocol.slice(0, -1), placement: where });
    } else if (/(^|\.)linkedin\.com$/.test(url.hostname)) {
      if (url.pathname.startsWith('/in/')) send('linkedin_profile_click', { placement: where });
      else if (contentId) send('linkedin_discussion_click', { content_id: contentId, placement: where });
    } else if (url.origin === root.origin && url.pathname.startsWith(root.pathname)) {
      const id = target(url);
      if (id === 'insights' && where === 'home_insights') send('all_insights_click', { placement: where });
      else send('navigation_click', { target_id: id, placement: where });
    }
  }
  document.addEventListener('click', onLink, true);
  document.addEventListener('auxclick', onLink, true);

  // --- Reading and book section ------------------------------------------
  function watchScroll() {
    const body = document.querySelector('[data-article-body]');
    if (!body || !contentId) return;
    const end = body.querySelector('[data-article-end]');
    const reached = new Set();
    function check() {
      if (!active || document.visibilityState !== 'visible') return;
      const box = body.getBoundingClientRect();
      const bottom = end ? end.getBoundingClientRect().top : box.bottom;
      const share = (innerHeight - box.top) / (bottom - box.top) * 100;
      for (const depth of [50, 90]) {
        if (share < depth || reached.has(depth)) continue;
        reached.add(depth);
        send('content_scroll', {
          content_id: contentId, content_type: contentType, depth_percent: String(depth),
        });
      }
      if (reached.size === 2) removeEventListener('scroll', check);
    }
    // Counted only once the visitor scrolls, so a tall screen alone is not reading.
    addEventListener('scroll', check, { passive: true });
  }
  function watchBook() {
    const book = document.querySelector('[data-book-section]');
    if (!book || !('IntersectionObserver' in window)) return;
    let timer;
    let inView = false;
    // The full second must be unbroken, with the page in front.
    function restart() {
      clearTimeout(timer);
      if (!inView || document.visibilityState !== 'visible') return;
      timer = setTimeout(() => {
        const box = book.getBoundingClientRect();
        const shown = Math.min(box.bottom, innerHeight) - Math.max(box.top, 0);
        if (!active || document.visibilityState !== 'visible' || shown < box.height / 2) return;
        observer.disconnect();
        document.removeEventListener('visibilitychange', restart);
        send('book_section_view', { placement: 'home' });
      }, 1000);
    }
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.intersectionRatio >= 0.5;
      restart();
    }, { threshold: [0, 0.5] });
    observer.observe(book);
    document.addEventListener('visibilitychange', restart);
  }

  // --- Banner -------------------------------------------------------------
  let banner;
  function choose(choice) {
    // Accept while already on changes nothing: the first record and its date stand.
    if (choice === 'accepted' && active && !blocked() && readSaved()?.id === activeId) { closeBanner(); return; }
    const run = started;
    closeBanner();
    if (choice !== 'accepted') {
      stop();
      if (!choice || saveChoice(choice)) return;
      refused = true;
      showBanner(true, forget()
        ? 'This browser could not save your choice. Visitor statistics are off on this page, and the site will ask you again.'
        : 'This browser could not save your choice. Visitor statistics are off on this page. To keep them off, please clear this site’s data in your browser settings.');
      return;
    }
    if (run) stop(); // never carry on under another record
    refused = false;
    // An Accept already given in another tab stands; otherwise this is a new one.
    if (blocked() || (readChoice() !== 'accepted' && !saveChoice('accepted'))) {
      showBanner(true, blocked() || 'This browser could not save your choice, so visitor statistics stay off.');
    } else if (run) location.reload();
    else start(readSaved());
  }
  function closeBanner() {
    if (!banner) return;
    const hadFocus = banner.contains(document.activeElement);
    banner.remove();
    banner = undefined;
    document.body.style.paddingBottom = '';
    if (hadFocus && opener) opener.focus();
  }
  function showBanner(focus, message) {
    if (banner) { banner.querySelector('button').focus(); return; }
    banner = document.createElement('section');
    banner.className = 'analytics-choice';
    banner.setAttribute('aria-label', 'Privacy settings');
    const text = document.createElement('p');
    const off = message || blocked();
    text.append(off ? off + ' ' : 'May I use Google Analytics cookies to see which pages people find useful? This site does not load Google Analytics unless you accept. ');
    const more = document.createElement('a');
    more.href = new URL('privacy.html', root).href;
    more.textContent = 'Privacy Policy';
    text.append(more);
    const buttons = document.createElement('div');
    for (const [label, choice] of off ? [['OK', '']] : [['Decline', 'declined'], ['Accept', 'accepted']]) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      button.addEventListener('click', () => choose(choice));
      buttons.append(button);
    }
    banner.append(text, buttons);
    document.body.prepend(banner);
    document.body.style.paddingBottom = banner.offsetHeight + 'px';
    if (focus) banner.querySelector('button').focus();
  }
  let opener;
  for (const slot of document.querySelectorAll('[data-analytics-settings]')) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'analytics-settings';
    button.textContent = 'Privacy settings';
    button.addEventListener('click', () => { opener = button; showBanner(true); });
    slot.append(button);
    slot.hidden = false;
  }

  sync();
  addEventListener('storage', (event) => { if (event.key === KEY || event.key === null) sync(); });
  addEventListener('pageshow', (event) => { if (event.persisted) sync(true); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') sync(true); });
})();
