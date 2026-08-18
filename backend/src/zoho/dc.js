/**
 * Multi-DC routing.
 * https://www.zoho.com/recruit/developer-guide/apiv2/multi-dc.html
 *
 * A Zoho account lives in exactly one data centre and its tokens are only valid
 * there. Two domains matter and they are *different*:
 *
 *   accounts — where OAuth authorize / token / revoke are served
 *   api      — where recruit/v2 is served
 *
 * The token response returns the account's real `api_domain`, and the OAuth
 * callback returns `accounts-server`. Both are treated as authoritative over
 * the configured default, because a user in the EU DC who leaves ZOHO_DC at its
 * default would otherwise get INVALID_TOKEN on every call.
 */

export const DATA_CENTERS = {
  us: { accounts: 'https://accounts.zoho.com', api: 'https://www.zohoapis.com' },
  eu: { accounts: 'https://accounts.zoho.eu', api: 'https://www.zohoapis.eu' },
  in: { accounts: 'https://accounts.zoho.in', api: 'https://www.zohoapis.in' },
  au: { accounts: 'https://accounts.zoho.com.au', api: 'https://www.zohoapis.com.au' },
  jp: { accounts: 'https://accounts.zoho.jp', api: 'https://www.zohoapis.jp' },
  cn: { accounts: 'https://accounts.zoho.com.cn', api: 'https://www.zohoapis.com.cn' },
  ca: { accounts: 'https://accounts.zohocloud.ca', api: 'https://www.zohoapis.ca' },
  sa: { accounts: 'https://accounts.zoho.sa', api: 'https://www.zohoapis.sa' },
}

/** Aliases people actually type in .env files. */
const ALIASES = {
  com: 'us',
  'zoho.com': 'us',
  'com.au': 'au',
  'com.cn': 'cn',
  eu: 'eu',
  india: 'in',
  japan: 'jp',
  canada: 'ca',
  china: 'cn',
  australia: 'au',
  'saudi-arabia': 'sa',
}

export function normalizeDc(value) {
  const key = String(value ?? 'us')
    .trim()
    .toLowerCase()
  return DATA_CENTERS[key] ? key : (ALIASES[key] ?? 'us')
}

export function accountsUrl(dc) {
  return DATA_CENTERS[normalizeDc(dc)].accounts
}

/**
 * `apiDomain` wins when present — it is what the token exchange reported for
 * this specific account.
 */
export function apiBase(dc, apiDomain) {
  const domain = apiDomain?.replace(/\/+$/, '') || DATA_CENTERS[normalizeDc(dc)].api
  return `${domain}/recruit/v2`
}

/**
 * The callback's `accounts-server` param is a bare origin; turn it back into a
 * DC key so the token store records something human-readable.
 */
export function dcFromAccountsServer(server) {
  if (!server) return undefined
  const origin = server.replace(/\/+$/, '')
  const match = Object.entries(DATA_CENTERS).find(([, value]) => value.accounts === origin)
  return match?.[0]
}
