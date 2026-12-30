// Unit test validasi form gabung di landing dan format email.
import { describe, expect, it } from 'vitest'
import {
  emptyJoinForm,
  hasErrors,
  isValidEmail,
  validateJoinForm,
  type JoinFormInput,
} from './validateForm'

// Baseline input valid, tiap test tinggal override field yang mau dirusak.
const validInput: JoinFormInput = {
  name: 'Sari',
  organisation: 'Koperasi Tani Makmur',
  email: 'sari@koperasi.example',
  role: 'buyer',
  work: 'Cabai merah',
  message: '',
}

describe('validateJoinForm', () => {
  it('requires every mandatory field on an empty form', () => {
    const errors = validateJoinForm(emptyJoinForm())

    expect(errors.name).toBe('required')
    expect(errors.organisation).toBe('required')
    expect(errors.email).toBe('required')
    expect(errors.role).toBe('required')
    expect(errors.work).toBe('required')
    expect(Object.keys(errors)).toHaveLength(5)
  })

  it('flags a malformed email', () => {
    const errors = validateJoinForm({ ...validInput, email: 'bukan-email' })
    expect(errors.email).toBe('format')
  })

  it('accepts a complete form without errors', () => {
    expect(hasErrors(validateJoinForm(validInput))).toBe(false)
  })

  it('treats whitespace-only values as missing', () => {
    const errors = validateJoinForm({ ...validInput, name: '   ', work: ' ' })
    expect(errors.name).toBe('required')
    expect(errors.work).toBe('required')
  })
})

describe('isValidEmail', () => {
  it('accepts common addresses', () => {
    expect(isValidEmail('nama@perusahaan.com')).toBe(true)
    expect(isValidEmail('nama.sisi+tag@sub.domain.id')).toBe(true)
  })

  it('rejects incomplete addresses', () => {
    expect(isValidEmail('nama@')).toBe(false)
    expect(isValidEmail('nama@domain')).toBe(false)
    expect(isValidEmail('nama domain@x.com')).toBe(false)
  })
})
