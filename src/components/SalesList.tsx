'use client'

import { Fragment, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { money, formatDate } from '@/lib/format'
import type { SaleRow } from '@/lib/types'

const filters = [
  { value: 'todas', label: 'Todas' },
  { value: 'completada', label: 'Completadas' },
  { value: 'cancelada', label: 'Canceladas' },
] as const

export default function SalesList({ sales }: { sales: SaleRow[] }) {
  const router = useRouter()
  const supabase = createClient()
  const [filter, setFilter] = useState<(typeof filters)[number]['value']>('todas')
  const [openId, setOpenId] = useState<number | null>(null)
  const [busyId, setBusyId] = useState<number | null>(null)
  const [error, setError] = useState('')

  const shown = sales.filter((s) => filter === 'todas' || s.status === filter)

  async function cancel(id: number) {
    if (
      !confirm(
        `¿Cancelar la venta ${id}? Las piezas vendidas regresarán al inventario.`
      )
    ) {
      return
    }
    setError('')
    setBusyId(id)
    const { error } = await supabase.rpc('cancel_sale', { p_sale_id: id })
    setBusyId(null)
    if (error) {
      setError(error.message)
      return
    }
    router.refresh()
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-lg font-semibold text-slate-900">Ventas</h1>
        <div className="inline-flex rounded-md border border-slate-300 bg-white p-0.5">
          {filters.map((f) => (
            <button
              key={f.value}
              onClick={() => setFilter(f.value)}
              className={`rounded px-3 py-1 text-sm transition-colors ${
                filter === f.value
                  ? 'bg-brand-600 text-white'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      <div className="card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
            <tr>
              <th className="px-4 py-3 font-medium">Venta</th>
              <th className="px-4 py-3 font-medium">Fecha</th>
              <th className="px-4 py-3 font-medium">Atendió</th>
              <th className="px-4 py-3 font-medium">Pago</th>
              <th className="px-4 py-3 text-right font-medium">Total</th>
              <th className="px-4 py-3 font-medium">Estado</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {shown.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                  No hay ventas con este filtro.
                </td>
              </tr>
            )}
            {shown.map((s) => (
              <Fragment key={s.id}>
                <tr className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 tabular-nums text-slate-600">{s.id}</td>
                  <td className="whitespace-nowrap px-4 py-3">{formatDate(s.created_at)}</td>
                  <td className="px-4 py-3">{s.profiles?.full_name ?? '—'}</td>
                  <td className="px-4 py-3 capitalize">{s.payment_method}</td>
                  <td className="px-4 py-3 text-right font-medium tabular-nums">
                    {money(Number(s.total))}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        s.status === 'completada'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-red-50 text-red-700'
                      }`}
                    >
                      {s.status === 'completada' ? 'Completada' : 'Cancelada'}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <button
                      onClick={() => setOpenId(openId === s.id ? null : s.id)}
                      className="link-action mr-4"
                    >
                      {openId === s.id ? 'Ocultar detalle' : 'Ver detalle'}
                    </button>
                    {s.status === 'completada' && (
                      <button
                        onClick={() => cancel(s.id)}
                        disabled={busyId === s.id}
                        className="text-sm font-medium text-red-700 hover:underline disabled:opacity-50"
                      >
                        {busyId === s.id ? 'Cancelando...' : 'Cancelar venta'}
                      </button>
                    )}
                  </td>
                </tr>
                {openId === s.id && (
                  <tr className="bg-slate-50">
                    <td colSpan={7} className="px-4 py-3">
                      <ul className="max-w-md space-y-1">
                        {s.sale_items.map((it, i) => (
                          <li key={i} className="flex justify-between gap-4">
                            <span>
                              {it.quantity} × {it.products?.name ?? 'Producto eliminado'}
                            </span>
                            <span className="tabular-nums">
                              {money(it.quantity * Number(it.unit_price))}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>

      <p className="text-xs text-slate-500">Se muestran las últimas 100 ventas.</p>
    </div>
  )
}
