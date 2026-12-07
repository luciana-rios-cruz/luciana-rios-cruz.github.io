
(() => {
  if (document.querySelector('#portfolio-privacy')) return;
  const id = 'G-DR3Q05WZBG';
  const disable = 'ga-disable-' + id;
  const key = 'portfolio-analytics-consent-v3';
  const cloudflare = document.getElementById('portfolio-cloudflare')?.content.querySelector('script');
  let cloudflareTag;
  const blockCookie = 'portfolio-privacy-block';
  const categoriesList = ['analytics', 'media'];
  const blockedHere = new Set();
  const preferenceChannel = typeof BroadcastChannel === 'function'
    ? new BroadcastChannel('portfolio-privacy-withdrawal') : null;
  let needsReload = false;

  function blockedCategories() {
    const prefix = blockCookie + '=';
    const value = document.cookie.split('; ').find(cookie => cookie.startsWith(prefix));
    return new Set([...blockedHere, ...(value?.slice(prefix.length).split(',') || [])]);
  }

  function writeBlockCookie(blocks) {
    document.cookie = blockCookie + '=' + [...blocks].join(',') +
      '; Path=/; SameSite=Lax; Max-Age=' + (blocks.size ? '31536000' : '0') +
      (location.protocol === 'https:' ? '; Secure' : '');
  }

  function guardedChoice(saved) {
    const blocks = blockedCategories();
    return {
      analytics: blocks.has('analytics') ? false : saved.analytics,
      media: blocks.has('media') ? false : saved.media
    };
  }

  function readChoice() {
    try {
      const saved = JSON.parse(localStorage.getItem(key));
      if (typeof saved?.analytics === 'boolean' && typeof saved.media === 'boolean') return guardedChoice(saved);
      const previous = localStorage.getItem('portfolio-analytics-consent-v2') ||
        (localStorage.getItem('portfolio-analytics-consent-v1') === 'reject' ? 'reject' : null);
      return guardedChoice({analytics: previous === 'accept' || previous === 'reject' ? previous === 'accept' : null, media: null});
    } catch { return {analytics: null, media: null}; }
  }

  function startCloudflare() {
    if (!cloudflare || cloudflareTag) return;
    cloudflareTag = document.createElement('script');
    for (const {name, value} of cloudflare.attributes) cloudflareTag.setAttribute(name,value);
    cloudflareTag.referrerPolicy = 'no-referrer';
    document.body.append(cloudflareTag);
  }
  const denied = {analytics_storage:'denied', ad_storage:'denied', ad_user_data:'denied', ad_personalization:'denied'};
  const titles = {
    carrier:'Manufacturing Automation — Carrier SUMCHX-400',
    'machine-vision':'Machine Vision for Robotic Pick-and-Place — Cognex & xArm',
    puzzlebot:'Gripper Design & Puzzlebot Inspection',
    'computed-torque':'Computed Torque Control of a Two-Link Robot in ROS',
    'sign-classification':'Sign Classification with Deep Learning',
    'scale-tractor':'Autonomous Scale Tractor — John Deere',
    'hydraulic-attachment':'Hydraulic Cutting Attachment — John Deere',
    'cab-climate':'Tractor Cab Climate Control — John Deere'
  };
  const entry = document.currentScript.src;
  const policyURL = new URL('privacy.html', entry);
  const preview = document.querySelector('.project-route-active') || document.querySelector('.project-preview:target');
  const filename = location.pathname.split('/').pop() || 'index.html';
  const candidate = preview?.id || filename.replace(/\.html$/, '');
  const project = Object.hasOwn(titles, candidate) ? candidate : '';
  const pageType = project ? (preview ? 'preview' : 'case_study') : filename === 'background.html' ? 'background' : filename === 'privacy.html' ? 'privacy' : 'home';
  const pageLocation = new URL(preview && project ? 'anatomy-review/index.html?project=' + project : project ? project + '.html' : pageType === 'home' ? 'index.html' : pageType + '.html', entry).href;
  function readCampaign() {
    const query = new URLSearchParams(location.search);
    const fields = {utm_source:'campaign_source', utm_medium:'campaign_medium', utm_campaign:'campaign_name', utm_content:'campaign_content'};
    const campaign = {};
    for (const [parameter, field] of Object.entries(fields)) {
      const values = query.getAll(parameter);
      if (values.length !== 1) continue;
      const value = values[0];
      // Accept short campaign slugs, never free text, URLs, email or long numeric identifiers.
      if (/^[a-z][a-z0-9]*(?:[-_][a-z0-9]+)*$/i.test(value) && value.length <= 48 && !/\d{7}/.test(value)) {
        campaign[field] = value;
      }
    }
    return campaign;
  }
  const context = project ? {project_id:project, project_name:titles[project], page_type:pageType} : {page_type:pageType};
  const pageTitle = project ? titles[project] : {home:'Engineering Portfolio', background:'My Background', privacy:'Privacy Policy'}[pageType];
  const cleanLabel = text => text.trim().replace(/\s+/g,' ').slice(0,100);
  let granted = false, initialized = false, opened = false;
  window[disable] = true;

  const panel = document.createElement('aside');
  panel.id = 'portfolio-privacy';
  panel.hidden = true;
  panel.setAttribute('aria-labelledby','portfolio-privacy-title');
  panel.innerHTML = `
    <h2 id="portfolio-privacy-title">Privacy preferences</h2>
    <p>Optional analytics measure engagement. External media loads YouTube videos from Google.</p>
    <div class="privacy-links">
      <button type="button" class="privacy-customize" aria-expanded="false" aria-controls="privacy-categories">Customize</button>
      <a class="privacy-policy-link">Privacy Policy</a>
    </div>
    <div class="privacy-actions">
      <button type="button" data-choice="reject">Reject all</button>
      <button type="button" data-choice="accept">Accept all</button>
    </div>
    <form id="privacy-categories" hidden>
      <p>Choose each category. Unanswered categories keep their current setting or stay off.</p>
      <fieldset><legend>Analytics<span data-current="analytics"></span></legend>
        <label><input type="radio" name="analytics" value="allow"> Allow</label>
        <label><input type="radio" name="analytics" value="reject"> Reject</label>
      </fieldset>
      <fieldset><legend>External media<span data-current="media"></span></legend>
        <label><input type="radio" name="media" value="allow"> Allow</label>
        <label><input type="radio" name="media" value="reject"> Reject</label>
      </fieldset>
      <button type="submit">Save preferences</button>
    </form>
    <p class="privacy-save-status" role="status" hidden></p>`;
  panel.querySelector('a').href = policyURL.href;
  let footer = document.querySelector('footer,.site-footer');
  if (!footer) {
    footer = document.createElement('footer');
    footer.className = 'privacy-footer';
    document.body.append(footer);
  }
  const preferences = document.createElement('button');
  preferences.type = 'button';
  preferences.className = 'privacy-preferences-link';
  preferences.textContent = 'Privacy preferences';
  preferences.setAttribute('aria-controls',panel.id);
  preferences.setAttribute('aria-expanded','false');
  footer.append(preferences);
  document.body.append(panel);

  const customize = panel.querySelector('.privacy-customize');
  const categories = panel.querySelector('form');
  const actions = panel.querySelector('.privacy-actions');
  function showCategories(show) {
    categories.reset();
    categories.hidden = !show;
    actions.hidden = show;
    customize.setAttribute('aria-expanded', String(show));
    if (show) {
      for (const status of categories.querySelectorAll('[data-current]')) {
        const value = choice[status.dataset.current];
        status.textContent = value === null ? '' : value ? ' · Allowed' : ' · Blocked';
      }
      categories.querySelector('input').focus({preventScroll:true});
    }
  }
  customize.addEventListener('click', () => showCategories(categories.hidden));
  document.addEventListener('portfolio-privacy-customize', () => {
    intentListeners.abort();
    showPreferences(true);
    showCategories(true);
  });

  function showPreferences(show, focus = false) {
    showCategories(false);
    panel.hidden = !show;
    preferences.setAttribute('aria-expanded', String(show));
    if (show && focus) actions.querySelector('button').focus({preventScroll:true});
    if (!show && focus) preferences.focus({preventScroll:true});
  }
  preferences.addEventListener('click', () => {
    if (panel.hidden) intentListeners.abort();
    showPreferences(panel.hidden, panel.hidden);
  });
  panel.addEventListener('keydown', event => {
    if (event.key === 'Escape') showPreferences(false,true);
  });

  function gtag() {
    (window.dataLayer ||= []).push(arguments);
  }

  function send(name, data = {}) {
    if (granted && initialized) gtag('event',name,{
      ...context, page_location:pageLocation, page_referrer:'', page_title:pageTitle, ...data, send_to:id
    });
  }

  function removeCookies() {
    for (const cookie of document.cookie.split(';')) {
      const name = cookie.trim().split('=')[0];
      if (name !== '_ga' && !name.startsWith('_ga_')) continue;
      for (const domain of ['', '; Domain=' + location.hostname]) {
        document.cookie = name + '=; Max-Age=0; Path=/' + domain;
      }
    }
  }

  const idleLimit = 30000;
  let lastInput = -Infinity, previousTick = performance.now(), foreground = !document.hidden && document.hasFocus();
  let activeSection = '', projectTime = 0, sectionTime = 0;
  let timer;
  function sectionName() {
    if (preview) {
      const tab = preview.querySelector('[role="tab"][aria-selected="true"],.step-nav button[aria-pressed="true"],.tr-tabs [aria-selected="true"],.cc-tabs [aria-selected="true"]');
      return tab ? cleanLabel(tab.textContent) : 'Project overview';
    }
    const marker = Math.min(innerHeight * .42, 320);
    const sections = [...document.querySelectorAll('main section, main article[id]')];
    const section = sections.findLast(el => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.top <= marker && r.bottom > marker &&
        (el.hasAttribute('aria-labelledby') || el.querySelector(':scope > h2,:scope > header h2'));
    });
    const headingId = section?.getAttribute('aria-labelledby');
    const heading = (headingId && document.getElementById(headingId)) || section?.querySelector(':scope > h2,:scope > header h2');
    return heading ? cleanLabel(heading.textContent) : 'Project overview';
  }
  function flushSection() {
    if (sectionTime >= 1) send('section_active_time',{section_name:activeSection,active_time_ms:Math.round(sectionTime)});
    sectionTime = 0;
  }
  function flushProject() {
    if (projectTime >= 1) send('project_active_time',{active_time_ms:Math.round(projectTime)});
    projectTime = 0;
  }
  function tick() {
    if (!granted || !project) return;
    const now = performance.now();
    const available = Math.max(0, Math.min(now,lastInput + idleLimit) - previousTick);
    const elapsed = foreground ? Math.min(available,2000) : 0;
    previousTick = now;
    projectTime += elapsed;
    sectionTime += elapsed;
    const section = sectionName();
    if (section !== activeSection) {
      flushSection();
      activeSection = section;
    }
    if (projectTime >= 15000) flushProject();
    if (sectionTime >= 15000) flushSection();
  }
  function markActivity(event) {
    if (!event.isTrusted || !granted || !foreground) return;
    const now = performance.now();
    if (now - lastInput < 200) return;
    tick();
    lastInput = now;
  }
  for (const type of ['pointerdown','pointermove','touchstart','touchmove','keydown','wheel','scroll']) {
    window.addEventListener(type, markActivity, {capture:true, passive:true});
  }
  function syncForeground() {
    tick();
    foreground = !document.hidden && document.hasFocus();
    if (!foreground) {
      flushSection();
      flushProject();
      lastInput = -Infinity;
    }
  }
  document.addEventListener('visibilitychange',syncForeground);
  window.addEventListener('focus',syncForeground);
  window.addEventListener('blur',syncForeground);
  window.addEventListener('pagehide',() => {
    tick();
    flushSection();
    flushProject();
    foreground = false;
  });
  window.addEventListener('pageshow',syncForeground);

  function applyAnalytics(consent) {
    granted = consent === true;
    window[disable] = !granted;
    clearInterval(timer);
    projectTime = sectionTime = 0;
    lastInput = -Infinity;
    if (!granted) {
      if (initialized) {
        needsReload = true;
        // Block collection during unload, including Cloudflare's final beacon.
        const policy = document.createElement('meta');
        policy.httpEquiv = 'Content-Security-Policy';
        policy.content = "connect-src 'self' https://formspree.io; script-src 'self' https://www.youtube.com https://s.ytimg.com; img-src 'self' data: blob:";
        document.head.append(policy);
        cloudflareTag?.remove();
        gtag('consent','update',denied);
      }
      if (consent === false || initialized) removeCookies();
      return;
    }
    if (!initialized) {
      initialized = true;
      gtag('consent','default',denied);
      gtag('consent','update',{...denied,analytics_storage:'granted'});
      gtag('js',new Date());
      gtag('config',id,{
        send_page_view:false, allow_google_signals:false, allow_ad_personalization_signals:false,
        page_location:pageLocation, page_referrer:'', page_title:pageTitle,
        cookie_domain:location.hostname, cookie_path:'/', ...readCampaign()
      });
      const tag = document.createElement('script');
      tag.async = true;
      tag.referrerPolicy = 'no-referrer';
      tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
      document.head.append(tag);
    } else {
      gtag('consent','update',{...denied,analytics_storage:'granted'});
    }
    if (!opened) {
      opened = true;
      send('page_view');
      if (project) send('project_open');
    }
    foreground = !document.hidden && document.hasFocus();
    previousTick = performance.now();
    activeSection = project ? sectionName() : '';
    if (project) timer = setInterval(tick,1000);
  }
  let choice = readChoice();
  if (blockedCategories().size && categoriesList.every(name => typeof choice[name] === 'boolean')) {
    try {
      // Replace the stale preference as soon as storage becomes writable again.
      localStorage.setItem(key,JSON.stringify(choice));
    } catch { /* Continue enforcing the denial marker. */ }
  }
  applyAnalytics(choice.analytics);
  if (granted) startCloudflare();
  window.portfolioYouTube?.apply(choice.media === true);
  const decided = () => choice.analytics !== null && choice.media !== null;
  const navigationKey = 'portfolio-privacy-navigation';
  const pageKey = url => url.pathname + (url.searchParams.get('project') || '');
  let pendingNavigation;
  try {
    pendingNavigation = JSON.parse(sessionStorage.getItem(navigationKey));
    sessionStorage.removeItem(navigationKey);
  } catch { /* Scroll and same-page navigation remain available. */ }

  let revealed = false;
  const intentListeners = new AbortController();
  const signal = intentListeners.signal;
  if (decided()) intentListeners.abort();
  function revealOnIntent() {
    if (revealed || decided()) return;
    revealed = true;
    intentListeners.abort();
    showPreferences(true);
  }
  const mobilePrivacy = matchMedia('(max-width: 480px)');
  const archiveHeading = document.getElementById('archive-title');
  let waitingForDestination = false;
  function revealAfterNavigation(target) {
    waitingForDestination = true;
    const navigation = new AbortController();
    let settleTimer;
    function settled() {
      if (target) {
        const bounds = target.getBoundingClientRect();
        if (bounds.bottom <= 0 || bounds.top >= innerHeight) {
          waitingForDestination = false;
          navigation.abort();
          return;
        }
      }
      waitingForDestination = false;
      navigation.abort();
      revealOnIntent();
    }
    function scheduleSettle() {
      clearTimeout(settleTimer);
      settleTimer = setTimeout(settled,180);
    }
    navigation.signal.addEventListener('abort',() => clearTimeout(settleTimer));
    intentListeners.signal.addEventListener('abort',() => navigation.abort(),{once:true});
    window.addEventListener('scroll',scheduleSettle,{passive:true,signal:navigation.signal});
    scheduleSettle();
  }
  const linkedArrival = pendingNavigation?.page === pageKey(new URL(location.href)) &&
    Date.now() - pendingNavigation.time < 10000;
  if (mobilePrivacy.matches && !intentListeners.signal.aborted) {
    const directSection = location.hash ? document.getElementById(location.hash.slice(1)) : null;
    if (project || pageType === 'background' ||
        (pageType === 'home' && directSection && directSection.id !== 'main' &&
         !['projects','archive-title'].includes(directSection.id))) {
      revealAfterNavigation(pageType === 'home' ? directSection : null);
    }
  } else if (linkedArrival) {
    revealOnIntent();
  }
  if (archiveHeading && !intentListeners.signal.aborted) {
    const archiveObserver = new IntersectionObserver(([entry]) => {
      if (mobilePrivacy.matches && entry.isIntersecting && !waitingForDestination) revealOnIntent();
    },{threshold:.15,rootMargin:'0px 0px -' + Math.round(innerHeight * .35) + 'px 0px'});
    archiveObserver.observe(archiveHeading);
    intentListeners.signal.addEventListener('abort',() => archiveObserver.disconnect(),{once:true});
  }

  let scrollIntent;
  function armScroll() {
    if (mobilePrivacy.matches) return;
    scrollIntent = {top:window.scrollY, time:performance.now()};
  }
  window.addEventListener('wheel',event => {
    if (event.isTrusted && !event.ctrlKey && !event.shiftKey && Math.abs(event.deltaY) > Math.abs(event.deltaX)) armScroll();
  },{capture:true,passive:false,signal});
  window.addEventListener('keydown',event => {
    if (!event.isTrusted || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey ||
        event.target.closest('input,textarea,select,button,a,[contenteditable],[role="tab"],[role="slider"]')) return;
    if (['ArrowDown','ArrowUp','PageDown','PageUp','Home','End',' '].includes(event.key)) armScroll();
  },{signal});
  let touchStart;
  window.addEventListener('touchstart',event => {
    const touch = event.touches[0];
    touchStart = event.isTrusted && event.touches.length === 1 ? {x:touch.clientX,y:touch.clientY} : null;
  },{passive:true,signal});
  window.addEventListener('touchmove',event => {
    if (!event.isTrusted || !touchStart || event.touches.length !== 1) return;
    const touch = event.touches[0];
    const x = Math.abs(touch.clientX - touchStart.x);
    const y = Math.abs(touch.clientY - touchStart.y);
    if (y > 8 && y > x) armScroll();
  },{capture:true,passive:false,signal});
  window.addEventListener('scroll',() => {
    if (!mobilePrivacy.matches && scrollIntent && performance.now() - scrollIntent.time < 500 && window.scrollY !== scrollIntent.top) {
      scrollIntent = null;
      revealOnIntent();
    }
  },{passive:true,signal});

  document.addEventListener('click',event => {
    if (!event.isTrusted || decided() ||
        event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    const link = event.target instanceof Element && event.target.closest('a[href]');
    if (!link || link.closest('#portfolio-privacy') || link.hasAttribute('download')) return;
    const destination = new URL(link.href,location.href);
    if (destination.origin !== location.origin) return;
    const samePage = destination.pathname === location.pathname && destination.search === location.search;
    const target = samePage && destination.hash && document.getElementById(destination.hash.slice(1));
    if (target) {
      if (!mobilePrivacy.matches) revealOnIntent();
      else if (!revealed && target.id !== 'main') {
        revealAfterNavigation(target.id === 'projects' ? archiveHeading : target);
      }
    } else if (!samePage && destination.href !== policyURL.href &&
        (destination.pathname.endsWith('.html') || destination.pathname.endsWith('/'))) {
      if (link.target === '_blank') {
        revealOnIntent();
        return;
      }
      try {
        sessionStorage.setItem(navigationKey,JSON.stringify({page:pageKey(destination),time:Date.now()}));
      } catch {
        revealOnIntent();
      }
    }
  },true);
  function updateChoice(next, saved) {
    const previous = choice;
    choice = next;
    if (decided()) intentListeners.abort();
    const mediaWithdrawn = previous.media === true && next.media !== true;
    if (mediaWithdrawn && window.portfolioYouTube) {
      // Prevent still-running player code from remounting content before reload.
      const policy = document.createElement('meta');
      policy.httpEquiv = 'Content-Security-Policy';
      policy.content = "frame-src 'none'; script-src 'self' https://www.googletagmanager.com https://static.cloudflareinsights.com";
      needsReload = true;
      document.head.append(policy);
      window.portfolioYouTube.apply(false);
    }

    const analyticsChanged = previous.analytics !== next.analytics;
    const feedbackFields = document.querySelectorAll('#feedback-form input, #feedback-form textarea');
    // A fresh homepage document excludes Cloudflare's buffered pre-consent timings.
    const freshCloudflarePage = analyticsChanged && next.analytics && cloudflare &&
      ![...feedbackFields].some(field => field.value);
    if (analyticsChanged && !next.analytics) applyAnalytics(next.analytics);
    if (saved && (needsReload || freshCloudflarePage)) {
      location.reload();
      return;
    }
    if (analyticsChanged && next.analytics) applyAnalytics(true);
    window.portfolioYouTube?.apply(next.media === true);
  }

  const saveStatus = panel.querySelector('.privacy-save-status');
  preferenceChannel?.addEventListener('message', event => {
    if (!Array.isArray(event.data)) return;
    for (const name of categoriesList) {
      if (event.data.includes(name)) blockedHere.add(name);
    }
    updateChoice(guardedChoice(choice),false);
  });

  function savePreferences(next) {
    saveStatus.hidden = true;
    try {
      localStorage.setItem(key,JSON.stringify(next));
      blockedHere.clear();
      writeBlockCookie(blockedHere);
      const effective = readChoice();
      showPreferences(false,true);
      updateChoice(effective, categoriesList.every(name => effective[name] === next[name]));
    } catch {
      const blocks = blockedCategories();
      for (const name of categoriesList) {
        if (!next[name] || choice[name] !== true) {
          blockedHere.add(name);
          blocks.add(name);
        }
      }
      writeBlockCookie(blocks);
      preferenceChannel?.postMessage([...blocks]);
      // If the browser also blocks cookies, remove stale grants where storage still allows deletion.
      if (!document.cookie.split('; ').includes(blockCookie + '=' + [...blocks].join(','))) {
        try {
          for (const entry of ['portfolio-analytics-consent-v1', 'portfolio-analytics-consent-v2', key]) {
            localStorage.removeItem(entry);
          }
        } catch { /* Keep the current document blocked even when neither store is writable. */ }
      }
      updateChoice(guardedChoice(choice),false);
      saveStatus.textContent = 'Preferences could not be saved normally. Affected services are blocked.';
      saveStatus.hidden = false;
    }
  }
  for (const button of actions.querySelectorAll('[data-choice]')) {
    button.addEventListener('click', () => {
      const allowed = button.dataset.choice === 'accept';
      savePreferences({analytics: allowed, media: allowed});
    });
  }
  categories.addEventListener('submit', event => {
    event.preventDefault();
    const values = new FormData(categories);
    const resolve = name => values.has(name) ? values.get(name) === 'allow' : choice[name] === true;
    savePreferences({analytics: resolve('analytics'), media: resolve('media')});
  });
  function syncChoice() {
    const saved = readChoice();
    if (saved.analytics === choice.analytics && saved.media === choice.media) return;
    showPreferences(false);
    updateChoice(saved,blockedHere.size === 0 && categoriesList.every(name => typeof saved[name] === 'boolean'));
  }
  window.addEventListener('storage',event => {
    if (event.key !== key && event.key !== null) return;
    if (event.newValue && !document.cookie.split('; ').some(cookie => cookie.startsWith(blockCookie + '='))) {
      blockedHere.clear();
    }
    syncChoice();
  });
  window.addEventListener('pageshow',event => {
    if (event.persisted) syncChoice();
  },true);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && blockedCategories().size) syncChoice();
  },true);

  const trackedControls = [
    '[data-prev]','[data-next]','[data-replay]','[data-play]','[data-step]','[data-location]',
    '[data-hc-prev]','[data-hc-next]','[data-hc-pick]','[data-hc-play]','[data-hc-replay]',
    '[data-pb-prev]','[data-pb-next]','[data-pb-pick]','[data-pb-play]','[data-pb-replay]',
    '[data-ctc-prev]','[data-ctc-next]','[data-ctc-toggle]','[data-ctc-replay]',
    '[data-sign-next]','[data-sign-prev]','[data-sign-select]','[data-sign-pause]','[data-sign-replay]',
    '[data-tr-prev]','[data-tr-next]','[data-tr-pick]','[data-tr-pause]','[data-tr-replay]',
    '[data-transform-next]','[data-signal-next]','[data-signal-replay]','[data-workflow-replay]',
    '[aria-pressed]','[role="tab"]'
  ].join(',');
  const inspectControls = '[data-inspect],[data-gallery],[data-vc-inspect],[data-pb-inspect],[data-ctc-inspect],[data-sign-inspect],[data-full],[data-inspect-photo],.inspect-main,.evidence,.image-lightbox';
  const withSection = data => project ? {...data,section_name:sectionName()} : data;
  function trackClick(event) {
    if (!event.isTrusted || !granted) return;
    const target = event.target instanceof Element && event.target.closest('a,button,[role="button"],[data-inspect-photo]');
    if (!target || target.closest('form,#portfolio-privacy')) return;
    if (target instanceof HTMLAnchorElement) {
      if (target.matches('.case-link') && project) return send('case_study_click',withSection({}));
      if (/^(mailto:|tel:)/i.test(target.getAttribute('href') || '')) return send('contact_click',{interaction_type:target.protocol === 'tel:' ? 'phone' : 'email'});
      const destination = new URL(target.href,location.href);
      if (destination.origin === location.origin && (destination.hash === '#background' || destination.pathname.endsWith('/background.html'))) return send('background_click');
      if (target.closest('#contact')) {
        const lang = target.querySelector('.contact-language')?.textContent.trim();
        if (lang === 'EN' || lang === 'DE') return send('cv_click',{cv_language:lang});
        if (destination.hostname === 'www.linkedin.com' || destination.hostname === 'github.com') return send('contact_click',{interaction_type:destination.hostname === 'github.com' ? 'github' : 'linkedin'});
      }
      if (project && destination.origin === location.origin) {
        const base = destination.pathname.split('/').pop();
        if (/\.(pdf|xlsx?|ods|csv)$/i.test(base) || (target.matches(inspectControls) && /(?:flowchart|spreadsheet|sheet|schematic|diagram|code|report|analysis|attachment-1[56])/.test(base))) {
          send('technical_document_open',withSection({document_id:base.slice(0,100)}));
          if (!target.matches(inspectControls)) return;
        }
      }
    }
    if (target.matches(inspectControls)) return send('image_inspect',withSection({}));
    if (target.matches('[data-copy-contact]')) return send('contact_click',{interaction_type:target.dataset.copyContact === 'contact-phone' ? 'copy_phone' : 'copy_email'});
    if (project && (target.matches(trackedControls) || target.closest('.gallery-controls,.story-controls,.role-menu,.vc-controls,.hc-controls,.pb-controls,.tr-options,.cc-options'))) {
      const tab = target.matches('[role="tab"]');
      send('slider_interaction',{section_name:tab ? cleanLabel(target.textContent) : sectionName(),interaction_type:tab ? 'stage' : 'control'});
    }
  }
  document.addEventListener('click',trackClick,true);
  document.addEventListener('auxclick',event => { if (event.button === 1) trackClick(event); },true);
  document.addEventListener('keydown',event => {
    if (event.isTrusted && !event.repeat && ['Enter',' '].includes(event.key) && event.target.matches('img[data-inspect-photo]')) {
      send('image_inspect',withSection({}));
    }
  },true);
  document.addEventListener('change',event => {
    if (project && event.isTrusted && event.target.matches('input[type="range"]') && !event.target.closest('form')) {
      send('slider_interaction',withSection({interaction_type:'range'}));
    }
  },true);
})();

