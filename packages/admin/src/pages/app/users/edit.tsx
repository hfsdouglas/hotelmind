import { zodResolver } from '@hookform/resolvers/zod'
import { Button, Form } from '@hotelmind/ui'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { usersService } from '@/api/users.service'
import { CrudFormLayout, SaveButton } from '@/components/forms/crud_form_layout'
import { UserFields } from '@/components/forms/user_fields'
import { usePageTitle } from '@/hooks/use_document_title'
import {
  type UserUpdateFormData,
  userUpdateSchema,
} from '@/schemas/users/user_schema'

export function UserEditPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const qc = useQueryClient()

  const { data: user } = useQuery({
    queryKey: ['admin:user', id],
    queryFn: () => usersService.findById(id!),
    enabled: !!id,
  })

  usePageTitle(
    user?.nome_completo
      ? `Editar Usuário - ${user.nome_completo}`
      : 'Editar Usuário'
  )

  const form = useForm<UserUpdateFormData>({
    resolver: zodResolver(userUpdateSchema),
    defaultValues: {
      nome_completo: '',
      email: '',
      senha: '',
      nascimento: '',
      genero: '',
      celular: '',
      cpf: '',
    },
  })

  useEffect(() => {
    if (user) form.reset({ ...user, senha: '' })
  }, [user, form])

  const { mutate, isPending } = useMutation({
    mutationFn: ({ senha, ...rest }: UserUpdateFormData) =>
      usersService.update(id!, { ...rest, ...(senha ? { senha } : {}) }),
    onSuccess: () => {
      toast.success('Usuário atualizado.')
      qc.invalidateQueries({ queryKey: ['admin:users'] })
      qc.invalidateQueries({ queryKey: ['admin:user', id] })
      navigate('/usuarios')
    },
    onError: () => toast.error('Erro ao atualizar usuário.'),
  })

  return (
    <CrudFormLayout
      title="Editar Usuário"
      backTo="/usuarios"
      onSubmit={form.handleSubmit(d => mutate(d))}
      actions={
        <>
          <SaveButton isPending={isPending} />
          <Button
            type="button"
            variant="outline"
            onClick={() => navigate('/usuarios')}
          >
            Cancelar
          </Button>
        </>
      }
    >
      <Form {...form}>
        <UserFields
          control={form.control}
          passwordLabel="Nova senha (deixe em branco para manter)"
        />
      </Form>
    </CrudFormLayout>
  )
}
