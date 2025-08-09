
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { AlertTriangle } from 'lucide-react'

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen text-center px-4 bg-background">
      <AlertTriangle className="w-16 h-16 text-destructive mb-4" />
      <h2 className="text-2xl font-semibold mb-2">Encuesta no disponible</h2>
      <p className="text-muted-foreground mb-6 max-w-md">
        No se pudo encontrar el acta de mantenimiento para esta encuesta, o la encuesta ya ha sido completada.
      </p>
      <Button asChild>
        <Link href="/actas">Volver al listado de Actas</Link>
      </Button>
    </div>
  )
}
