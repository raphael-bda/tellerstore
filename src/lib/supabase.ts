import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY
export const supabase = url && anonKey ? createClient(url, anonKey) : null

export type ProductStatus = 'available' | 'reserved' | 'sold'
export type Product = {
  id: string
  name: string
  category: string
  image_url: string
  description: string
  price: number
  original_price?: number | null
  quantity: number
  status: ProductStatus
  published_at: string
  featured: boolean
  on_sale: boolean
  details: Record<string, string>
}