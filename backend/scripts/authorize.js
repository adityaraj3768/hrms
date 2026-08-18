/**
 * One-off OAuth helper.
 *
 *   npm run authorize            print the consent URL to open in a browser
 *   npm run authorize -- <code>  exchange a grant token pasted from the callback
 *
 * The normal path is to start the server and visit /api/auth/authorize, which
 * handles the redirect for you. This script exists for the case where the
 * callback host is not reachable from where the browser is — a remote box, a
 * locked-down network — and the code has to be moved by hand.
 */
import { config } from '../src/config/index.js'
import { buildAuthorizeUrl, exchangeCode } from '../src/zoho/oauth.js'
import { accountsUrl } from '../src/zoho/dc.js'

const [code] = process.argv.slice(2)

if (!config.zoho.hasOAuthApp) {
  console.error('ZOHO_CLIENT_ID and ZOHO_CLIENT_SECRET must be set in backend/.env first.')
  console.error('Register a "Server-based Application" at https://api-console.zoho.com')
  process.exit(1)
}

if (!code) {
  console.log('\nOpen this URL, approve access, then copy the `code` from the callback URL:\n')
  console.log(buildAuthorizeUrl())
  console.log('\nThen run:  npm run authorize -- <code>')
  console.log('\nThe grant token expires one minute after it is issued.\n')
  console.log(`Data centre: ${config.zoho.dc}  (${accountsUrl(config.zoho.dc)})`)
  console.log(`Redirect URI: ${config.zoho.redirectUri}  — must match the API console exactly\n`)
  process.exit(0)
}

try {
  const saved = await exchangeCode(code)
  console.log('\nAuthorized. Tokens written to', config.zoho.tokenStore)
  console.log('  data centre:', saved.dc)
  console.log('  api domain: ', saved.apiDomain)
  console.log('  scope:      ', saved.scope)
  console.log('\nRestart the backend — it will pick up the refresh token automatically.\n')
} catch (error) {
  console.error('\nAuthorization failed:', error.message)
  if (error.details) console.error(JSON.stringify(error.details, null, 2))
  process.exit(1)
}
