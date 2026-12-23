import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '@/hooks/use_auth'

export function LoginLayout() {
  const { isAuthenticated } = useAuth()

  if (isAuthenticated) return <Navigate to="/dashboard" replace />

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <Outlet />
    </div>
  )
}
