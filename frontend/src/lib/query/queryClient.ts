import { QueryClient } from '@tanstack/react-query'

export const queryClient = new QueryClient()

queryClient.setQueryDefaults(['analysis-input'], { gcTime: 60 * 60 * 1000 })
