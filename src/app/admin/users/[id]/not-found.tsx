
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { AlertTriangle } from 'lucide-react'

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-200px)] text-center px-4">
      <AlertTriangle className="w-16 h-16 text-destructive mb-4" />
      <h2 className="text-2xl font-semibold mb-2">Usuario No Encontrado</h2>
      <p className="text-muted-foreground mb-6">
        No pudimos encontrar el perfil del usuario que estás buscando.
      </p>
      <Button asChild>
        <Link href="/admin/users">Volver al listado de usuarios</Link>
      </Button>
    </div>
  )
}
