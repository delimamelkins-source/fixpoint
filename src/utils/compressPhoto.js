import imageCompression from 'browser-image-compression'

/**
 * Compresses large phone camera photos client-side before uploading to Supabase Storage.
 * Shrinks 8-12 MB photos down to ~300-400 KB for fast mobile uploads.
 */
export async function compressPhoto(file) {
  if (!file) return null
  if (file.size <= 350 * 1024) return file // Already lightweight

  const compressed = await imageCompression(file, {
    maxSizeMB: 0.4,
    maxWidthOrHeight: 1440,
    useWebWorker: true,
    fileType: file.type,
  })
  return compressed
}
