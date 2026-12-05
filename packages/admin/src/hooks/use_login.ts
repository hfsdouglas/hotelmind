import { useMutation } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { authService } from '@/api/auth.service'
import { useAuth } from '@/hooks/use_auth'
import type { LoginFormData } from '@/schemas/auth.schema'

export function useLogin() {
  const { setSession } = useAuth()
  const navigate = useNavigate()

  const { mutate: login, isPending } = useMutation({
    mutationFn: (data: LoginFormData) => authService.login(data),
    onSuccess: ({ admin, message }) => {
      setSession({ admin })
      toast.success(message)
      navigate('/dashboard')
    },
    onError: error => {
      const status = isAxiosError(error) ? error.response?.status : undefined
      toast.error(
        status === 401
          ? 'Credenciais inválidas.'
          : 'Não foi possível entrar. Tente novamente em instantes.'
      )
    },
  })

  return { login, isPending }
}
