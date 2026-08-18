/**
 * Connectivity check: `npm run doctor`.
 *
 * Answers the question every Zoho integration starts with — "is it the
 * credentials, the data centre, the scopes, or my code?" — by walking the same
 * path the app does and reporting where it stops.
 */
import { config } from '../src/config/index.js'
import { accountsUrl, apiBase, normalizeDc } from '../src/zoho/dc.js'
import { tokenStore } from '../src/zoho/token-store.js'
import { zoho } from '../src/zoho/client.js'
import { MODULES } from '../src/zoho/modules.js'

const check = (label, value) => console.log(`  ${label.padEnd(22)} ${value}`)

console.log('\nConfiguration')
check('mode', config.demoMode ? 'demo (fixtures)' : 'zoho (live)')
check('client id', config.zoho.clientId ? `${config.zoho.clientId.slice(0, 12)}…` : '(missing)')
check('client secret', config.zoho.clientSecret ? 'set' : '(missing)')
check('redirect uri', config.zoho.redirectUri)
check('scopes', config.zoho.scopes.join(' '))

const stored = tokenStore.get()
const dc = normalizeDc(stored.dc ?? config.zoho.dc)

console.log('\nTokens')
check('data centre', dc)
check('accounts url', accountsUrl(dc))
check('api base', config.zoho.apiBase || apiBase(dc, stored.apiDomain))
check('refresh token', stored.refreshToken ? 'stored' : '(none — run npm run authorize)')
check(
  'access token',
  stored.expiresAt > Date.now()
    ? `valid until ${new Date(stored.expiresAt).toISOString()}`
    : '(expired or absent — will refresh on demand)',
)

if (!config.demoMode && !stored.refreshToken) {
  console.log('\nNothing to test against yet. Run `npm run authorize` first.\n')
  process.exit(1)
}

console.log('\nLive calls')

async function probe(label, run) {
  try {
    const value = await run()
    console.log(`  ✓ ${label.padEnd(30)} ${value}`)
    return true
  } catch (error) {
    console.log(`  ✗ ${label.padEnd(30)} ${error.code ?? ''} ${error.message}`)
    return false
  }
}

const results = []

results.push(
  await probe('GET /settings/modules', async () => {
    const result = await zoho.get('/settings/modules')
    return `${result?.modules?.length ?? 0} modules`
  }),
)

results.push(
  await probe(`GET /${MODULES.CANDIDATES}`, async () => {
    const result = await zoho.get(`/${MODULES.CANDIDATES}`, { per_page: 1 })
    return result?.data?.length ? `first: ${result.data[0].Full_Name ?? result.data[0].id}` : 'no records'
  }),
)

results.push(
  await probe(`GET /${MODULES.JOB_OPENINGS}`, async () => {
    const result = await zoho.get(`/${MODULES.JOB_OPENINGS}`, { per_page: 1 })
    return result?.data?.length ? `first: ${result.data[0].Posting_Title ?? result.data[0].id}` : 'no records'
  }),
)

results.push(
  await probe('GET /settings/fields?module=Candidates', async () => {
    const result = await zoho.get('/settings/fields', { module: MODULES.CANDIDATES })
    return `${result?.fields?.length ?? 0} fields`
  }),
)

const failed = results.filter((ok) => !ok).length
console.log(
  failed === 0
    ? '\nAll checks passed.\n'
    : `\n${failed} check(s) failed. OAUTH_SCOPE_MISMATCH means the scope list in .env is missing a permission; INVALID_TOKEN usually means the wrong data centre.\n`,
)

process.exit(failed === 0 ? 0 : 1)
