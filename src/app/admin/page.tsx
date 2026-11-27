import { createClient } from '@/lib/supabase/server'
import { money, dayKey } from '@/lib/format'

export default async function AdminHome() {
  const supabase = await createClient()
  const since = new Date(Date.now() - 48 * 3600 * 1000).toISOString()

  const [recent, salesCount, productsCount, lowStock] = await Promise.all([
    supabase
      .from('sales')
      .select('total, created_at')
      .eq('status', 'completada')
      .gte('created_at', since),
    supabase
      .from('sales')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'completada'),
    supabase
      .from('products')
      .select('*', { count: 'exact', head: true })
      .eq('active', true),
    supabase
      .from('products')
      .select('id, name, stock', { count: 'exact' })
      .eq('active', true)
      .lt('stock', 10)
      .order('stock')
      .limit(8),
  ])

  const today = dayKey(new Date())
  const todaySales = (recent.data ?? []).filter((s) => dayKey(s.created_at) === today)
  const todayTotal = todaySales.reduce((sum, s) => sum + Number(s.total), 0)

  const cards = [
    { label: 'Ventas de hoy', value: String(todaySales.length), sub: `Suman ${money(todayTotal)}` },
    { label: 'Ventas registradas', value: String(salesCount.count ?? 0), sub: 'Solo las completadas' },
    { label: 'Productos activos', value: String(productsCount.count ?? 0), sub: 'Visibles en la tienda' },
    { label: 'Con poco stock', value: String(lowStock.count ?? 0), sub: 'Menos de 10 piezas' },
  ]

  return (
    <div className="space-y-6">
      <h1 className="text-lg font-semibold text-slate-900">Resumen</h1>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="card p-4">
            <p className="text-sm text-slate-500">{c.label}</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-slate-900">{c.value}</p>
            <p className="mt-0.5 text-xs text-slate-500">{c.sub}</p>
          </div>
        ))}
      </div>

      <section className="card">
        <h2 className="border-b border-slate-200 px-4 py-3 text-sm font-semibold text-slate-900">
          Productos por agotarse
        </h2>
        {(lowStock.data ?? []).length === 0 ? (
          <p className="px-4 py-6 text-sm text-slate-500">
            Todo el inventario tiene existencias suficientes.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100 text-sm">
            {lowStock.data!.map((p) => (
              <li key={p.id} className="flex justify-between px-4 py-2.5">
                <span className="text-slate-800">{p.name}</span>
                <span className={p.stock === 0 ? 'font-medium text-red-600' : 'text-amber-700'}>
                  {p.stock === 0 ? 'Agotado' : `${p.stock} piezas`}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
