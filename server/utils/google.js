// Shared Google sign-in: swaps a stored refresh token for an access token
// (read-only Tasks, Sheets and Drive) and reuses it until shortly before expiry.
// The main account uses GOOGLE_REFRESH_TOKEN. A second account (Tasks only) uses
// GOOGLE_REFRESH_TOKEN_2, and is asked for by passing '2' as the account.

const TOKEN_URL = 'https://oauth2.googleapis.com/token';

const cached = new Map(); // account -> { token, expiresAt }

const tokenSetting = account => `GOOGLE_REFRESH_TOKEN${account ? `_${account}` : ''}`;

// Unset, or still the example values from .env.example
const missing = v => !v || /^(your_|obtained_by)/.test(v);

// Whether this account's refresh token is in .env
export const googleAccountSet = account => !missing(process.env[tokenSetting(account)]);

export const googleAccessToken = async (account = '') => {
  const hit = cached.get(account);
  if (hit && Date.now() < hit.expiresAt) return hit.token;

  const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET } = process.env;
  const refreshToken = process.env[tokenSetting(account)];
  if ([GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, refreshToken].some(missing)) {
    throw createError({ statusCode: 503, message: 'Google sign-in not set up' });
  }

  const request = () => $fetch(TOKEN_URL, {
    method: 'POST',
    body: new URLSearchParams({
      client_id: GOOGLE_CLIENT_ID,
      client_secret: GOOGLE_CLIENT_SECRET,
      refresh_token: refreshToken,
      grant_type: 'refresh_token'
    }),
    retry: 0
  });

  try {
    let res;
    try {
      res = await request();
    } catch (err) {
      // No response at all (network not settled yet, e.g. just after the Pi
      // boots): try once more. A reply from Google, even an error, is final.
      if (err?.response) throw err;
      console.warn('Google token request failed, retrying:', err?.cause?.code || err?.cause?.message || err.message);
      await new Promise(r => setTimeout(r, 3000));
      res = await request();
    }
    // Refresh a minute early so a token never expires mid-request
    const entry = { token: res.access_token, expiresAt: Date.now() + (res.expires_in - 60) * 1000 };
    cached.set(account, entry);
    return entry.token;
  } catch (err) {
    console.error(`Google token refresh error (account ${account || 'main'}):`, err?.data ?? err.message);
    throw createError({ statusCode: 502, message: 'Google sign-in failed' });
  }
};

export const googleGet = async (url, params, account = '') =>
  $fetch(url, { headers: { Authorization: `Bearer ${await googleAccessToken(account)}` }, params, retry: 0 });
