import { useState } from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import { Sidebar } from '@/components/layout/sidebar'
import { TopNavbar } from '@/components/layout/top_navbar'
import { useAuth } from '@/hooks/use_auth'
import { useSessionCheck } from '@/hooks/use_session_check'

export function AppLayout() {
  const { isAuthenticated } = useAuth()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  useSessionCheck(isAuthenticated)

  if (!isAuthenticated) return <Navigate to="/login" replace />

  return (
    <div className="relative flex h-screen flex-col overflow-hidden">
      <TopNavbar onMenuToggle={() => setSidebarOpen(p => !p)} />
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        <div
          aria-hidden="true"
          data-state={sidebarOpen ? 'open' : 'closed'}
          className="absolute inset-0 z-40 bg-black/20 transition-opacity duration-500 ease-in-out data-[state=closed]:pointer-events-none data-[state=closed]:opacity-0 data-[state=open]:opacity-100 motion-reduce:transition-none"
          onClick={() => setSidebarOpen(false)}
        />
        <main className="relative flex min-h-0 flex-1 flex-col overflow-y-auto p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
