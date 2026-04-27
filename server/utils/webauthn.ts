/**
 * WebAuthn / FIDO2 helpers.
 *
 * Relying Party (RP) configuration:
 *   - rpID is the registrable domain (e.g., "hermes.example.mil"). For dev
 *     on localhost, rpID = "localhost".
 *   - rpName is shown in the OS authenticator UI ("Sign in to HERMES").
 *   - origin must match the page's window.location.origin exactly.
 *
 * Override via env: WEBAUTHN_RP_ID, WEBAUTHN_RP_NAME, WEBAUTHN_ORIGIN.
 */

const isProduction = process.env.NODE_ENV === 'production';

export const RP_NAME = process.env.WEBAUTHN_RP_NAME || 'HERMES';
export const RP_ID =
	process.env.WEBAUTHN_RP_ID || (isProduction ? 'hermes.example.mil' : 'localhost');
export const ORIGIN =
	process.env.WEBAUTHN_ORIGIN ||
	(isProduction ? `https://${RP_ID}` : 'http://localhost:5173');
