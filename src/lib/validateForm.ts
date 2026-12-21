import type { AudienceRole } from '../content/landing'

export interface JoinFormInput {
  name: string
  organisation: string
  email: string
  role: AudienceRole | ''
  work: string
  message: string
}

export type JoinField = 'name' | 'organisation' | 'email' | 'role' | 'work'
export type JoinFieldError = 'required' | 'format'
export type JoinFormErrors = Partial<Record<JoinField, JoinFieldError>>

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export function isValidEmail(value: string): boolean {
  return EMAIL_PATTERN.test(value.trim())
}

export function validateJoinForm(input: JoinFormInput): JoinFormErrors {
  const errors: JoinFormErrors = {}

  if (!input.name.trim()) errors.name = 'required'
  if (!input.organisation.trim()) errors.organisation = 'required'
  if (!input.email.trim()) errors.email = 'required'
  else if (!isValidEmail(input.email)) errors.email = 'format'
  if (!input.role) errors.role = 'required'
  if (!input.work.trim()) errors.work = 'required'

  return errors
}

export function hasErrors(errors: JoinFormErrors): boolean {
  return Object.keys(errors).length > 0
}

export function emptyJoinForm(): JoinFormInput {
  return {
    name: '',
    organisation: '',
    email: '',
    role: '',
    work: '',
    message: '',
  }
}
