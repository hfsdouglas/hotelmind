import { describe, expect, it } from 'vitest'
import * as guest_contact_format from './guest_contact_format'
import {
  format_guest_phone,
  is_brazil,
  normalize_guest_phone,
} from './guest_contact_format'

describe('is_brazil', () => {
  it.each([
    [null],
    [undefined],
    [''],
    ['   '],
    ['Brasil'],
    ['BRASIL'],
    ['brazil'],
    ['br'],
    [' Brasil '],
    ['Brasíl'],
  ])('treats %j as Brazil', pais => {
    expect(is_brazil(pais)).toBe(true)
  })

  it.each([
    ['Portugal'],
    ['Argentina'],
    ['Brasilia'],
    ['bra'],
  ])('treats %j as another country', pais => {
    expect(is_brazil(pais)).toBe(false)
  })
})

describe('format_guest_phone', () => {
  it('masks a Brazilian mobile phone (11 digits)', () => {
    expect(format_guest_phone('37999990000')).toBe('(37) 99999-0000')
  })

  it('masks a Brazilian landline (10 digits)', () => {
    expect(format_guest_phone('3732221111')).toBe('(37) 3222-1111')
  })

  it('ignores digits after the 11th and discards letters', () => {
    expect(format_guest_phone('37999990000123')).toBe('(37) 99999-0000')
    expect(format_guest_phone('37a9999b90000')).toBe('(37) 99999-0000')
  })

  it('re-formats a legacy value saved with formatting', () => {
    expect(format_guest_phone('(37) 99999-0000')).toBe('(37) 99999-0000')
    expect(format_guest_phone('37 3222-1111')).toBe('(37) 3222-1111')
  })

  it('keeps an international phone as typed (+, digits and spaces)', () => {
    expect(format_guest_phone('+1 415 555 0100')).toBe('+1 415 555 0100')
    expect(format_guest_phone('+14155550100')).toBe('+14155550100')
  })

  it('drops characters other than digits and spaces after the +', () => {
    expect(format_guest_phone('+44a 20')).toBe('+44 20')
  })

  it('returns an empty string for an empty value', () => {
    expect(format_guest_phone(null)).toBe('')
    expect(format_guest_phone(undefined)).toBe('')
    expect(format_guest_phone('')).toBe('')
  })
})

describe('normalize_guest_phone', () => {
  it('sends a Brazilian phone with digits only', () => {
    expect(normalize_guest_phone('(37) 99999-0000')).toBe('37999990000')
    expect(normalize_guest_phone('(37) 3222-1111')).toBe('3732221111')
  })

  it('sends an international phone as + and digits', () => {
    expect(normalize_guest_phone('+1 415 555 0100')).toBe('+14155550100')
  })

  it('sends null for an empty value', () => {
    expect(normalize_guest_phone('')).toBeNull()
    expect(normalize_guest_phone('   ')).toBeNull()
    expect(normalize_guest_phone(null)).toBeNull()
  })
})

describe('CEP helpers moved to lib/address_cep', () => {
  it('no longer exports the country-based guest CEP helpers', () => {
    expect(guest_contact_format).not.toHaveProperty('format_guest_cep')
    expect(guest_contact_format).not.toHaveProperty('normalize_guest_cep')
  })
})
