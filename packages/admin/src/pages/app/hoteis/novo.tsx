import { zodResolver } from '@hookform/resolvers/zod'
import { Button, Form } from '@hotelmind/ui'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { hoteisService } from '@/api/hoteis.service'
import { AddressFields } from '@/components/address/address_fields'
import { CrudFormLayout, SaveButton } from '@/components/forms/crud_form_layout'
import { HotelDataFields } from '@/components/hoteis/hotel_data_fields'
import { usePageTitle } from '@/hooks/use_document_title'
import {
  EMPTY_HOTEL,
  type HotelCreateFormData,
  hotelCreateSchema,
  toHotelPayload,
} from '@/schemas/hoteis/hotel_schema'

type FormData = HotelCreateFormData

export function HotelNovoPage() {
  usePageTitle('Novo Hotel')
  const navigate = useNavigate()
  const qc = useQueryClient()

  const form = useForm<FormData>({
    resolver: zodResolver(hotelCreateSchema),
    defaultValues: EMPTY_HOTEL,
  })

  const { mutate, isPending } = useMutation({
    mutationFn: (data: FormData) => hoteisService.create(toHotelPayload(data)),
    onSuccess: () => {
      toast.success('Hotel criado com sucesso.')
      qc.invalidateQueries({ queryKey: ['admin:hoteis'] })
      navigate('/hoteis')
    },
    onError: () => toast.error('Erro ao criar hotel. Verifique CNPJ e e-mail.'),
  })

  return (
    <CrudFormLayout
      title="Novo Hotel"
      backTo="/hoteis"
      onSubmit={form.handleSubmit(d => mutate(d))}
      actions={
        <>
          <SaveButton isPending={isPending} />
          <Button
            type="button"
            variant="outline"
            onClick={() => navigate('/hoteis')}
          >
            Cancelar
          </Button>
        </>
      }
    >
      <Form {...form}>
        <HotelDataFields />
        <AddressFields />
      </Form>
    </CrudFormLayout>
  )
}
