export const TZ = 'America/Ciudad_Juarez'

export const money = (n: number) =>
  new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(n)

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleString('es-MX', {
    timeZone: TZ,
    dateStyle: 'short',
    timeStyle: 'short',
  })

// "2026-10-10" en la zona horaria de la tienda
export const dayKey = (d: Date | string) =>
  new Date(d).toLocaleDateString('en-CA', { timeZone: TZ })
