import { createClient } from '@/lib/supabase/server'
import SalesList from '@/components/SalesList'
import type { SaleRow } from '@/lib/types'

export default async function VentasPage() {
  const supabase = await createClient()
  const { data } = await supabase
    .from('sales')
    .select(
      'id, total, payment_method, status, created_at, profiles(full_name), sale_items(quantity, unit_price, products(name))'
    )
    .order('created_at', { ascending: false })
    .limit(100)

  return <SalesList sales={(data ?? []) as unknown as SaleRow[]} />
}
