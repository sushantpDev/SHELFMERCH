function requireEnv(name, value) {
  if (!value || String(value).trim() === '') {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export function loadConfig() {
  const PORT = Number(process.env.PORT) || 5000;
  const NODE_ENV = process.env.NODE_ENV || 'development';
  const IS_PRODUCTION = NODE_ENV === 'production';

  const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3000';
  const SP_BASE_URL = process.env.SP_BASE_URL || process.env.SAML_ISSUER || `http://localhost:${PORT}`;
  const SAML_CALLBACK_URL = process.env.SAML_CALLBACK_URL || `${SP_BASE_URL}/api/auth/saml/callback`;
  const SAML_ISSUER = process.env.SAML_ISSUER || SP_BASE_URL;
  const SAML_ENTRY_POINT = process.env.SAML_ENTRY_POINT;
  const SAML_CERT_RAW = process.env.SAML_CERT;
  const SESSION_SECRET = process.env.SESSION_SECRET;
  const SSO_IDP_NAME = process.env.SSO_IDP_NAME || 'Toast';

  const allowedOrigins = (process.env.CORS_ORIGINS || FRONTEND_URL)
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  if (IS_PRODUCTION) {
    requireEnv('SESSION_SECRET', SESSION_SECRET);
    requireEnv('SAML_ENTRY_POINT', SAML_ENTRY_POINT);
    requireEnv('SAML_CERT', SAML_CERT_RAW);
    requireEnv('FRONTEND_URL', FRONTEND_URL);
    requireEnv('SAML_ISSUER', SAML_ISSUER);
    requireEnv('SAML_CALLBACK_URL', SAML_CALLBACK_URL);

    if (SESSION_SECRET === 'replace-with-a-long-random-string' || SESSION_SECRET?.includes('dev-only')) {
      throw new Error('Set a strong SESSION_SECRET for production');
    }

    if (!FRONTEND_URL.startsWith('https://')) {
      console.warn('Warning: FRONTEND_URL should use https:// in production');
    }
  }

  return {
    PORT,
    NODE_ENV,
    IS_PRODUCTION,
    FRONTEND_URL,
    SP_BASE_URL,
    SAML_CALLBACK_URL,
    SAML_ISSUER,
    SAML_ENTRY_POINT,
    SAML_CERT_RAW,
    SESSION_SECRET: SESSION_SECRET || 'dev-only-change-me',
    SSO_IDP_NAME,
    allowedOrigins,
    COOKIE_SECURE: IS_PRODUCTION || process.env.COOKIE_SECURE === 'true',
    SERVE_FRONTEND: process.env.SERVE_FRONTEND !== 'false'
  };
}

export function normalizeCert(raw) {
  if (!raw) return raw;
  let cert = raw.replace(/\\n/g, '\n').trim();
  if (!cert.includes('BEGIN CERTIFICATE')) {
    cert = `-----BEGIN CERTIFICATE-----\n${cert}\n-----END CERTIFICATE-----`;
  }
  return cert;
}
