import { pick } from '../domain/fields.js'
import { formatDate, formatTime, toIso } from '../domain/format.js'

/** Zoho note → the shape the Notes tab renders. */
export function mapNote(record) {
  if (!record) return null

  const createdTime = pick(record, ['Created_Time', 'created_time'])

  return {
    id: String(record.id),
    title: pick(record, ['Note_Title', 'title']),
    content: pick(record, ['Note_Content', 'content']),
    author: pick(record, ['Created_By', 'created_by', 'Owner']),
    createdDate: formatDate(createdTime),
    createdTime: formatTime(createdTime),
    createdAt: toIso(createdTime),
    parentId: record.Parent_Id?.id ? String(record.Parent_Id.id) : null,
    parentName: record.Parent_Id?.name ?? null,
    module: pick(record, ['se_module', '$se_module']),
  }
}

/** Zoho attachment → a resume card entry. */
export function mapAttachment(record, { module, parentId }) {
  if (!record) return null

  const modifiedTime = pick(record, ['Modified_Time', 'Created_Time'])
  const size = Number(record.Size)

  return {
    id: String(record.id),
    name: pick(record, ['File_Name', 'Attachment_Name']) ?? 'attachment',
    size: Number.isFinite(size) ? size : null,
    updatedOn: formatDate(modifiedTime),
    updatedAt: toIso(modifiedTime),
    /**
     * Zoho's own download URL requires an OAuth header the browser cannot send,
     * so the UI is handed this backend route instead — it streams the file with
     * the token attached server-side.
     */
    downloadUrl: `/api/${module}/${parentId}/attachments/${record.id}`,
  }
}

/** Picks the attachment most likely to be the CV out of everything on a record. */
export function pickResume(attachments = []) {
  if (attachments.length === 0) return null

  const byResumeName = attachments.find((file) => /resume|cv|profile/i.test(file.name ?? ''))
  const byCategory = attachments.find((file) => /resume/i.test(file.category ?? ''))

  return byResumeName ?? byCategory ?? attachments[0]
}
