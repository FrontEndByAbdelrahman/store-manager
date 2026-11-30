import { supabase } from './supabase'

export const PRODUCT_IMAGES_BUCKET = 'product-images'

export async function uploadProductImage(file) {
  const ext = file.name.split('.').pop() || 'jpg'
  const path = `${crypto.randomUUID()}.${ext}`

  const { error } = await supabase.storage
    .from(PRODUCT_IMAGES_BUCKET)
    .upload(path, file)

  if (error) throw error

  const {
    data: { publicUrl },
  } = supabase.storage.from(PRODUCT_IMAGES_BUCKET).getPublicUrl(path)

  return publicUrl
}
