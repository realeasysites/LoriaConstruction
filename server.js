'use strict';

require('dotenv').config();
const net = require('net');
const path = require('path');
const express = require('express');

const { db } = require('./db');
const { sendMail } = require('./lib/mailer');
const { requireAdminPage, requireAdmin, isAuthed } = require('./lib/auth');
const apiRoutes = require('./routes/api');
const adminRoutes = require('./routes/admin');
const mountInstantEstimate = require('./instant-estimate');
const mountSiteAnalytics = require('./site-analytics');

const app = express();
const PORT = process.env.PORT || 3000;

app.set('trust proxy', 1);
// Render sits behind Cloudflare, so there is more than one proxy and req.ip can be an internal address that
// changes between requests. That breaks matching a lead to its visit (and the rate limits). Cloudflare always
// sets this header itself, so use it as the visitor's address when it's there.
app.use((req, res, next) => {
  const ip = req.headers['cf-connecting-ip'];
  if (ip && net.isIP(ip)) Object.defineProperty(req, 'ip', { value: ip, configurable: true });
  next();
});
app.disable('x-powered-by');
app.use(express.json({ limit: '50kb' }));

app.use((req, res, next) => {
  res.set('X-Content-Type-Options', 'nosniff');
  res.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.set('X-Frame-Options', 'SAMEORIGIN');
  next();
});

// Online estimates run through CreteQuote (embedded via public/crete-quote.html).
// The built-in Instant Estimate module is kept but switched off. To use it instead,
// set INSTANT_ESTIMATE=on and put <div id="instant-estimate"></div> + ie.js back on the page.
if (process.env.INSTANT_ESTIMATE === 'on') {
  mountInstantEstimate(app, {
    business: { name: 'Loria Construction', phone: '(585) 727-8149', email: 'loriaconstruction585@gmail.com', color: '#0f2a4a' },
    db,
    sendMail,
    requireAdmin: requireAdminPage,
    pagePath: '/#estimate'
  });
}

// Website traffic: page views, visitors, sources and call/text taps, shown on the /admin dashboard.
const analytics = mountSiteAnalytics(app, { db, isAuthed, requireAdmin, timezone: 'America/New_York' });
app.locals.visitSource = analytics.sourceFor; // stamps each contact-form lead with where the visitor came from

app.use('/api/admin', adminRoutes.api);
app.use('/api', apiRoutes);
app.use('/admin', adminRoutes.pages);

// Pages always revalidate so edits show right away; assets cache for 7 days
// (they're versioned with ?v=... in the HTML, so bump that when a file changes).
// One address for search engines: send the bare domain to www (keeps the path).
app.use((req, res, next) => {
  if ((req.headers.host || '').toLowerCase() === 'loriaconstruction.com') {
    return res.redirect(301, 'https://www.loriaconstruction.com' + req.originalUrl);
  }
  next();
});

// Pages from the old Wix site. Google Ads and search results still link to these.
// The query string is kept so Google's click ID (gclid) survives and leads can be traced to the ad.
const OLD_PAGES = {
  '/contact': '#contact', '/contact-us': '#contact',
  '/services': '#services', '/services-1': '#services',
  '/about': '#about', '/about-5': '#about', '/about-us': '#about',
  '/concreate': '#stamped', '/concreate/patios': '#stamped'
};
app.get(Object.keys(OLD_PAGES), (req, res) => {
  const key = req.path.toLowerCase().replace(/\/+$/, '');
  const q = req.originalUrl.indexOf('?');
  res.redirect(301, '/' + (q === -1 ? '' : req.originalUrl.slice(q)) + OLD_PAGES[key]);
});

app.use(express.static(path.join(__dirname, 'public'), {
  extensions: ['html'], maxAge: '7d', index: 'index.html',
  setHeaders: (res, filePath) => { if (filePath.endsWith('.html')) res.setHeader('Cache-Control', 'no-cache'); }
}));

app.use((req, res) => res.status(404).sendFile(path.join(__dirname, 'public', '404.html')));

app.listen(PORT, () => console.log(`Loria Construction site running on http://localhost:${PORT}`));
