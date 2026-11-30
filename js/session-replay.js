/* Optional Microsoft Clarity replay. No recorder is requested before opt-in. */
(() => {
  'use strict';
  // Temporarily paused at the owner's request: no recording or consent popup.
  const SESSION_REPLAY_ENABLED = false;
  if (!SESSION_REPLAY_ENABLED) return;

  const host = location.hostname.toLowerCase().replace(/^www\./, '');
  const config = {
    'vadconstructions.com': { id: 'zazlzjmscv', pages: ['/', '/index.html', '/kitchen-remodeling', '/bathroom-remodeling', '/quote-thank-you', '/privacy.html'] },
    'queencitybacksplash.com': { id: 'zazp7y30rz', pages: ['/', '/index.html', '/cost-estimator', '/privacy.html'] }
  }[host];
  const path = location.pathname.replace(/\/+$/, '') || '/';
  if (!config || location.protocol !== 'https:' || !config.pages.includes(path)) return;
  // Unknown query fields might contain personal details. Do not record those visits.
  const allowedQuery = /^(utm_(source|medium|campaign|term|content|id)|gclid|gbraid|wbraid|fbclid|msclkid|service|source|ref|analytics_debug)$/i;
  if ([...new URLSearchParams(location.search).keys()].some(key => !allowedQuery.test(key))) return;
  const KEY = 'site-replay-consent-v1';
  const protectedContent = 'form,[contenteditable],#contactForm,#estimate,[data-analytics-inquiry],#project-chat-widget,[data-clarity-private]';
  const service = host === 'queencitybacksplash.com' ? 'backsplash' : path.startsWith('/kitchen-remodeling') ? 'kitchen' : path.startsWith('/bathroom-remodeling') ? 'bathroom' : ['kitchen','bathroom','general'].includes(new URLSearchParams(location.search).get('service')) ? new URLSearchParams(location.search).get('service') : 'general';
  const events = new Set(['estimate_click','estimate_start','estimate_submit_attempt','generate_lead','estimate_error','phone_click','sms_click','quote_cta_click','quote_form_start','quote_form_submit','quote_form_success','quote_form_error','cost_estimator_start','cost_estimator_complete']);
  let active = false, loaded = false, choice = null, panel;
  const gpc = navigator.globalPrivacyControl === true;
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved && ['accepted','declined'].includes(saved.choice) && Date.now() - saved.at < 180 * 86400000) choice = saved.choice;
  } catch (_) { /* A blocked preference store does not block the site. */ }
  function mask() {
    document.querySelectorAll(protectedContent).forEach(el => {
      if (el.getAttribute('data-clarity-mask') !== 'true') el.setAttribute('data-clarity-mask','true');
    });
  }
  function start() {
    if (loaded || gpc) return;
    mask();
    // Observe before the recorder, including dynamically rendered estimator/chat UI.
    new MutationObserver(mask).observe(document.documentElement, { childList: true, subtree: true });
    loaded = active = true;
    window.clarity = window.clarity || function () { (window.clarity.q = window.clarity.q || []).push(arguments); };
    window.clarity('consentv2', { analytics_Storage:'granted', ad_Storage:'denied' });
    window.clarity('set','service_type',service);
    window.clarity('set','site',host === 'vadconstructions.com' ? 'vad' : 'qcb');
    window.clarity('set','page_type',path === '/cost-estimator' ? 'cost_estimator' : path === '/quote-thank-you' ? 'thank_you' : path === '/privacy.html' ? 'privacy' : 'landing_page');
    const tag = document.createElement('script');
    tag.async = true; tag.src = 'https://www.clarity.ms/tag/' + config.id;
    document.head.append(tag);
  }
  function decide(next) {
    choice = next;
    try { localStorage.setItem(KEY, JSON.stringify({ choice, at:Date.now() })); } catch (_) {}
    if (next === 'accepted' && !gpc) {
      if (loaded && !active) location.reload(); else start();
    } else if (loaded) {
      active = false;
      window.clarity('consentv2', { analytics_Storage:'denied', ad_Storage:'denied' });
      window.clarity('stop');
      ['_clck','_clsk'].forEach(key => {
        document.cookie = key + '=; Max-Age=0; path=/';
        document.cookie = key + '=; Max-Age=0; path=/; domain=.' + host;
      });
    }
    if (panel) panel.hidden = true;
  }
  window.siteReplay = {
    event(name) { if (active && events.has(name)) window.clarity('event',name); },
    openPreferences() { if (panel) { panel.hidden = false; panel.querySelector('button').focus(); } }
  };
  function setupUI() {
    const style = document.createElement('style');
    style.textContent = '#replay-choice{position:fixed;left:16px;bottom:90px;z-index:2147483000;width:min(410px,calc(100vw - 32px));background:#fff;color:#172b34;padding:20px;border:1px solid #bbc8cb;border-radius:12px;box-shadow:0 4px 28px #0003;font:15px/1.5 Arial,sans-serif}#replay-choice[hidden]{display:none}#replay-choice h2{font:bold 18px/1.4 Arial,sans-serif;margin:0 0 8px;color:#172b34}#replay-choice p{margin:0 0 12px}#replay-choice a{color:#105c68;text-decoration:underline}#replay-choice button{font:bold 14px Arial,sans-serif;padding:11px 14px;border-radius:7px;border:1px solid #105c68;background:#105c68;color:#fff;cursor:pointer;margin:0 8px 0 0}#replay-choice button+button{background:white;color:#105c68}#replay-choice button:focus-visible,#replay-preferences:focus-visible{outline:3px solid #dbad48;outline-offset:3px}#replay-preferences{display:block;margin:14px auto;padding:10px 14px;color:#164b55;background:#fff;border:1px solid #b8c8cc;border-radius:6px;font:14px Arial,sans-serif;cursor:pointer}';
    document.head.append(style);
    panel = document.createElement('section'); panel.id='replay-choice'; panel.setAttribute('aria-label','Session replay preferences');
    panel.innerHTML = '<h2>Help us improve this website</h2><p>May we use Microsoft Clarity to replay clicks, cursor movement and scrolling? Form and chat content is masked. This is optional. <a href="/privacy.html">Privacy details</a>.</p><div><button type="button" data-replay-choice="accepted">Allow replay</button><button type="button" data-replay-choice="declined">No thanks</button></div>';
    if (gpc) panel.innerHTML = '<h2>Session replay is off</h2><p>We honor your browser’s Global Privacy Control signal. No session replay is loaded. <a href="/privacy.html">Privacy details</a>.</p><button type="button" data-replay-choice="declined">Close</button>';
    panel.hidden = !!choice || gpc;
    panel.querySelectorAll('[data-replay-choice]').forEach(button => button.addEventListener('click', () => decide(button.dataset.replayChoice)));
    document.body.append(panel);
    const preferences = document.createElement('button'); preferences.id='replay-preferences'; preferences.type='button'; preferences.textContent='Session replay preferences'; preferences.addEventListener('click',window.siteReplay.openPreferences);
    document.body.append(preferences);
    document.addEventListener('click',event => {
      if (event.target.closest('a[href^="tel:"]')) window.siteReplay.event('phone_click');
      else if (event.target.closest('a[href^="sms:"]')) window.siteReplay.event('sms_click');
    });
    if (choice === 'accepted' && !gpc) start();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setupUI, {once:true}); else setupUI();
})();
