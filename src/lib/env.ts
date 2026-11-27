const DEV_FALLBACK_SECRET = 'yatrapulse-local-sandbox-signing-key-2026';
const PLACEHOLDER_SECRET = 'dev-only-change-in-production-yatrapulse-secret-key';

export function getProviderMode(): 'sandbox' | 'authorized_partner' {
  return process.env.TRAVEL_PROVIDER_MODE === 'irctc_psp'
    ? 'authorized_partner'
    : 'sandbox';
}

export function getSessionSecret(): string {
  const configured = process.env.SESSION_SECRET?.trim() || '';
  if (process.env.NODE_ENV === 'production') {
    if (
      !configured ||
      configured.length < 32 ||
      configured === DEV_FALLBACK_SECRET ||
      configured === PLACEHOLDER_SECRET
    ) {
      throw new Error(
        'SESSION_SECRET must be set to a unique >= 32 character secret in production'
      );
    }
    return configured;
  }
  return configured || DEV_FALLBACK_SECRET;
}

export function getIrctcPartnerConfig() {
  return {
    baseUrl: process.env.IRCTC_PSP_BASE_URL?.trim() || '',
    clientId: process.env.IRCTC_PSP_CLIENT_ID?.trim() || '',
    clientSecret: process.env.IRCTC_PSP_CLIENT_SECRET?.trim() || '',
  };
}
