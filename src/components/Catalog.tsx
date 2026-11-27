'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { money } from '@/lib/format'
import { BoxIcon, CartIcon } from '@/components/icons'
import type { Category, Product } from '@/lib/types'

const normalize = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

type Props = { categories: Category[]; products: Product[] }

export default function Catalog({ categories, products }: Props) {
  const router = useRouter()
  const supabase = createClient()

  const [categoryId, setCategoryId] = useState<number | null>(null)
  const [query, setQuery] = useState('')
  const [cart, setCart] = useState<Record<number, number>>({})
  const [open, setOpen] = useState(false)
  const [payment, setPayment] = useState('efectivo')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [ticket, setTicket] = useState<{ id: number; total: number } | null>(null)

  const categoryById = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  )

  const visible = useMemo(() => {
    const q = normalize(query.trim())
    return products.filter(
      (p) =>
        (categoryId === null || p.category_id === categoryId) &&
        (q === '' || normalize(p.name).includes(q))
    )
  }, [products, categoryId, query])

  const lines = useMemo(
    () =>
      products
        .filter((p) => cart[p.id])
        .map((p) => ({ product: p, qty: cart[p.id] })),
    [products, cart]
  )
  const count = lines.reduce((s, l) => s + l.qty, 0)
  const total = lines.reduce((s, l) => s + l.qty * l.product.price, 0)

  function add(p: Product) {
    setTicket(null)
    setCart((c) => {
      const current = c[p.id] ?? 0
      if (current >= p.stock) return c
      return { ...c, [p.id]: current + 1 }
    })
  }

  function change(p: Product, delta: number) {
    setCart((c) => {
      const next = (c[p.id] ?? 0) + delta
      const copy = { ...c }
      if (next <= 0) delete copy[p.id]
      else if (next <= p.stock) copy[p.id] = next
      return copy
    })
  }

  async function confirmSale() {
    setError('')
    setSaving(true)
    const { data, error } = await supabase.rpc('create_sale', {
      p_items: lines.map((l) => ({ product_id: l.product.id, quantity: l.qty })),
      p_payment: payment,
    })
    setSaving(false)

    if (error) {
      setError(error.message)
      router.refresh() // por si el stock cambió
      return
    }
    setTicket({ id: data as number, total })
    setCart({})
    setOpen(false)
    router.refresh() // actualiza el stock mostrado
  }

  // Panel de la venta actual: se usa en la columna lateral (escritorio)
  // y en la hoja inferior (celular)
  function renderTicket() {
    return (
      <>
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">Venta actual</h2>
          {count > 0 && (
            <button
              onClick={() => setCart({})}
              className="text-sm text-slate-500 hover:text-slate-800"
            >
              Vaciar
            </button>
          )}
        </div>

        {lines.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-500">
            Aún no hay productos. Agrégalos desde el catálogo.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-slate-100">
            {lines.map(({ product: p, qty }) => (
              <li key={p.id} className="py-3">
                <p className="text-sm font-medium leading-snug text-slate-900">{p.name}</p>
                <div className="mt-2 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => change(p, -1)}
                      aria-label={`Quitar una pieza de ${p.name}`}
                      className="flex h-7 w-7 items-center justify-center rounded border border-slate-300 text-slate-700 hover:bg-slate-50"
                    >
                      −
                    </button>
                    <span className="w-6 text-center text-sm tabular-nums">{qty}</span>
                    <button
                      onClick={() => change(p, 1)}
                      disabled={qty >= p.stock}
                      aria-label={`Agregar una pieza de ${p.name}`}
                      className="flex h-7 w-7 items-center justify-center rounded border border-slate-300 text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                    >
                      +
                    </button>
                    <span className="ml-1 text-xs text-slate-500">{money(p.price)} c/u</span>
                  </div>
                  <span className="text-sm font-medium tabular-nums text-slate-900">
                    {money(p.price * qty)}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-4 space-y-3 border-t border-dashed border-slate-300 pt-4">
          <div>
            <label htmlFor="payment" className="label">
              Forma de pago
            </label>
            <select
              id="payment"
              value={payment}
              onChange={(e) => setPayment(e.target.value)}
              className="input"
            >
              <option value="efectivo">Efectivo</option>
              <option value="tarjeta">Tarjeta</option>
              <option value="transferencia">Transferencia</option>
            </select>
          </div>

          <div className="flex items-baseline justify-between">
            <span className="text-sm text-slate-600">Total</span>
            <span className="text-2xl font-semibold tabular-nums text-slate-900">
              {money(total)}
            </span>
          </div>

          {error && (
            <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </p>
          )}

          <button
            onClick={confirmSale}
            disabled={saving || count === 0}
            className="btn btn-primary w-full py-2.5"
          >
            {saving ? 'Registrando...' : 'Confirmar venta'}
          </button>
        </div>
      </>
    )
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
      <section className="min-w-0 space-y-4">
        {ticket && (
          <div className="flex items-center justify-between rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            <span>
              Venta {ticket.id} registrada por {money(ticket.total)}.
            </span>
            <button onClick={() => setTicket(null)} className="font-medium hover:underline">
              Cerrar
            </button>
          </div>
        )}

        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar producto por nombre"
          aria-label="Buscar producto"
          className="input py-2.5"
        />

        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-wrap lg:px-0">
          {[{ id: null, name: 'Todas' }, ...categories].map((c) => {
            const active = categoryId === c.id
            return (
              <button
                key={c.id ?? 'all'}
                onClick={() => setCategoryId(c.id)}
                className={`shrink-0 rounded-full border px-3.5 py-1.5 text-sm transition-colors ${
                  active
                    ? 'border-brand-600 bg-brand-600 text-white'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {c.name}
              </button>
            )
          })}
        </div>

        {visible.length === 0 ? (
          <p className="py-16 text-center text-sm text-slate-500">
            No hay productos que coincidan. Prueba con otro nombre o categoría.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
            {visible.map((p) => {
              const inCart = cart[p.id] ?? 0
              const soldOut = p.stock <= 0
              return (
                <article key={p.id} className="card flex flex-col overflow-hidden">
                  <div className="relative aspect-[4/3] bg-slate-100">
                    {p.image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={p.image_url}
                        alt={p.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-slate-300">
                        <BoxIcon className="h-10 w-10" />
                      </div>
                    )}
                    {soldOut && (
                      <span className="absolute left-2 top-2 rounded bg-slate-800/85 px-2 py-0.5 text-xs text-white">
                        Agotado
                      </span>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col p-3">
                    <p className="text-xs text-slate-500">
                      {categoryById.get(p.category_id)?.name}
                    </p>
                    <h3 className="mt-0.5 text-sm font-medium leading-snug text-slate-900">
                      {p.name}
                    </h3>
                    <p
                      className={`mt-1 text-xs ${
                        !soldOut && p.stock <= 5 ? 'text-amber-700' : 'text-slate-500'
                      }`}
                    >
                      {soldOut
                        ? 'Sin existencias'
                        : p.stock <= 5
                          ? `Quedan ${p.stock}`
                          : `${p.stock} disponibles`}
                    </p>
                    {inCart > 0 && (
                      <p className="text-xs text-brand-700">En la venta: {inCart}</p>
                    )}

                    <div className="mt-auto flex items-center justify-between gap-2 pt-3">
                      <span className="font-semibold tabular-nums text-slate-900">
                        {money(p.price)}
                      </span>
                      <button
                        disabled={soldOut || inCart >= p.stock}
                        onClick={() => add(p)}
                        className="btn btn-primary btn-sm"
                      >
                        Agregar
                      </button>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </section>

      {/* Escritorio: la venta siempre a la vista */}
      <aside className="hidden lg:block">
        <div className="card sticky top-6 p-4">{renderTicket()}</div>
      </aside>

      {/* Celular: barra inferior y hoja con el detalle */}
      {count > 0 && !open && (
        <div className="fixed inset-x-0 bottom-0 z-10 border-t border-slate-200 bg-white p-3 lg:hidden">
          <button
            onClick={() => setOpen(true)}
            className="btn btn-primary w-full justify-between py-3"
          >
            <span className="flex items-center gap-2">
              <CartIcon className="h-5 w-5" />
              {count} {count === 1 ? 'artículo' : 'artículos'}
            </span>
            <span className="tabular-nums">{money(total)}</span>
          </button>
        </div>
      )}

      {open && (
        <div
          className="fixed inset-0 z-20 flex items-end bg-slate-900/40 lg:hidden"
          onClick={() => setOpen(false)}
        >
          <div
            className="max-h-[88vh] w-full overflow-y-auto rounded-t-xl bg-white p-4"
            onClick={(e) => e.stopPropagation()}
          >
            {renderTicket()}
            <button onClick={() => setOpen(false)} className="btn btn-secondary mt-3 w-full">
              Seguir agregando
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
