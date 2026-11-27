export default function Brand({ className = 'text-lg' }: { className?: string }) {
  return (
    <span className={`font-semibold tracking-tight text-slate-900 ${className}`}>
      FerreCore
    </span>
  )
}
