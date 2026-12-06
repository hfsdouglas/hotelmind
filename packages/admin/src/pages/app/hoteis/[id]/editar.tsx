import { zodResolver } from '@hookform/resolvers/zod'
import { Button, Form } from '@hotelmind/ui'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { hoteisService } from '@/api/hoteis.service'
import { AddressFields } from '@/components/address/address_fields'
import { CrudFormLayout, SaveButton } from '@/components/forms/crud_form_layout'
import { HotelDataFields } from '@/components/hoteis/hotel_data_fields'
import { usePageTitle } from '@/hooks/use_document_title'
import { toAddressForm } from '@/schemas/address/address_schema'
import {
  EMPTY_HOTEL,
  type HotelUpdateFormData,
  hotelUpdateSchema,
  toHotelPayload,
} from '@/schemas/hoteis/hotel_schema'

type FormData = HotelUpdateFormData

export function HotelEditarPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const qc = useQueryClient()

  const { data: hotel } = useQuery({
    queryKey: ['admin:hotel', id],
    queryFn: () => hoteisService.findById(id!),
    enabled: !!id,
  })

  usePageTitle(
    hotel?.nome_fantasia || hotel?.nome_hotel
      ? `Editar Hotel - ${hotel.nome_fantasia || hotel.nome_hotel}`
      : 'Editar Hotel'
  )

  const form = useForm<FormData>({
    resolver: zodResolver(hotelUpdateSchema),
    defaultValues: EMPTY_HOTEL,
  })

  useEffect(() => {
    if (hotel)
      form.reset({
        ...hotel,
        website: hotel.website ?? '',
        endereco: toAddressForm(hotel.endereco),
      })
  }, [hotel, form])

  const { mutate, isPending } = useMutation({
    mutationFn: (data: FormData) =>
      hoteisService.update(id!, toHotelPayload(data)),
    onSuccess: () => {
      toast.success('Hotel atualizado.')
      qc.invalidateQueries({ queryKey: ['admin:hoteis'] })
      qc.invalidateQueries({ queryKey: ['admin:hotel', id] })
      navigate('/hoteis')
    },
    onError: () => toast.error('Erro ao atualizar hotel.'),
  })

  return (
    <CrudFormLayout
      title="Editar Hotel"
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
        <HotelDataFields showStatus />
        <AddressFields />
      </Form>
    </CrudFormLayout>
  )
}
