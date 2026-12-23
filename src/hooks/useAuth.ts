import { useSyncExternalStore } from 'react'
import { getSessionUser, subscribeAuth } from '../services/auth'
import { subscribe } from '../services/storage'

function subscribeAll(fn: () => void) {
  const a = subscribeAuth(fn)
  const b = subscribe(fn)
  return () => { a(); b() }
}
export function useAuth() {
  return useSyncExternalStore(subscribeAll, getSessionUser, getSessionUser)
}
