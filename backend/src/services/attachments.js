import { zohoRequest } from '../zoho/client.js'
import { config } from '../config/index.js'
import { NotFoundError } from '../lib/errors.js'
import { demoAttachmentStream } from '../demo/transport.js'

/**
 * Attachment download proxy.
 *
 * Zoho's file URL needs an `Authorization: Zoho-oauthtoken` header, which a
 * browser `<a href>` or `<iframe>` cannot supply — and handing the access token
 * to the frontend so it could would leak an org-wide credential into every tab.
 * The backend fetches the file and streams it through instead.
 */
export async function streamAttachment({ module, recordId, attachmentId, res }) {
  if (config.demoMode) return demoAttachmentStream({ attachmentId, res })

  const upstream = await zohoRequest(
    'GET',
    `/${module}/${recordId}/Attachments/${attachmentId}`,
    { raw: true },
  )

  if (!upstream?.body) throw new NotFoundError('Attachment not found')

  const disposition = upstream.headers.get('content-disposition')
  res.setHeader(
    'content-type',
    upstream.headers.get('content-type') ?? 'application/octet-stream',
  )
  // `inline` so a PDF opens in the browser's viewer, matching "View Resume".
  res.setHeader('content-disposition', disposition ?? 'inline')

  const length = upstream.headers.get('content-length')
  if (length) res.setHeader('content-length', length)

  const buffer = Buffer.from(await upstream.arrayBuffer())
  res.end(buffer)
}
