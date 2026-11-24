import { zodResolver } from '@hookform/resolvers/zod'
import type { Perfil } from '@hotelmind/contracts'
import { Button, Form } from '@hotelmind/ui'
import { isAxiosError } from 'axios'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { CrudFormLayout, SaveButton } from '@/components/forms/crud_form_layout'
import { useAtualizarPerfil } from '@/hooks/use_perfil'
import {
  type PerfilFormData,
  perfilFormDefaults,
  perfilFormSchema,
  toUpdatePerfilPayload,
} from '@/schemas/perfil/perfil_schema'
import { SecaoAlterarSenha } from './secao_alterar_senha'
import { SecaoFotoPerfil } from './secao_foto_perfil'

const MENSAGEM_SENHA_INCORRETA = 'Senha atual incorreta.'
const MENSAGEM_ERRO_GENERICA = 'Não foi possível atualizar o perfil.'

interface PerfilFormProps {
  perfil: Perfil
}

export function PerfilForm({ perfil }: PerfilFormProps) {
  const navigate = useNavigate()
  const atualizar = useAtualizarPerfil()
  const form = useForm<PerfilFormData>({
    resolver: zodResolver(perfilFormSchema),
    defaultValues: perfilFormDefaults(perfil),
  })

  function handleError(error: unknown) {
    const status = isAxiosError(error) ? error.response?.status : undefined
    const message = isAxiosError(error)
      ? (error.response?.data as { message?: string } | undefined)?.message
      : undefined

    if (status === 422 && message === MENSAGEM_SENHA_INCORRETA) {
      form.setError('senha_atual', { message })
      return
    }
    toast.error(
      status !== undefined && status < 500 && message
        ? message
        : MENSAGEM_ERRO_GENERICA
    )
  }

  function onSubmit(values: PerfilFormData) {
    const payload = toUpdatePerfilPayload(
      values,
      form.formState.dirtyFields.avatar === true
    )
    atualizar.mutate(payload, {
      onSuccess: data => {
        toast.success('Perfil atualizado com sucesso.')
        form.reset(perfilFormDefaults(data))
      },
      onError: handleError,
    })
  }

  return (
    <CrudFormLayout
      title="Meu perfil"
      backTo="/"
      onSubmit={form.handleSubmit(onSubmit)}
      actions={
        <>
          <SaveButton
            isPending={atualizar.isPending}
            disabled={!form.formState.isDirty || atualizar.isPending}
          >
            Salvar
          </SaveButton>
          <Button type="button" variant="outline" onClick={() => navigate(-1)}>
            Cancelar
          </Button>
        </>
      }
    >
      <Form {...form}>
        <div className="flex flex-col gap-8">
          <dl className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <dt className="text-sm text-muted-foreground">Nome completo</dt>
              <dd className="font-medium">{perfil.nome_completo}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">E-mail</dt>
              <dd className="font-medium">{perfil.email}</dd>
            </div>
          </dl>
          <SecaoFotoPerfil nomeCompleto={perfil.nome_completo} />
          <SecaoAlterarSenha />
        </div>
      </Form>
    </CrudFormLayout>
  )
}
