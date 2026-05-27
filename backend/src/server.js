import 'dotenv/config';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import session from 'express-session';
import cors from 'cors';
import passport from 'passport';
import { createUser, verifyUser } from './users.js';
import { createSamlStrategy } from './saml.js';
import { loadConfig, normalizeCert } from './config.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const frontendDist = path.resolve(__dirname, '../../frontend/dist');

const config = loadConfig();
const {
  PORT,
  IS_PRODUCTION,
  FRONTEND_URL,
  SAML_ENTRY_POINT,
  SAML_CALLBACK_URL,
  SAML_ISSUER,
  SESSION_SECRET,
  SSO_IDP_NAME,
  allowedOrigins,
  COOKIE_SECURE,
  SERVE_FRONTEND
} = config;

const SAML_CERT = normalizeCert(config.SAML_CERT_RAW);

if (!SAML_ENTRY_POINT || !SAML_CERT) {
  throw new Error('Missing SAML_ENTRY_POINT or SAML_CERT. See backend/.env.production.example');
}

const app = express();

function isAllowedOrigin(origin) {
  if (!origin) return true;
  if (allowedOrigins.includes(origin)) return true;
  if (IS_PRODUCTION) return false;
  return /^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d{1,3}\.\d{1,3})(:\d+)?$/.test(origin);
}

const corsMiddleware = cors({
  origin(origin, callback) {
    callback(null, isAllowedOrigin(origin));
  },
  credentials: true
});

app.use((req, res, next) => {
  if (req.path.startsWith('/api/auth/saml')) {
    return next();
  }
  return corsMiddleware(req, res, next);
});

if (IS_PRODUCTION) {
  app.set('trust proxy', 1);
}

app.use(express.urlencoded({ extended: false }));
app.use(express.json());

app.use(session({
  secret: SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  proxy: IS_PRODUCTION,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: COOKIE_SECURE
  }
}));

passport.serializeUser((user, done) => done(null, user));
passport.deserializeUser((user, done) => done(null, user));

const samlStrategy = createSamlStrategy({
  entryPoint: SAML_ENTRY_POINT,
  callbackUrl: SAML_CALLBACK_URL,
  issuer: SAML_ISSUER,
  idpCert: SAML_CERT
});

passport.use('saml', samlStrategy);

app.use(passport.initialize());
app.use(passport.session());

function sessionLogin(req, user) {
  return new Promise((resolve, reject) => {
    req.login(user, (err) => (err ? reject(err) : resolve()));
  });
}

app.post('/api/auth/register', async (req, res) => {
  try {
    const { email, password, name } = req.body || {};
    const user = await createUser({ email, password, name });
    await sessionLogin(req, user);
    return res.status(201).json({ user });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }
    const user = await verifyUser(email, password);
    await sessionLogin(req, user);
    return res.json({ user });
  } catch (err) {
    return res.status(401).json({ error: err.message });
  }
});

app.get('/api/auth/sso/info', (req, res) => {
  res.json({
    enabled: true,
    protocol: 'SAML 2.0',
    idpName: SSO_IDP_NAME,
    loginPath: '/api/auth/saml/login',
    spEntityId: SAML_ISSUER,
    acsUrl: SAML_CALLBACK_URL
  });
});

app.get('/api/auth/saml/metadata', (req, res) => {
  const metadata = samlStrategy.generateServiceProviderMetadata(null);
  res.type('application/xml');
  res.send(metadata);
});

app.get('/api/auth/saml/login', passport.authenticate('saml', { session: true }));

app.post('/api/auth/saml/callback', (req, res, next) => {
  passport.authenticate('saml', (err, user, info) => {
    if (err) {
      console.error('SAML callback error:', err);
      return res.redirect(`${FRONTEND_URL}/login?error=saml`);
    }
    if (!user) {
      console.error('SAML callback failed:', info);
      return res.redirect(`${FRONTEND_URL}/login?error=saml`);
    }
    req.login(user, (loginErr) => {
      if (loginErr) {
        console.error('Session login error:', loginErr);
        return res.redirect(`${FRONTEND_URL}/login?error=saml`);
      }
      return res.redirect(`${FRONTEND_URL}/shop`);
    });
  })(req, res, next);
});

app.get('/api/auth/me', (req, res) => {
  if (!req.isAuthenticated?.() || !req.user) {
    return res.status(401).json({ user: null });
  }
  return res.json({ user: req.user });
});

app.post('/api/auth/logout', (req, res, next) => {
  req.logout((logoutError) => {
    if (logoutError) return next(logoutError);
    req.session.destroy((sessionError) => {
      if (sessionError) return next(sessionError);
      res.clearCookie('connect.sid');
      return res.json({ ok: true });
    });
  });
});

app.get('/health', (req, res) => {
  res.json({
    ok: true,
    env: IS_PRODUCTION ? 'production' : 'development',
    sso: { acsUrl: SAML_CALLBACK_URL, entityId: SAML_ISSUER }
  });
});

if (IS_PRODUCTION && SERVE_FRONTEND) {
  app.use(express.static(frontendDist, { index: false, maxAge: '1d' }));
  app.get(/^(?!\/api\/).*/, (req, res, next) => {
    if (req.method !== 'GET') return next();
    res.sendFile(path.join(frontendDist, 'index.html'), (err) => {
      if (err) next(err);
    });
  });
}

app.use((err, req, res, next) => {
  console.error(err);
  if (res.headersSent) return next(err);
  if (req.path.startsWith('/api/auth/saml')) {
    return res.redirect(`${FRONTEND_URL}/login?error=saml`);
  }
  res.status(500).json({ error: err.message || 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`ShelfMerch ${IS_PRODUCTION ? 'PRODUCTION' : 'development'} on port ${PORT}`);
  console.log(`Public URL: ${FRONTEND_URL}`);
  console.log(`SP Entity ID: ${SAML_ISSUER}`);
  console.log(`ACS URL: ${SAML_CALLBACK_URL}`);
  console.log(`SSO IdP: ${SSO_IDP_NAME}`);
  if (IS_PRODUCTION && SERVE_FRONTEND) {
    console.log(`Serving frontend from ${frontendDist}`);
  }
});
