import type { UserRole } from '../api/users'

export const EVENT_VIEWERS: readonly UserRole[] = ['Admin', 'SuperAdmin']
export const QUESTION_CREATORS: readonly UserRole[] = ['Admin', 'SuperAdmin']
export const QUESTION_VERIFIERS: readonly UserRole[] = ['SuperAdmin']
export const USER_MANAGERS: readonly UserRole[] = ['SuperAdmin']
