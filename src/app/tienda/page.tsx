import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import LogoutButton from '@/components/LogoutButton'
import Catalog from '@/components/Catalog'
import Brand from '@/components/Brand'
import type { Category, Product } from '@/lib/types'

export default async function TiendaPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const [{ data: profile }, { data: categories }, { data: products }] =
    await Promise.all([
      supabase.from('profiles').select('full_name, role').eq('id', user!.id).single(),
      supabase.from('categories').select('id, name, image_url').order('id'),
      supabase
        .from('products')
        .select('id, category_id, name, description, price, stock, image_url')
        .eq('active', true)
        .order('name'),
    ])

  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
          <Brand />
          <div className="flex items-center gap-4">
            <span className="hidden text-sm text-slate-600 sm:inline">
              {profile?.full_name ?? user?.email}
            </span>
            {profile?.role === 'admin' && (
              <Link href="/admin" className="link-action">
                Administración
              </Link>
            )}
            <LogoutButton />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 pb-28 pt-6 lg:pb-8">
        <Catalog
          categories={(categories ?? []) as Category[]}
          products={(products ?? []) as Product[]}
        />
      </main>
    </div>
  )
}
