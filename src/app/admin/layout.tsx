import Link from 'next/link'
import LogoutButton from '@/components/LogoutButton'
import AdminNav from '@/components/AdminNav'
import Brand from '@/components/Brand'

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <Brand />
            <span className="rounded bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-700">
              Administración
            </span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/tienda" className="link-action">
              Ir a la tienda
            </Link>
            <LogoutButton />
          </div>
        </div>
        <div className="mx-auto max-w-6xl px-4">
          <AdminNav />
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
    </div>
  )
}
