import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import {
  TopProductsChart,
  HoursChart,
  CategoryShareChart,
  type TopRow,
  type HourRow,
  type CategoryRow,
} from '@/components/charts'

const periods = [
  { value: '7', label: 'Últimos 7 días', days: 7 },
  { value: '30', label: 'Últimos 30 días', days: 30 },
  { value: 'todo', label: 'Todo el historial', days: null },
] as const

export default async function GraficasPage({
  searchParams,
}: {
  searchParams: Promise<{ dias?: string }>
}) {
  const { dias } = await searchParams
  const period = periods.find((p) => p.value === dias) ?? periods[1]

  const supabase = await createClient()
  const [top, hours, categories] = await Promise.all([
    supabase.rpc('stats_top_products', { p_days: period.days, p_limit: 8 }),
    supabase.rpc('stats_sales_by_hour', { p_days: period.days }),
    supabase.rpc('stats_sales_by_category', { p_days: period.days }),
  ])

  const failed = top.error ?? hours.error ?? categories.error

  const topRows = ((top.data ?? []) as TopRow[]).map((r) => ({
    ...r,
    piezas: Number(r.piezas),
    ingresos: Number(r.ingresos),
  }))
  const hourRows = ((hours.data ?? []) as HourRow[]).map((r) => ({
    hora: Number(r.hora),
    ventas: Number(r.ventas),
  }))
  const categoryRows = ((categories.data ?? []) as CategoryRow[]).map((r) => ({
    ...r,
    ingresos: Number(r.ingresos),
    piezas: Number(r.piezas),
  }))

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-slate-900">Gráficas</h1>
          <p className="mt-0.5 text-sm text-slate-600">
            Resumen de las ventas completadas. Las canceladas no se cuentan.
          </p>
        </div>
        <div className="inline-flex rounded-md border border-slate-300 bg-white p-0.5">
          {periods.map((p) => (
            <Link
              key={p.value}
              href={`/admin/graficas?dias=${p.value}`}
              className={`rounded px-3 py-1 text-sm transition-colors ${
                p.value === period.value
                  ? 'bg-brand-600 text-white'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              {p.label}
            </Link>
          ))}
        </div>
      </div>

      {failed ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <p className="font-medium">No se pudieron cargar las gráficas.</p>
          <p className="mt-1">
            Revisa que ya ejecutaste el archivo ferrecore_graficas.sql en Supabase.
          </p>
          <p className="mt-1 text-xs text-amber-800">Detalle: {failed.message}</p>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="card p-5">
            <h2 className="font-semibold text-slate-900">Productos más vendidos</h2>
            <p className="mb-5 mt-0.5 text-sm text-slate-500">Por piezas vendidas</p>
            <TopProductsChart rows={topRows} />
          </section>

          <section className="card p-5">
            <h2 className="font-semibold text-slate-900">Horas con más ventas</h2>
            <p className="mb-5 mt-0.5 text-sm text-slate-500">
              Número de ventas por hora del día
            </p>
            <HoursChart rows={hourRows} />
          </section>

          <section className="card p-5 lg:col-span-2">
            <h2 className="font-semibold text-slate-900">Ventas por categoría</h2>
            <p className="mb-5 mt-0.5 text-sm text-slate-500">
              Participación de cada categoría en los ingresos
            </p>
            <CategoryShareChart rows={categoryRows} />
          </section>
        </div>
      )}
    </div>
  )
}
