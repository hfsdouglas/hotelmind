import { PerfilForm } from '@/components/perfil/perfil_form'
import { usePageTitle } from '@/hooks/use_document_title'
import { usePerfil } from '@/hooks/use_perfil'

export function PerfilPage() {
  usePageTitle('Meu perfil')
  const { data: perfil, isLoading } = usePerfil()

  if (isLoading) return <p className="text-muted-foreground">Carregando...</p>
  if (!perfil) {
    return <p className="text-destructive">Perfil não encontrado.</p>
  }

  return <PerfilForm perfil={perfil} />
}
