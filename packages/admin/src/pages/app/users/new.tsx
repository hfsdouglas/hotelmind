import { zodResolver } from '@hookform/resolvers/zod'
import { Button, Form } from '@hotelmind/ui'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { usersService } from '@/api/users.service'
import { CrudFormLayout, SaveButton } from '@/components/forms/crud_form_layout'
import { UserFields } from '@/components/forms/user_fields'
import { usePageTitle } from '@/hooks/use_document_title'
import {
  type UserCreateFormData,
  type UserUpdateFormData,
  userCreateSchema,
} from '@/schemas/users/user_schema'

export function UserNewPage() {
  usePageTitle('Novo Usuário')
  const navigate = useNavigate()
  const qc = useQueryClient()

  const form = useForm<UserUpdateFormData>({
    resolver: zodResolver(userCreateSchema),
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

  const { mutate, isPending } = useMutation({
    mutationFn: (data: UserCreateFormData) => usersService.create(data),
    onSuccess: () => {
      toast.success('Usuário criado.')
      qc.invalidateQueries({ queryKey: ['admin:users'] })
      navigate('/usuarios')
    },
    onError: () =>
      toast.error(
        'Erro ao criar usuário. E-mail, CPF ou celular podem existir.'
      ),
  })

  return (
    <CrudFormLayout
      title="Novo Usuário"
      backTo="/usuarios"
      onSubmit={form.handleSubmit(d => mutate(userCreateSchema.parse(d)))}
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
        <UserFields control={form.control} />
      </Form>
    </CrudFormLayout>
  )
}
