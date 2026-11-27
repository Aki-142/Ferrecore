import type { Metadata } from 'next'
import { Public_Sans } from 'next/font/google'
import './globals.css'

const publicSans = Public_Sans({
  subsets: ['latin'],
  variable: '--font-public-sans',
})

export const metadata: Metadata = {
  title: 'FerreCore | Punto de venta e inventario',
  description: 'Sistema de ventas e inventario para ferretería',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={publicSans.variable}>
      <body className="font-sans antialiased">{children}</body>
    </html>
  )
}
