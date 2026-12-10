import type { Hospede, HospedeLookupParams } from '@hotelmind/contracts'
import {
  type ChangeEvent,
  type FocusEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react'
import type {
  FieldValues,
  Path,
  PathValue,
  UseFormSetValue,
} from 'react-hook-form'
import { toast } from 'sonner'
import { useContatoHospedeLookup } from '@/hooks/use_contato_hospede_lookup'
import { mask_phone } from '@/hooks/use_phone_mask'

export const HOSPEDE_AMBIGUO_TOAST =
  'Mais de um hóspede com este contato. Use a busca para escolher.'

const EMAIL_DEBOUNCE_MS = 500
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export interface HospedeVinculado {
  id: string
  nome_completo: string
}

export interface VinculoHospedeFields<T extends FieldValues> {
  nome: Path<T>
  telefone: Path<T>
  email: Path<T>
  /** Optional RHF field that mirrors the linked `hospede_id`. */
  hospede_id?: Path<T>
}

export interface UseVinculoHospedeFormOptions<T extends FieldValues> {
  setValue: UseFormSetValue<T>
  fields: VinculoHospedeFields<T>
  /** Guest already linked when the form opens (edit page); never looked up. */
  initial_hospede?: HospedeVinculado | null
}

type InputEvent = ChangeEvent<HTMLInputElement> | FocusEvent<HTMLInputElement>

/**
 * Links the holder/lead fields of a form to a registered guest: selection from
 * the search dialog, background lookup by phone (11 digits typed or 10 on
 * blur) and e-mail (500 ms after the last keystroke), and unlink. Only user
 * events trigger lookups; values filled by code never do (RF04-RF08).
 */
export function useVinculoHospedeForm<T extends FieldValues>({
  setValue,
  fields,
  initial_hospede = null,
}: UseVinculoHospedeFormOptions<T>) {
  const [hospede_vinculado, setHospedeVinculado] =
    useState<HospedeVinculado | null>(initial_hospede)
  const linked_ref = useRef<HospedeVinculado | null>(initial_hospede)
  const phone_lookup = useContatoHospedeLookup()
  const email_lookup = useContatoHospedeLookup()

  /** Last contact requested per field: answers for older values are stale. */
  const latest_phone = useRef<string | null>(null)
  const latest_email = useRef<string | null>(null)
  const email_timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const fields_ref = useRef(fields)
  fields_ref.current = fields

  const set_link = useCallback(
    (hospede: HospedeVinculado | null) => {
      linked_ref.current = hospede
      setHospedeVinculado(hospede)
      const field = fields_ref.current.hospede_id
      if (field) {
        setValue(field, (hospede?.id ?? null) as PathValue<T, Path<T>>, {
          shouldDirty: true,
        })
      }
    },
    [setValue]
  )

  // The edit page loads the quote asynchronously: follow the initial link.
  const initial_id = initial_hospede?.id ?? null
  const initial_name = initial_hospede?.nome_completo ?? null
  useEffect(() => {
    if (initial_id === null || initial_name === null) return
    linked_ref.current = { id: initial_id, nome_completo: initial_name }
    setHospedeVinculado({ id: initial_id, nome_completo: initial_name })
  }, [initial_id, initial_name])

  const select_hospede = useCallback(
    (hospede: Hospede) => {
      const { nome, telefone, email } = fields_ref.current
      const options = { shouldDirty: true, shouldValidate: true }
      setValue(nome, hospede.nome_completo as PathValue<T, Path<T>>, options)
      setValue(
        telefone,
        mask_phone(hospede.telefone ?? '') as PathValue<T, Path<T>>,
        options
      )
      setValue(email, (hospede.email ?? '') as PathValue<T, Path<T>>, options)
      set_link({ id: hospede.id, nome_completo: hospede.nome_completo })
    },
    [setValue, set_link]
  )

  const unlink = useCallback(() => set_link(null), [set_link])

  const apply_lookup = useCallback(
    async (
      params: HospedeLookupParams,
      lookup: (
        p: HospedeLookupParams
      ) => ReturnType<typeof phone_lookup.lookup>,
      latest: { current: string | null },
      value: string
    ) => {
      latest.current = value
      const result = await lookup(params)
      if (!result || latest.current !== value) return
      if (result.ambiguo) {
        toast.info(HOSPEDE_AMBIGUO_TOAST)
        return
      }
      if (!result.hospede) return
      if (result.hospede.id === linked_ref.current?.id) return
      select_hospede(result.hospede)
    },
    [select_hospede]
  )

  const phone_lookup_fn = phone_lookup.lookup
  const email_lookup_fn = email_lookup.lookup

  const lookup_phone = useCallback(
    (digits: string) => {
      if (latest_phone.current === digits) return
      void apply_lookup(
        { telefone: digits },
        phone_lookup_fn,
        latest_phone,
        digits
      )
    },
    [apply_lookup, phone_lookup_fn]
  )

  const phone_handlers = {
    onChange: (event: InputEvent) => {
      const digits = event.target.value.replace(/\D/g, '')
      if (digits.length === 11) {
        lookup_phone(digits)
      } else if (digits.length < 10) {
        latest_phone.current = null
      }
    },
    onBlur: (event: InputEvent) => {
      const digits = event.target.value.replace(/\D/g, '')
      if (digits.length === 10) lookup_phone(digits)
    },
  }

  useEffect(
    () => () => {
      if (email_timer.current) clearTimeout(email_timer.current)
    },
    []
  )

  const email_handlers = {
    onChange: (event: InputEvent) => {
      const value = event.target.value.trim()
      if (email_timer.current) clearTimeout(email_timer.current)
      email_timer.current = null
      if (!EMAIL_PATTERN.test(value)) {
        latest_email.current = null
        return
      }
      email_timer.current = setTimeout(() => {
        email_timer.current = null
        const normalized = value.toLowerCase()
        if (latest_email.current === normalized) return
        void apply_lookup(
          { email: value },
          email_lookup_fn,
          latest_email,
          normalized
        )
      }, EMAIL_DEBOUNCE_MS)
    },
    onBlur: (_event: InputEvent) => {},
  }

  return {
    hospede_vinculado,
    hospede_id: hospede_vinculado?.id ?? null,
    select_hospede,
    unlink,
    phone_handlers,
    email_handlers,
    is_phone_loading: phone_lookup.isLoading,
    is_email_loading: email_lookup.isLoading,
  }
}
