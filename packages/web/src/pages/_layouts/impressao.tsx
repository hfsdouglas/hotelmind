import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '@/hooks/use_auth'

export function ImpressaoLayout() {
  const { isAuthenticated } = useAuth()

  if (!isAuthenticated) return <Navigate to="/login" replace />

  return (
    <main className="min-h-screen bg-muted print:min-h-0 print:bg-white">
      <Outlet />
    </main>
  )
}
