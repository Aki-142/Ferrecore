'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { money } from '@/lib/format'
import { BoxIcon } from '@/components/icons'
import type { AdminProduct, Category } from '@/lib/types'

const normalize = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

type Form = {
  name: string
  category_id: string
  description: string
  price: string
  stock: string
  barcode: string
  active: boolean
  image_url: string | null
}

const emptyForm = (categories: Category[]): Form => ({
  name: '',
  category_id: categories[0] ? String(categories[0].id) : '',
  description: '',
  price: '',
  stock: '0',
  barcode: '',
  active: true,
  image_url: null,
})

const toForm = (p: AdminProduct): Form => ({
  name: p.name,
  category_id: String(p.category_id),
  description: p.description ?? '',
  price: String(p.price),
  stock: String(p.stock),
  barcode: p.barcode ?? '',
  active: p.active,
  image_url: p.image_url,
})

export default function ProductManager({
  products,
  categories,
}: {
  products: AdminProduct[]
  categories: Category[]
}) {
  const router = useRouter()
  const supabase = createClient()

  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState<AdminProduct | 'new' | null>(null)
  const [form, setForm] = useState<Form>(emptyForm(categories))
  const [file, setFile] = useState<File | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const categoryName = useMemo(
    () => new Map(categories.map((c) => [c.id, c.name])),
    [categories]
  )

  const shown = products.filter(
    (p) => query.trim() === '' || normalize(p.name).includes(normalize(query.trim()))
  )

  const preview = useMemo(
    () => (file ? URL.createObjectURL(file) : form.image_url),
    [file, form.image_url]
  )

  function openNew() {
    setForm(emptyForm(categories))
    setFile(null)
    setError('')
    setEditing('new')
  }

  function openEdit(p: AdminProduct) {
    setForm(toForm(p))
    setFile(null)
    setError('')
    setEditing(p)
  }

  function close() {
    setEditing(null)
    setFile(null)
    setError('')
  }

  const set = <K extends keyof Form>(key: K, value: Form[K]) =>
    setForm((f) => ({ ...f, [key]: value }))

  async function save(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setSaving(true)
    try {
      const price = Number(form.price)
      const stock = Number(form.stock)
      if (!form.name.trim()) throw new Error('Escribe el nombre del producto.')
      if (!form.category_id) throw new Error('Elige una categoría.')
      if (!(price >= 0) || form.price === '') throw new Error('El precio no es válido.')
      if (!Number.isInteger(stock) || stock < 0) {
        throw new Error('El stock debe ser un número entero, de 0 en adelante.')
      }

      let image_url = form.image_url
      if (file) {
        if (!file.type.startsWith('image/')) throw new Error('El archivo debe ser una imagen.')
        if (file.size > 3 * 1024 * 1024) throw new Error('La imagen pesa más de 3 MB.')
        const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg'
        const path = `${crypto.randomUUID()}.${ext}`
        const { error: upErr } = await supabase.storage
          .from('product-images')
          .upload(path, file, { contentType: file.type })
        if (upErr) throw new Error('No se pudo subir la imagen: ' + upErr.message)
        image_url = supabase.storage.from('product-images').getPublicUrl(path).data.publicUrl
      }

      const payload = {
        name: form.name.trim(),
        category_id: Number(form.category_id),
        description: form.description.trim() || null,
        price,
        stock,
        barcode: form.barcode.trim() || null,
        active: form.active,
        image_url,
      }

      const { error: dbErr } =
        editing === 'new'
          ? await supabase.from('products').insert(payload)
          : await supabase.from('products').update(payload).eq('id', (editing as AdminProduct).id)

      if (dbErr) {
        throw new Error(
          dbErr.code === '23505'
            ? 'Ya existe un producto con ese código de barras.'
            : dbErr.message
        )
      }

      close()
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ocurrió un error.')
    } finally {
      setSaving(false)
    }
  }

  async function toggleActive(p: AdminProduct) {
    const { error } = await supabase
      .from('products')
      .update({ active: !p.active })
      .eq('id', p.id)
    if (!error) router.refresh()
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-lg font-semibold text-slate-900">Productos</h1>
        <button onClick={openNew} className="btn btn-primary">
          Nuevo producto
        </button>
      </div>

      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Buscar producto por nombre"
        aria-label="Buscar producto"
        className="input max-w-md"
      />

      <div className="card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
            <tr>
              <th className="px-4 py-3 font-medium">Producto</th>
              <th className="px-4 py-3 font-medium">Categoría</th>
              <th className="px-4 py-3 text-right font-medium">Precio</th>
              <th className="px-4 py-3 text-right font-medium">Stock</th>
              <th className="px-4 py-3 font-medium">Estado</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {shown.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                  No se encontraron productos.
                </td>
              </tr>
            )}
            {shown.map((p) => (
              <tr key={p.id} className="hover:bg-slate-50/70">
                <td className="px-4 py-3">
                  <div className={`flex items-center gap-3 ${p.active ? '' : 'opacity-50'}`}>
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-md bg-slate-100 text-slate-300">
                      {p.image_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={p.image_url} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <BoxIcon className="h-5 w-5" />
                      )}
                    </div>
                    <span className="font-medium text-slate-900">{p.name}</span>
                  </div>
                </td>
                <td className="px-4 py-3 text-slate-600">
                  {categoryName.get(p.category_id) ?? '—'}
                </td>
                <td className="px-4 py-3 text-right tabular-nums">{money(Number(p.price))}</td>
                <td
                  className={`px-4 py-3 text-right tabular-nums ${
                    p.stock === 0
                      ? 'font-medium text-red-600'
                      : p.stock < 10
                        ? 'font-medium text-amber-700'
                        : ''
                  }`}
                >
                  {p.stock}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                      p.active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {p.active ? 'Visible' : 'Oculto'}
                  </span>
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right">
                  <button onClick={() => openEdit(p)} className="link-action mr-4">
                    Editar
                  </button>
                  <button
                    onClick={() => toggleActive(p)}
                    className="text-sm text-slate-600 hover:text-slate-900 hover:underline"
                  >
                    {p.active ? 'Ocultar' : 'Mostrar'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing && (
        <div className="fixed inset-0 z-20 flex items-end justify-center bg-slate-900/40 sm:items-center sm:p-4">
          <form
            onSubmit={save}
            className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-xl bg-white shadow-xl sm:rounded-xl"
          >
            <div className="border-b border-slate-200 px-5 py-4">
              <h2 className="text-base font-semibold text-slate-900">
                {editing === 'new' ? 'Nuevo producto' : 'Editar producto'}
              </h2>
            </div>

            <div className="space-y-4 px-5 py-4">
              <div className="flex items-center gap-4">
                <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-md bg-slate-100 text-slate-300">
                  {preview ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={preview} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <BoxIcon className="h-8 w-8" />
                  )}
                </div>
                <div className="min-w-0">
                  <label htmlFor="image" className="label">
                    Imagen
                  </label>
                  <input
                    id="image"
                    type="file"
                    accept="image/*"
                    onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                    className="w-full text-xs text-slate-600"
                  />
                  <p className="mt-1 text-xs text-slate-500">JPG o PNG, hasta 3 MB.</p>
                </div>
              </div>

              <div>
                <label htmlFor="name" className="label">
                  Nombre
                </label>
                <input
                  id="name"
                  value={form.name}
                  onChange={(e) => set('name', e.target.value)}
                  className="input"
                />
              </div>

              <div>
                <label htmlFor="category" className="label">
                  Categoría
                </label>
                <select
                  id="category"
                  value={form.category_id}
                  onChange={(e) => set('category_id', e.target.value)}
                  className="input"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="price" className="label">
                    Precio (MXN)
                  </label>
                  <input
                    id="price"
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.price}
                    onChange={(e) => set('price', e.target.value)}
                    className="input"
                  />
                </div>
                <div>
                  <label htmlFor="stock" className="label">
                    Stock
                  </label>
                  <input
                    id="stock"
                    type="number"
                    min="0"
                    step="1"
                    value={form.stock}
                    onChange={(e) => set('stock', e.target.value)}
                    className="input"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="description" className="label">
                  Descripción <span className="font-normal text-slate-500">(opcional)</span>
                </label>
                <input
                  id="description"
                  value={form.description}
                  onChange={(e) => set('description', e.target.value)}
                  className="input"
                />
              </div>

              <div>
                <label htmlFor="barcode" className="label">
                  Código de barras <span className="font-normal text-slate-500">(opcional)</span>
                </label>
                <input
                  id="barcode"
                  value={form.barcode}
                  onChange={(e) => set('barcode', e.target.value)}
                  className="input"
                />
              </div>

              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={form.active}
                  onChange={(e) => set('active', e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 accent-brand-600"
                />
                Mostrar en la tienda
              </label>

              {error && (
                <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                  {error}
                </p>
              )}
            </div>

            <div className="flex justify-end gap-3 border-t border-slate-200 px-5 py-4">
              <button type="button" onClick={close} className="btn btn-secondary">
                Cancelar
              </button>
              <button disabled={saving} className="btn btn-primary">
                {saving ? 'Guardando...' : 'Guardar cambios'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
