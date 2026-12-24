import { supabase } from './supabase'

const BUCKET = 'images'
const MAX_SIZE = 2 * 1024 * 1024 // 2 MB, same limit as the Supabase bucket
const EXTENSIONS = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
}

export const IMAGE_TYPES = Object.keys(EXTENSIONS).join(',')

// Returns an error message, or null when the file is fine
export function checkImage(file) {
  if (!EXTENSIONS[file.type]) return 'Use a JPG, PNG or WebP image.'
  if (file.size > MAX_SIZE) return 'The image is larger than 2 MB. Use a smaller one.'
  return null
}

// Uploads the file and returns its public web address
export async function uploadImage(folder, file) {
  const random = Math.random().toString(36).slice(2, 10)
  const path = `${folder}/${Date.now()}-${random}.${EXTENSIONS[file.type]}`

  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, file, { contentType: file.type })
  if (error) throw error

  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl
}

// Deletes image files that are no longer used. A failure here only leaves an
// unused file behind, so it is logged instead of stopping the admin.
export async function deleteImages(urls) {
  const marker = `/object/public/${BUCKET}/`
  const paths = urls
    .filter((url) => url?.includes(marker))
    .map((url) => url.split(marker)[1])
  if (paths.length === 0) return

  const { error } = await supabase.storage.from(BUCKET).remove(paths)
  if (error) console.warn('Could not delete old image:', error.message)
}

// Saves a record together with its image:
// 1. uploads the new image, 2. saves the record, 3. deletes the old image
export async function saveWithImage({ folder, image, save }) {
  const newUrl = image.file ? await uploadImage(folder, image.file) : null
  const finalUrl = newUrl ?? (image.removed ? null : image.savedUrl)

  let result
  try {
    result = await save(finalUrl)
  } catch (error) {
    if (newUrl) await deleteImages([newUrl])
    throw error
  }

  if (image.savedUrl && image.savedUrl !== finalUrl) {
    await deleteImages([image.savedUrl])
  }
  return result
}
