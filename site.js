(function () {
  'use strict';
  // Paste your Google Analytics 4 Measurement ID here (looks like G-ABC123XYZ9).
  var GA_ID = 'G-PSB2SKHJNE';
  var KEY = 'cc-consent-v1', choice = null;
  function get() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function set(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }
  choice = get();
  // Anything that sets cookies (analytics, ads) must be loaded only inside this function.
  function loadGA() {
    if (GA_ID === 'G-XXXXXXXXXX' || !/^G-[A-Z0-9]{6,}$/.test(GA_ID) || window.__gaLoaded) return;
    window.__gaLoaded = true; window['ga-disable-' + GA_ID] = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date()); window.gtag('config', GA_ID);
    var t = document.createElement('script'); t.async = true;
    t.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID; document.head.appendChild(t);
  }
  function stopGA() {
    window['ga-disable-' + GA_ID] = true;
    document.cookie.split(';').forEach(function (c) {
      var n = c.split('=')[0].trim();
      if (n === '_ga' || n.indexOf('_ga_') === 0) document.cookie = n + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
    });
  }
  function onConsent() {
    window.ccConsent = true; loadGA();
    document.dispatchEvent(new Event('cc-consent-granted'));
  }
  if (choice === 'all') onConsent();

  function show() {
    if (document.getElementById('cc-banner')) return;
    var b = document.createElement('div');
    b.id = 'cc-banner'; b.setAttribute('role', 'dialog'); b.setAttribute('aria-label', 'Cookie consent');
    var T = { banner: 'We use essential storage to remember your last inputs. With your permission we also use analytics cookies to count visits and see which pages are useful.', accept: 'Accept', decline: 'Decline' };
    try { var j = JSON.parse(document.getElementById('i18n').textContent); T.banner = j.banner; T.accept = j.accept; T.decline = j.decline; } catch (e) {}
    var root = document.body.getAttribute('data-root') || '';
    b.innerHTML = '<p></p><div class="cc-actions"><button type="button" class="cc-btn" id="cc-accept"></button><button type="button" class="cc-btn" id="cc-decline"></button></div>';
    b.firstChild.textContent = T.banner + ' ';
    var pl = document.createElement('a'); pl.href = root + 'privacy-policy.html'; pl.textContent = 'Privacy policy'; b.firstChild.appendChild(pl);
    b.querySelector('#cc-accept').textContent = T.accept; b.querySelector('#cc-decline').textContent = T.decline;
    document.body.appendChild(b);
    document.getElementById('cc-accept').addEventListener('click', function () { set('all'); b.remove(); onConsent(); });
    document.getElementById('cc-decline').addEventListener('click', function () { set('essential'); b.remove(); stopGA(); });
  }
  function init() {
    if (!choice) show();
    var cs = document.getElementById('cookie-settings');
    if (cs) cs.addEventListener('click', function (e) { e.preventDefault(); show(); });
    var ls = document.getElementById('langsel');
    if (ls) ls.addEventListener('change', function () { location.href = (document.body.getAttribute('data-root') || '') + ls.value; });
    // email is assembled in the browser so address-harvesting bots do not find it in the HTML
    var m = document.getElementById('mail');
    if (m) m.addEventListener('click', function (e) {
      if (m.getAttribute('data-shown')) return;
      e.preventDefault();
      var a = m.getAttribute('data-u') + '@' + m.getAttribute('data-d');
      m.textContent = a; m.href = 'mailto:' + a; m.setAttribute('data-shown', '1');
    });
    var y = document.getElementById('yr'); if (y) y.textContent = new Date().getFullYear();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
