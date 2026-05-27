import { Strategy as SamlStrategy } from '@node-saml/passport-saml';

export function createSamlStrategy({ entryPoint, callbackUrl, issuer, idpCert }) {
  return new SamlStrategy(
    {
      entryPoint,
      callbackUrl,
      issuer,
      audience: issuer,
      idpCert,
      wantAssertionsSigned: true,
      wantAuthnResponseSigned: true,
      acceptedClockSkewMs: 5000
    },
    (profile, done) => {
      const email =
        profile.email ||
        profile.nameID ||
        profile['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress'];

      if (!email) {
        return done(new Error('No email found in SAML profile'));
      }

      const displayName =
        profile.displayName ||
        profile['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name'] ||
        email.split('@')[0];

      return done(null, {
        email,
        name: displayName,
        authMethod: 'saml',
        idp: process.env.SSO_IDP_NAME || 'Toast',
        nameID: profile.nameID,
        sessionIndex: profile.sessionIndex
      });
    }
  );
}
