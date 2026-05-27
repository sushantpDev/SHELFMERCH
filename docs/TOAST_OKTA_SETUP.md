# Toast → ShelfMerch SSO (SAML 2.0)

ShelfMerch is the **Service Provider (SP)**. Toast uses **Okta** as the **Identity Provider (IdP)**.

Toast employees open ShelfMerch, click **Sign in with Toast**, authenticate in Okta, and return logged in to shop.

## What Toast IT configures in Okta

Create a **SAML 2.0** application and set:

| Okta field | Value |
|------------|--------|
| Single sign-on URL (ACS) | `https://<your-shelfmerch-domain>/api/auth/saml/callback` |
| Recipient URL | Same as ACS |
| Destination URL | Same as ACS |
| Audience Restriction (SP Entity ID) | `https://<your-shelfmerch-domain>` |
| Name ID format | EmailAddress (recommended) or Unspecified |
| Response | Signed |
| Assertion signature | Signed |

Example for production:

- ACS: `https://changebag.org/api/auth/saml/callback`
- Audience: `https://changebag.org`

Assign Toast employees who should access ShelfMerch to this Okta app.

## What Toast IT sends to ShelfMerch

1. **IdP SSO URL** → `SAML_ENTRY_POINT` in ShelfMerch `.env`
2. **X.509 signing certificate** (active) → `SAML_CERT` in ShelfMerch `.env`

Optional: ShelfMerch can share SP metadata:

- `GET https://<your-shelfmerch-domain>/api/auth/saml/metadata`

## ShelfMerch production environment

On the server hosting the API:

```env
NODE_ENV=production
FRONTEND_URL=https://changebag.org
CORS_ORIGINS=https://changebag.org
SP_BASE_URL=https://changebag.org

SAML_CALLBACK_URL=https://changebag.org/api/auth/saml/callback
SAML_ISSUER=https://changebag.org
SAML_ENTRY_POINT=<from Toast Okta>
SAML_CERT=<from Toast Okta>
SESSION_SECRET=<random string you generate>
COOKIE_SECURE=true
SSO_IDP_NAME=Toast
```

Restart the Node process after changing `.env`.

## Local development (optional)

Use a **separate** Okta dev app (or dev ACS URLs) pointing to:

- ACS: `http://localhost:5000/api/auth/saml/callback`
- Audience: `http://localhost:5000`

Run frontend with Vite proxy (`/api` → backend). See root `README.md`.

## Verify

1. Open ShelfMerch login page
2. Click **Continue with Toast SSO**
3. Sign in at Okta
4. Land on dashboard / shop as the Toast employee email from SAML
