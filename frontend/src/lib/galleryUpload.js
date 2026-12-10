const allowedTypes = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp'])
const maxBytes = 5 * 1024 * 1024
const maxDimension = 1920

export async function prepareGalleryImage(file) {
  if (!allowedTypes.has(file.type)) throw new Error('Usa una imagen JPG, PNG o WebP.')
  if (!file.size || file.size > maxBytes) throw new Error('Selecciona una imagen de hasta 5 MB.')
  let bitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    throw new Error('No se pudo leer la imagen. Comprueba que el archivo se abre correctamente.')
  }

  try {
    const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    const context = canvas.getContext('2d')
    if (!context) throw new Error('El navegador no pudo preparar la imagen.')
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)

    const image = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', 0.86))
    if (!image || image.type !== 'image/webp' || image.size > maxBytes) {
      throw new Error('No se pudo optimizar la imagen a WebP dentro del límite de 5 MB.')
    }
    return image
  } finally {
    bitmap.close()
  }
}
