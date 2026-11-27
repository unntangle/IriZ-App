// Phone + OTP sign-in. Mock for now; swap for your auth provider (e.g. Keycloak / Auth0 + SMS gateway).

export type CountryCode = '+91' | '+971';

export const countryCodes: { code: CountryCode; label: string; digits: number }[] = [
  { code: '+91', label: 'India', digits: 10 },
  { code: '+971', label: 'UAE', digits: 9 },
];

export async function requestOtp(code: CountryCode, phone: string): Promise<{ ok: boolean; error?: string }> {
  const rule = countryCodes.find((c) => c.code === code);
  const digits = phone.replace(/\D/g, '');
  if (!rule || digits.length !== rule.digits) {
    return { ok: false, error: `Enter a ${rule?.digits ?? 10}-digit mobile number` };
  }
  await new Promise((r) => setTimeout(r, 400));
  return { ok: true };
}

export async function verifyOtp(otp: string): Promise<{ ok: boolean; error?: string }> {
  await new Promise((r) => setTimeout(r, 400));
  // Demo: any 6-digit code works.
  return /^\d{6}$/.test(otp) ? { ok: true } : { ok: false, error: 'Enter the 6-digit code' };
}
