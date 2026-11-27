import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@hotelmind/ui'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { authService } from '@/api/auth.service'
import { usuariosService } from '@/api/usuarios.service'

interface DiscountLimitModalProps {
  open: boolean
  limit: number
  discount: number
  onConfirm: (token: string) => void
  onCancel: () => void
}

function format_percentage(value: number) {
  return `${new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 }).format(value)}%`
}

// biome-ignore lint/suspicious/noExplicitAny: Axios error handling
function error_message(err: any) {
  const status = err?.response?.status
  if (status === 401) return 'Senha inválida.'
  if (status === 404) return 'Usuário master não encontrado.'
  if (status === 429)
    return 'Muitas tentativas. Aguarde alguns minutos e tente novamente.'
  return 'Não foi possível validar a autorização.'
}

export function DiscountLimitModal({
  open,
  limit,
  discount,
  onConfirm,
  onCancel,
}: DiscountLimitModalProps) {
  const [masterId, setMasterId] = useState('')
  const [password, setPassword] = useState('')

  const { data: masters, isPending } = useQuery({
    queryKey: ['usuarios', 'masters'],
    queryFn: () => usuariosService.masters(),
    enabled: open,
  })

  const mutation = useMutation({
    mutationFn: () =>
      authService.authorizeDiscount({ master_user_id: masterId, password }),
    onSuccess: ({ token }) => {
      setPassword('')
      onConfirm(token)
    },
  })

  const withoutMasters = !isPending && (masters?.length ?? 0) === 0
  const canConfirm =
    Boolean(masterId) &&
    password.length > 0 &&
    !mutation.isPending &&
    !withoutMasters

  function handleOpenChange(next_open: boolean) {
    if (next_open) return
    setPassword('')
    mutation.reset()
    onCancel()
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Desconto acima do limite</DialogTitle>
          <DialogDescription>
            O limite de desconto do seu perfil é {format_percentage(limit)}.
            Você informou {format_percentage(discount)}. Peça a um usuário
            master para liberar.
          </DialogDescription>
        </DialogHeader>

        <form
          className="space-y-4"
          onSubmit={event => {
            event.preventDefault()
            // The dialog is portaled: stop the submit from reaching the page form.
            event.stopPropagation()
            if (canConfirm) mutation.mutate()
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor="master_discount">Usuário master</Label>
            {withoutMasters ? (
              <p className="text-sm text-muted-foreground">
                Nenhum usuário master disponível
              </p>
            ) : (
              <Select value={masterId} onValueChange={setMasterId}>
                <SelectTrigger id="master_discount" aria-label="Usuário master">
                  <SelectValue placeholder="Selecione o usuário master" />
                </SelectTrigger>
                <SelectContent>
                  {(masters ?? []).map(master => (
                    <SelectItem key={master.id} value={master.id}>
                      {master.nome_completo}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="master_discount_password">Senha do master</Label>
            <Input
              id="master_discount_password"
              type="password"
              autoComplete="off"
              value={password}
              onChange={event => setPassword(event.target.value)}
            />
          </div>

          {mutation.isError && (
            <p role="alert" className="text-sm text-destructive">
              {error_message(mutation.error)}
            </p>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onCancel}>
              Cancelar
            </Button>
            <Button type="submit" disabled={!canConfirm}>
              Confirmar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
