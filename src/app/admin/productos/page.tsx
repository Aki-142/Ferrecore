import { createClient } from '@/lib/supabase/server'
import ProductManager from '@/components/ProductManager'
import type { AdminProduct, Category } from '@/lib/types'

export default async function ProductosPage() {
  const supabase = await createClient()
  const [{ data: products }, { data: categories }] = await Promise.all([
    supabase
      .from('products')
      .select('id, category_id, name, description, price, stock, image_url, barcode, active')
      .order('name'),
    supabase.from('categories').select('id, name, image_url').order('id'),
  ])

  return (
    <ProductManager
      products={(products ?? []) as AdminProduct[]}
      categories={(categories ?? []) as Category[]}
    />
  )
}
