import { zodResolver } from '@hookform/resolvers/zod'
import { Button, Form } from '@hotelmind/ui'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { usersService } from '@/api/users.service'
import { CrudFormLayout, SaveButton } from '@/components/forms/crud_form_layout'
import { UserAddressFields } from '@/components/users/user_address_fields'
import { UserPersonalFields } from '@/components/users/user_personal_fields'
import { usePageTitle } from '@/hooks/use_document_title'
import {
  EMPTY_USER,
  toUserPayload,
  type UserFormValues,
  userSchema,
} from '@/schemas/users/user_schema'

export function UserNewPage() {
  usePageTitle('Novo Usuário')
  const navigate = useNavigate()
  const qc = useQueryClient()

  const form = useForm<UserFormValues>({
    resolver: zodResolver(userSchema),
    defaultValues: EMPTY_USER,
  })

  const { mutate, isPending } = useMutation({
    mutationFn: (data: UserFormValues) =>
      usersService.create(toUserPayload(data)),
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
        <UserPersonalFields control={form.control} />
        <UserAddressFields control={form.control} />
      </Form>
    </CrudFormLayout>
  )
}
