'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { ChartIcon } from '@/components/icons'

export type DashboardLink = {
  id: number
  title: string
  description: string | null
  url: string
  position: number
}

type Form = { title: string; url: string; description: string }

export default function DashboardManager({ dashboards }: { dashboards: DashboardLink[] }) {
  const router = useRouter()
  const supabase = createClient()

  const [editing, setEditing] = useState<DashboardLink | 'new' | null>(null)
  const [form, setForm] = useState<Form>({ title: '', url: '', description: '' })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  function openNew() {
    setForm({ title: '', url: '', description: '' })
    setError('')
    setEditing('new')
  }

  function openEdit(d: DashboardLink) {
    setForm({ title: d.title, url: d.url, description: d.description ?? '' })
    setError('')
    setEditing(d)
  }

  async function save(e: React.FormEvent) {
    e.preventDefault()
    setError('')

    const title = form.title.trim()
    const url = form.url.trim()
    if (!title) return setError('Escribe un título para el dashboard.')
    try {
      if (new URL(url).protocol !== 'https:') throw new Error()
    } catch {
      return setError('El enlace debe ser una dirección válida que empiece con https://')
    }

    setSaving(true)
    const payload = { title, url, description: form.description.trim() || null }
    const { error: dbErr } =
      editing === 'new'
        ? await supabase
            .from('dashboards')
            .insert({ ...payload, position: Math.max(0, ...dashboards.map((d) => d.position)) + 1 })
        : await supabase
            .from('dashboards')
            .update(payload)
            .eq('id', (editing as DashboardLink).id)
    setSaving(false)

    if (dbErr) return setError(dbErr.message)
    setEditing(null)
    router.refresh()
  }

  async function remove(d: DashboardLink) {
    if (!confirm(`¿Quitar "${d.title}" de esta lista? El dashboard seguirá existiendo en Superset.`)) {
      return
    }
    const { error } = await supabase.from('dashboards').delete().eq('id', d.id)
    if (!error) router.refresh()
  }

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-slate-900">Gráficas</h1>
          <p className="mt-0.5 text-sm text-slate-600">
            Dashboards de Superset con los datos de ventas e inventario.
          </p>
        </div>
        <button onClick={openNew} className="btn btn-primary shrink-0">
          Agregar dashboard
        </button>
      </div>

      {dashboards.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-300 px-6 py-12 text-center">
          <p className="text-sm text-slate-600">
            Todavía no hay dashboards. Agrega el primero con su enlace de Superset.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {dashboards.map((d) => (
            <div key={d.id} className="card flex flex-col gap-3 p-4">
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-brand-50 text-brand-700">
                  <ChartIcon className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <h3 className="font-medium text-slate-900">{d.title}</h3>
                  {d.description && (
                    <p className="mt-0.5 text-sm text-slate-600">{d.description}</p>
                  )}
                </div>
              </div>
              <div className="mt-auto flex items-center justify-between">
                <a
                  href={d.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-primary btn-sm"
                >
                  Abrir dashboard
                </a>
                <div className="flex gap-4">
                  <button onClick={() => openEdit(d)} className="link-action">
                    Editar
                  </button>
                  <button
                    onClick={() => remove(d)}
                    className="text-sm font-medium text-red-700 hover:underline"
                  >
                    Quitar
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {editing && (
        <div className="fixed inset-0 z-20 flex items-end justify-center bg-slate-900/40 sm:items-center sm:p-4">
          <form
            onSubmit={save}
            className="w-full max-w-md rounded-t-xl bg-white shadow-xl sm:rounded-xl"
          >
            <div className="border-b border-slate-200 px-5 py-4">
              <h2 className="text-base font-semibold text-slate-900">
                {editing === 'new' ? 'Agregar dashboard' : 'Editar dashboard'}
              </h2>
            </div>

            <div className="space-y-4 px-5 py-4">
              <div>
                <label htmlFor="title" className="label">
                  Título
                </label>
                <input
                  id="title"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="input"
                />
              </div>
              <div>
                <label htmlFor="url" className="label">
                  Enlace
                </label>
                <input
                  id="url"
                  value={form.url}
                  onChange={(e) => setForm({ ...form, url: e.target.value })}
                  placeholder="https://"
                  className="input"
                />
                <p className="mt-1 text-xs text-slate-500">
                  En Superset usa Compartir y copia el enlace permanente.
                </p>
              </div>
              <div>
                <label htmlFor="description" className="label">
                  Descripción <span className="font-normal text-slate-500">(opcional)</span>
                </label>
                <input
                  id="description"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="input"
                />
              </div>

              {error && (
                <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                  {error}
                </p>
              )}
            </div>

            <div className="flex justify-end gap-3 border-t border-slate-200 px-5 py-4">
              <button type="button" onClick={() => setEditing(null)} className="btn btn-secondary">
                Cancelar
              </button>
              <button disabled={saving} className="btn btn-primary">
                {saving ? 'Guardando...' : 'Guardar'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
