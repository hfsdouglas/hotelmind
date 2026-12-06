import { createBrowserRouter } from 'react-router-dom'
import { AppLayout } from '@/pages/_layouts/app'
import { LoginLayout } from '@/pages/_layouts/login'
import { DashboardPage } from '@/pages/app/dashboard'
import { HotelEditarPage } from '@/pages/app/hoteis/[id]/editar'
import { HoteisPage } from '@/pages/app/hoteis/index'
import { HotelNovoPage } from '@/pages/app/hoteis/novo'
import { HotelRotasPage } from '@/pages/app/hoteis/rotas'
import { RotaEditarPage } from '@/pages/app/rotas/[id]/editar'
import { RotasPage } from '@/pages/app/rotas/index'
import { RotaNovaPage } from '@/pages/app/rotas/nova'
import { SuportePage } from '@/pages/app/suporte/index'
import { UserEditPage } from '@/pages/app/users/[id]/editar'
import { UsersPage } from '@/pages/app/users/index'
import { UserNewPage } from '@/pages/app/users/novo'
import { LoginPage } from '@/pages/auth/login'

export const router = createBrowserRouter([
  {
    element: <LoginLayout />,
    children: [{ path: '/login', element: <LoginPage /> }],
  },
  {
    element: <AppLayout />,
    children: [
      { path: '/dashboard', element: <DashboardPage /> },
      { path: '/hoteis', element: <HoteisPage /> },
      { path: '/hoteis/novo', element: <HotelNovoPage /> },
      { path: '/hoteis/:id/editar', element: <HotelEditarPage /> },
      { path: '/hoteis/:id/rotas', element: <HotelRotasPage /> },
      { path: '/rotas', element: <RotasPage /> },
      { path: '/rotas/nova', element: <RotaNovaPage /> },
      { path: '/rotas/:id/editar', element: <RotaEditarPage /> },
      { path: '/usuarios', element: <UsersPage /> },
      { path: '/usuarios/novo', element: <UserNewPage /> },
      { path: '/usuarios/:id/editar', element: <UserEditPage /> },
      { path: '/suporte', element: <SuportePage /> },
      { path: '/', element: <DashboardPage /> },
    ],
  },
])
