import { money } from '@/lib/format'

export type TopRow = { producto: string; piezas: number; ingresos: number }
export type HourRow = { hora: number; ventas: number }
export type CategoryRow = { categoria: string; ingresos: number; piezas: number }

function Empty() {
  return (
    <p className="py-10 text-center text-sm text-slate-500">
      No hay ventas en este periodo.
    </p>
  )
}

/* 1. Productos más vendidos: barras horizontales con ranking */
export function TopProductsChart({ rows }: { rows: TopRow[] }) {
  if (rows.length === 0) return <Empty />
  const max = Math.max(...rows.map((r) => r.piezas))

  return (
    <ol className="space-y-3.5">
      {rows.map((r, i) => (
        <li key={r.producto}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 truncate text-slate-800">
              <span className="mr-2 inline-block w-4 tabular-nums text-slate-400">
                {i + 1}
              </span>
              {r.producto}
            </span>
            <span className="shrink-0 tabular-nums text-slate-600">{r.piezas} pzas</span>
          </div>
          <div
            className="mt-1 h-2 rounded-full bg-slate-100"
            title={`${r.producto}: ${r.piezas} piezas, ${money(r.ingresos)}`}
          >
            <div
              className="h-2 rounded-full bg-brand-600"
              style={{ width: `${(r.piezas / max) * 100}%` }}
            />
          </div>
        </li>
      ))}
    </ol>
  )
}

/* 2. Ventas por hora: columnas */
export function HoursChart({ rows }: { rows: HourRow[] }) {
  if (rows.length === 0) return <Empty />

  const byHour = new Map(rows.map((r) => [r.hora, r.ventas]))
  const first = Math.min(...rows.map((r) => r.hora))
  const last = Math.max(...rows.map((r) => r.hora))
  const hours = Array.from({ length: last - first + 1 }, (_, i) => first + i)
  const peak = rows.reduce((a, b) => (b.ventas > a.ventas ? b : a))
  const top = peak.ventas <= 10 ? Math.max(peak.ventas, 4) : Math.ceil(peak.ventas / 5) * 5

  return (
    <div>
      <div className="flex gap-2">
        {/* Eje vertical */}
        <div className="flex h-52 w-8 flex-col justify-between text-right text-xs tabular-nums text-slate-400">
          <span>{top}</span>
          <span>{Math.round(top / 2)}</span>
          <span>0</span>
        </div>

        <div className="min-w-0 flex-1">
          <div className="relative h-52">
            <div className="absolute inset-x-0 top-0 border-t border-slate-100" />
            <div className="absolute inset-x-0 top-1/2 border-t border-slate-100" />
            <div className="absolute inset-x-0 bottom-0 border-t border-slate-200" />
            <div className="absolute inset-0 flex items-end gap-1.5">
              {hours.map((h) => {
                const v = byHour.get(h) ?? 0
                return (
                  <div
                    key={h}
                    className="flex h-full flex-1 flex-col justify-end"
                    title={`${h}:00 h: ${v} ventas`}
                  >
                    <div
                      className={`rounded-t ${h === peak.hora ? 'bg-brand-700' : 'bg-brand-300'}`}
                      style={{ height: `${(v / top) * 100}%` }}
                    />
                  </div>
                )
              })}
            </div>
          </div>
          <div className="mt-1.5 flex gap-1.5">
            {hours.map((h) => (
              <span key={h} className="flex-1 text-center text-xs tabular-nums text-slate-500">
                {h}
              </span>
            ))}
          </div>
        </div>
      </div>

      <p className="mt-4 text-sm text-slate-600">
        La hora con más ventas es de {peak.hora}:00 a {peak.hora}:59, con{' '}
        <span className="font-medium text-slate-900">{peak.ventas}</span> ventas.
      </p>
    </div>
  )
}

/* 3. Ingresos por categoría: barra segmentada y leyenda */
const SHADES = ['#243a57', '#2c5282', '#35649d', '#4577ae', '#5f8dc0', '#8fb1d7', '#bad0e8', '#dce8f5']
const OTHERS = '#cbd5e1'

export function CategoryShareChart({ rows }: { rows: CategoryRow[] }) {
  if (rows.length === 0) return <Empty />

  const sorted = [...rows].sort((a, b) => b.ingresos - a.ingresos)
  const main = sorted.length > 9 ? sorted.slice(0, 8) : sorted
  const rest = sorted.length > 9 ? sorted.slice(8) : []
  const items = [
    ...main.map((r, i) => ({ name: r.categoria, value: r.ingresos, color: SHADES[i] ?? OTHERS })),
    ...(rest.length
      ? [{ name: 'Otras categorías', value: rest.reduce((s, r) => s + r.ingresos, 0), color: OTHERS }]
      : []),
  ]
  const total = items.reduce((s, i) => s + i.value, 0)

  return (
    <div>
      <div className="mb-5 flex items-baseline justify-between gap-3">
        <p className="text-sm text-slate-600">Ingresos del periodo</p>
        <p className="text-2xl font-semibold tabular-nums text-slate-900">{money(total)}</p>
      </div>

      <div className="flex h-4 overflow-hidden rounded-full bg-slate-100">
        {items.map((i) => (
          <div
            key={i.name}
            style={{ width: `${(i.value / total) * 100}%`, backgroundColor: i.color }}
            title={`${i.name}: ${money(i.value)}`}
          />
        ))}
      </div>

      <ul className="mt-5 grid gap-x-10 gap-y-2.5 sm:grid-cols-2">
        {items.map((i) => (
          <li key={i.name} className="flex items-center gap-3 text-sm">
            <span
              className="h-3 w-3 shrink-0 rounded-sm"
              style={{ backgroundColor: i.color }}
            />
            <span className="min-w-0 flex-1 truncate text-slate-800">{i.name}</span>
            <span className="tabular-nums text-slate-600">{money(i.value)}</span>
            <span className="w-14 text-right tabular-nums text-slate-500">
              {((i.value / total) * 100).toFixed(1)}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
