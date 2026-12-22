import { useQuery } from '@tanstack/react-query'
import { authService } from '@/api/auth.service'

/**
 * Consulta a sessão periodicamente. Quando o cookie expira, a API responde 401
 * e o interceptor do axios encerra a sessão local.
 */
export function useSessionCheck(isAuthenticated: boolean) {
  useQuery({
    queryKey: ['auth:session'],
    queryFn: authService.me,
    enabled: isAuthenticated,
    refetchInterval: 60 * 1000,
    refetchOnWindowFocus: 'always',
    retry: false,
  })
}
