# ShelfMerch

B2B merch store with **Toast employee SSO** (SAML 2.0 via Okta).

## Production deploy

See **[DEPLOY.md](DEPLOY.md)** — deploy to `changebag.org`, then test SSO.

Quick version:

```bash
npm run install:all
cp backend/.env.production.example backend/.env   # edit on server
npm run build
cd backend && node src/server.js                 # NODE_ENV=production in .env
```

Okta ACS: `https://changebag.org/api/auth/saml/callback`  
Okta Audience: `https://changebag.org`

## Local development

```bash
# Terminal 1
cd backend && cp .env.example .env && npm install && npm run dev

# Terminal 2
cd frontend && npm install && npm run dev
```

Open http://localhost:3000/login

## Docs

- [docs/TOAST_OKTA_SETUP.md](docs/TOAST_OKTA_SETUP.md) — Okta configuration for Toast IT
