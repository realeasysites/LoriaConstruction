/* Google Ads lead tracking for Loria Construction (account 643-198-1666).
   Counts only real leads: a sent contact form, a finished Instant Estimate, and calls to the number on the site.
   Never add a page-view conversion here: that is what ruined the old campaigns' bidding. */
(function () {
  'use strict';
  var ID = 'AW-11468080369';
  var LEADS = {
    contact: ID + '/3CZ5CMuNvtIdEPGJtNwq',   // "Submit lead form"
    estimate: ID + '/1L6iCMKNvtIdEPGJtNwq'   // "Instant Estimate completed"
  };
  var CALLS = ID + '/Z9cdCMiNvtIdEPGJtNwq';  // "Call ((585) 727-8149)"

  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
  window.gtag('js', new Date());
  window.gtag('set', 'allow_ad_personalization_signals', false); // measurement only, no remarketing
  window.gtag('config', ID);
  // For visitors who came from an ad, Google swaps in a forwarding number that rings the same phone.
  window.gtag('config', CALLS, { phone_conversion_number: '(585) 727-8149' });

  window.loriaLead = function (type) {
    if (LEADS[type]) window.gtag('event', 'conversion', { send_to: LEADS[type], value: 1.0, currency: 'USD' });
  };

  // Don't load Google on a developer's machine.
  if (/^(localhost|127\.|0\.0\.0\.0)/.test(location.hostname)) return;
  var s = document.createElement('script');
  s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID;
  document.head.appendChild(s);
})();
