import { Avatar, AvatarFallback, AvatarImage } from '@hotelmind/ui'
import { Pencil } from 'lucide-react'
import { Link } from 'react-router-dom'
import { usePerfil } from '@/hooks/use_perfil'
import { iniciais } from '@/lib/iniciais'

interface SidebarAvatarLinkProps {
  nomeCompleto: string
  onNavigate: () => void
}

export function SidebarAvatarLink({
  nomeCompleto,
  onNavigate,
}: SidebarAvatarLinkProps) {
  const { data: perfil } = usePerfil()

  return (
    <Link
      to="/perfil"
      aria-label="Editar meu perfil"
      onClick={onNavigate}
      className="group relative shrink-0 cursor-pointer rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-foreground"
    >
      {/* Avatar side = info block height (4 lines: name, role, hotel, Sair; 20 + 3 x 16 = 68px). Keep in sync if lines are added or removed. */}
      <Avatar tone="on_primary" className="size-[4.25rem]">
        {perfil?.avatar && <AvatarImage src={perfil.avatar} alt="" />}
        <AvatarFallback className="bg-primary-foreground/20 text-primary-foreground font-semibold">
          {iniciais(nomeCompleto)}
        </AvatarFallback>
      </Avatar>
      <span
        aria-hidden="true"
        data-slot="avatar-edit-overlay"
        className="pointer-events-none absolute inset-1 flex items-center justify-center rounded-[9px] bg-black/0 opacity-0 transition group-hover:bg-black/30 group-hover:opacity-100 group-focus-visible:bg-black/30 group-focus-visible:opacity-100"
      >
        <Pencil className="size-5 text-white" />
      </span>
    </Link>
  )
}
