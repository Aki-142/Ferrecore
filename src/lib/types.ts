export type Category = {
  id: number
  name: string
  image_url: string | null
}

export type Product = {
  id: number
  category_id: number
  name: string
  description: string | null
  price: number
  stock: number
  image_url: string | null
}

export type AdminProduct = Product & {
  barcode: string | null
  active: boolean
}

export type SaleRow = {
  id: number
  total: number
  payment_method: string
  status: 'completada' | 'cancelada'
  created_at: string
  profiles: { full_name: string | null } | null
  sale_items: {
    quantity: number
    unit_price: number
    products: { name: string } | null
  }[]
}
