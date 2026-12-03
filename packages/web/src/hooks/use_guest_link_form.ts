import type { Guest, GuestLookupParams } from '@hotelmind/contracts'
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
import { useGuestContactLookup } from '@/hooks/use_guest_contact_lookup'
import { mask_phone } from '@/hooks/use_phone_mask'

export const AMBIGUOUS_GUEST_TOAST =
  'Mais de um hóspede com este contato. Use a busca para escolher.'

const EMAIL_DEBOUNCE_MS = 500
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export interface LinkedGuest {
  id: string
  nome_completo: string
}

export interface GuestLinkFields<T extends FieldValues> {
  nome: Path<T>
  telefone: Path<T>
  email: Path<T>
  /** Optional RHF field that mirrors the linked `hospede_id`. */
  hospede_id?: Path<T>
}

export interface UseGuestLinkFormOptions<T extends FieldValues> {
  setValue: UseFormSetValue<T>
  fields: GuestLinkFields<T>
  /** Guest already linked when the form opens (edit page); never looked up. */
  initial_guest?: LinkedGuest | null
}

type InputEvent = ChangeEvent<HTMLInputElement> | FocusEvent<HTMLInputElement>

/**
 * Links the holder/lead fields of a form to a registered guest: selection from
 * the search dialog, background lookup by phone (11 digits typed or 10 on
 * blur) and e-mail (500 ms after the last keystroke), and unlink. Only user
 * events trigger lookups; values filled by code never do (RF04-RF08).
 */
export function useGuestLinkForm<T extends FieldValues>({
  setValue,
  fields,
  initial_guest = null,
}: UseGuestLinkFormOptions<T>) {
  const [linked_guest, setLinkedGuest] = useState<LinkedGuest | null>(
    initial_guest
  )
  const linked_ref = useRef<LinkedGuest | null>(initial_guest)
  const phone_lookup = useGuestContactLookup()
  const email_lookup = useGuestContactLookup()

  /** Last contact requested per field: answers for older values are stale. */
  const latest_phone = useRef<string | null>(null)
  const latest_email = useRef<string | null>(null)
  const email_timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const fields_ref = useRef(fields)
  fields_ref.current = fields

  const set_link = useCallback(
    (guest: LinkedGuest | null) => {
      linked_ref.current = guest
      setLinkedGuest(guest)
      const field = fields_ref.current.hospede_id
      if (field) {
        setValue(field, (guest?.id ?? null) as PathValue<T, Path<T>>, {
          shouldDirty: true,
        })
      }
    },
    [setValue]
  )

  // The edit page loads the quote asynchronously: follow the initial link.
  const initial_id = initial_guest?.id ?? null
  const initial_name = initial_guest?.nome_completo ?? null
  useEffect(() => {
    if (initial_id === null || initial_name === null) return
    linked_ref.current = { id: initial_id, nome_completo: initial_name }
    setLinkedGuest({ id: initial_id, nome_completo: initial_name })
  }, [initial_id, initial_name])

  const select_guest = useCallback(
    (guest: Guest) => {
      const { nome, telefone, email } = fields_ref.current
      const options = { shouldDirty: true, shouldValidate: true }
      setValue(nome, guest.nome_completo as PathValue<T, Path<T>>, options)
      setValue(
        telefone,
        mask_phone(guest.telefone ?? '') as PathValue<T, Path<T>>,
        options
      )
      setValue(email, (guest.email ?? '') as PathValue<T, Path<T>>, options)
      set_link({ id: guest.id, nome_completo: guest.nome_completo })
    },
    [setValue, set_link]
  )

  const unlink = useCallback(() => set_link(null), [set_link])

  const apply_lookup = useCallback(
    async (
      params: GuestLookupParams,
      lookup: (p: GuestLookupParams) => ReturnType<typeof phone_lookup.lookup>,
      latest: { current: string | null },
      value: string
    ) => {
      latest.current = value
      const result = await lookup(params)
      if (!result || latest.current !== value) return
      if (result.ambiguous) {
        toast.info(AMBIGUOUS_GUEST_TOAST)
        return
      }
      if (!result.guest) return
      if (result.guest.id === linked_ref.current?.id) return
      select_guest(result.guest)
    },
    [select_guest]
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
    linked_guest,
    hospede_id: linked_guest?.id ?? null,
    select_guest,
    unlink,
    phone_handlers,
    email_handlers,
    is_phone_loading: phone_lookup.isLoading,
    is_email_loading: email_lookup.isLoading,
  }
}
