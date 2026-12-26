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

  // Supabase deletes up to 1000 files per request
  for (let start = 0; start < paths.length; start += 1000) {
    const { error } = await supabase.storage
      .from(BUCKET)
      .remove(paths.slice(start, start + 1000))
    if (error) console.warn('Could not delete old image:', error.message)
  }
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

// ---------- Product photos: up to five for each product ----------

export const MAX_PHOTOS = 5
const MAX_PHOTO_SIZE = 20 * 1024 * 1024 // before it is made smaller
const PHOTO_WIDTH = 1200 // longest side, in pixels
const SMALL_ENOUGH = 300 * 1024 // 300 KB

// The main photo is in image_url and the others are in extra_image_urls
export function productPhotos(product) {
  return [product.image_url, ...(product.extra_image_urls ?? [])].filter(Boolean)
}

// Makes a photo smaller so the free Supabase storage lasts longer.
// A 5 MB phone photo becomes about 0.2 MB.
export async function shrinkPhoto(file) {
  if (!EXTENSIONS[file.type]) throw new Error(`"${file.name}" is not a JPG, PNG or WebP image.`)
  if (file.size > MAX_PHOTO_SIZE) throw new Error(`"${file.name}" is larger than 20 MB.`)

  let picture
  try {
    picture = await createImageBitmap(file)
  } catch (error) {
    throw new Error(`"${file.name}" cannot be opened. Choose another photo.`, { cause: error })
  }

  const scale = Math.min(1, PHOTO_WIDTH / Math.max(picture.width, picture.height))
  if (scale === 1 && file.size <= SMALL_ENOUGH) {
    picture.close()
    return file
  }

  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(picture.width * scale))
  canvas.height = Math.max(1, Math.round(picture.height * scale))
  const paint = canvas.getContext('2d')
  paint.imageSmoothingQuality = 'high'
  paint.fillStyle = '#fff' // JPG has no transparent background
  paint.fillRect(0, 0, canvas.width, canvas.height)
  paint.drawImage(picture, 0, 0, canvas.width, canvas.height)
  picture.close()

  const small = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.82))
  if (!small) throw new Error(`"${file.name}" cannot be made smaller. Choose another photo.`)
  return small
}

// Saves a record together with its list of photos:
// 1. uploads the new photos, 2. saves the record, 3. deletes the removed photos.
// Each photo is { url } when already saved, or { url, file } when new.
export async function saveWithPhotos({ folder, savedUrls, photos, save }) {
  const uploaded = []
  const urls = []
  try {
    for (const photo of photos) {
      if (photo.file) {
        const url = await uploadImage(folder, photo.file)
        uploaded.push(url)
        urls.push(url)
      } else {
        urls.push(photo.url)
      }
    }
    await save(urls)
  } catch (error) {
    await deleteImages(uploaded)
    throw error
  }
  await deleteImages(savedUrls.filter((url) => !urls.includes(url)))
}
