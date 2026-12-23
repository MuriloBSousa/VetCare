import { useSyncExternalStore } from 'react'
import { snapshot, subscribe } from '../services/storage'
export const useDatabase = () => useSyncExternalStore(subscribe, snapshot, snapshot)

