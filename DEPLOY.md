# Deploy ShelfMerch to production (changebag.org)

One Node process serves **API + React** on the same domain so SSO works without CORS issues.

## What gets deployed

| URL | Handled by |
|-----|------------|
| `https://changebag.org/login` | React app |
| `https://changebag.org/api/auth/saml/login` | Express → Okta |
| `https://changebag.org/api/auth/saml/callback` | Express (Okta POST) |
| `https://changebag.org/shop` | React (after login) |

## 1. Okta (Toast) — must match exactly

| Okta field | Value |
|------------|--------|
| Single sign-on URL | `https://changebag.org/api/auth/saml/callback` |
| Audience URI | `https://changebag.org` |
| Assign users | Toast employees who can shop |

## 2. Server environment

On your VPS / host, create `backend/.env` from `backend/.env.production.example`:

```bash
cp backend/.env.production.example backend/.env
# Edit backend/.env — paste SAML_CERT and SESSION_SECRET
```

Required values:

- `NODE_ENV=production`
- `FRONTEND_URL=https://changebag.org`
- `SAML_ISSUER=https://changebag.org`
- `SAML_CALLBACK_URL=https://changebag.org/api/auth/saml/callback`
- `SAML_ENTRY_POINT` + `SAML_CERT` from Okta
- `SESSION_SECRET` — random string (not the dev default)

## 3. Build and run

```bash
npm run install:all
npm run build
cd backend
NODE_ENV=production node src/server.js
```

Or from repo root:

```bash
npm run start
```

App listens on `PORT` (default **5000**). Point your reverse proxy (nginx) at that port.

## 4. Nginx example (HTTPS)

```nginx
server {
  listen 443 ssl;
  server_name changebag.org www.changebag.org;

  location / {
    proxy_pass http://127.0.0.1:5000;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
  }
}
```

## 5. Verify

1. `https://changebag.org/health` → JSON with `acsUrl` and `entityId`
2. `https://changebag.org/login` → login page
3. **Continue with Toast SSO** → Okta → back to `/shop`

## PM2 (optional)

```bash
npm run build
cd backend
pm2 start src/server.js --name shelfmerch --env production
```

Set env in `ecosystem.config.cjs` or use `backend/.env` with `dotenv` (already loaded).

## Troubleshooting

| Problem | Fix |
|---------|-----|
| 404 on `/api/auth/saml/callback` | Node app not running or nginx not proxying `/api` |
| SSO error after Okta | Check `SAML_CERT`, `SAML_ISSUER`, Okta Audience match |
| Login works but `/api/auth/me` fails | `COOKIE_SECURE=true` requires HTTPS |
| Blank page | Run `npm run build` before `start` |
