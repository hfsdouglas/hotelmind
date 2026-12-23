import { createBrowserRouter } from 'react-router-dom'
import { AppLayout } from '@/pages/_layouts/app'
import { ImpressaoLayout } from '@/pages/_layouts/impressao'
import { LoginLayout } from '@/pages/_layouts/login'
import { CategoriasProdutosPage } from '@/pages/app/aeb/categorias'
import { EditarCategoriaProdutoPage } from '@/pages/app/aeb/categorias/[id]/editar'
import { NovaCategoriaProdutoPage } from '@/pages/app/aeb/categorias/novo'
import { FornecedoresPage } from '@/pages/app/aeb/fornecedores'
import { EditarFornecedorPage } from '@/pages/app/aeb/fornecedores/[id]/editar'
import { NovoFornecedorPage } from '@/pages/app/aeb/fornecedores/novo'
import { ProdutosPage } from '@/pages/app/aeb/produtos'
import { EditarProdutoPage } from '@/pages/app/aeb/produtos/[id]/editar'
import { NovoProdutoPage } from '@/pages/app/aeb/produtos/novo'
import { UnidadesPage } from '@/pages/app/aeb/unidades'
import { EditarUnidadePage } from '@/pages/app/aeb/unidades/[id]/editar'
import { NovaUnidadePage } from '@/pages/app/aeb/unidades/novo'
import { CategoriasQuartosPage } from '@/pages/app/categorias_quartos'
import { EditarCategoriaQuartoPage } from '@/pages/app/categorias_quartos/[id]/editar'
import { NovaCategoriaQuartoPage } from '@/pages/app/categorias_quartos/novo'
import { ParceirosComerciaisPage } from '@/pages/app/comercial/parceiros'
import { EditarParceiroPage } from '@/pages/app/comercial/parceiros/[id]/editar'
import { NovoParceiroPage } from '@/pages/app/comercial/parceiros/novo'
import { EditStationPage } from '@/pages/app/configuracoes/estacoes/[id]/editar'
import { StationsPage } from '@/pages/app/configuracoes/estacoes/index'
import { NewStationPage } from '@/pages/app/configuracoes/estacoes/novo'
import { HotelConfiguracoesPage } from '@/pages/app/configuracoes/hotel'
import { DashboardPage } from '@/pages/app/dashboard'
import { EditarGrupoPage } from '@/pages/app/grupos/[id]/editar'
import { GruposPage } from '@/pages/app/grupos/index'
import { NovoGrupoPage } from '@/pages/app/grupos/novo'
import { PdvSelecaoPage } from '@/pages/app/pdv'
import { PdvComandasPage } from '@/pages/app/pdv/comandas'
import { PdvComandaPage } from '@/pages/app/pdv/comandas/[id]'
import { PerfilPage } from '@/pages/app/perfil'
import { QuartosPage } from '@/pages/app/quartos'
import { EditarQuartoPage } from '@/pages/app/quartos/[id]/editar'
import { NovoQuartoPage } from '@/pages/app/quartos/novo'
import { CheckInPage } from '@/pages/app/recepcao/check_in'
import { EditHospedePage } from '@/pages/app/recepcao/hospedes/[id]/editar'
import { HospedesPage } from '@/pages/app/recepcao/hospedes/index'
import { NewHospedePage } from '@/pages/app/recepcao/hospedes/novo'
import { RegimesAlimentacaoPage } from '@/pages/app/regimes_alimentacao'
import { EditarRegimeAlimentacaoPage } from '@/pages/app/regimes_alimentacao/[id]/editar'
import { NovoRegimeAlimentacaoPage } from '@/pages/app/regimes_alimentacao/novo'
import { ReservasPage } from '@/pages/app/reservas'
import { DetalheReservaPage } from '@/pages/app/reservas/[id]'
import { EditarReservaPage } from '@/pages/app/reservas/[id]/editar'
import { FichasFnrhImpressaoPage } from '@/pages/app/reservas/[id]/fnrh/impressao'
import { Calendario } from '@/pages/app/reservas/calendario'
import { NovaReservaPage } from '@/pages/app/reservas/nova'
import { EditarOrcamentoPage } from '@/pages/app/reservas/orcamentos/[id]/editar'
import { OrcamentosPage } from '@/pages/app/reservas/orcamentos/index'
import { NovoOrcamentoPage } from '@/pages/app/reservas/orcamentos/novo'
import { TarifariosPage } from '@/pages/app/tarifarios'
import { EditarTarifarioPage } from '@/pages/app/tarifarios/[id]/editar'
import { NovoTarifarioPage } from '@/pages/app/tarifarios/novo'
import { EditarUsuarioPage } from '@/pages/app/usuarios/[id]/editar'
import { UsuariosPage } from '@/pages/app/usuarios/index'
import { NovoUsuarioPage } from '@/pages/app/usuarios/novo'
import { LoginPage } from '@/pages/auth/login'
import { Error404Page } from '@/pages/error_404'
import { FnrhPublicaPage } from '@/pages/public/fnrh'
import { VisualizarOrcamentoPublicoPage } from '@/pages/public/orcamento'

export const router = createBrowserRouter([
  {
    element: <LoginLayout />,
    children: [{ path: '/login', element: <LoginPage /> }],
  },
  {
    path: '/orcamento/:token',
    element: <VisualizarOrcamentoPublicoPage />,
  },
  {
    path: '/fnrh/:token',
    element: <FnrhPublicaPage />,
  },
  {
    element: <ImpressaoLayout />,
    children: [
      {
        path: '/reservas/:id/fnrh/impressao',
        element: <FichasFnrhImpressaoPage />,
      },
    ],
  },
  {
    element: <AppLayout />,
    children: [
      { path: '/', element: <DashboardPage /> },
      { path: '/perfil', element: <PerfilPage /> },
      { path: '/pdv', element: <PdvSelecaoPage /> },
      { path: '/pdv/comandas', element: <PdvComandasPage /> },
      { path: '/pdv/comandas/:id', element: <PdvComandaPage /> },
      { path: '/aeb/produtos', element: <ProdutosPage /> },
      { path: '/aeb/produtos/novo', element: <NovoProdutoPage /> },
      { path: '/aeb/produtos/:id/editar', element: <EditarProdutoPage /> },
      { path: '/aeb/fornecedores', element: <FornecedoresPage /> },
      { path: '/aeb/fornecedores/novo', element: <NovoFornecedorPage /> },
      {
        path: '/aeb/fornecedores/:id/editar',
        element: <EditarFornecedorPage />,
      },
      { path: '/aeb/unidades', element: <UnidadesPage /> },
      { path: '/aeb/unidades/novo', element: <NovaUnidadePage /> },
      { path: '/aeb/unidades/:id/editar', element: <EditarUnidadePage /> },
      { path: '/aeb/categorias', element: <CategoriasProdutosPage /> },
      { path: '/aeb/categorias/novo', element: <NovaCategoriaProdutoPage /> },
      {
        path: '/aeb/categorias/:id/editar',
        element: <EditarCategoriaProdutoPage />,
      },
      { path: '/grupos', element: <GruposPage /> },
      { path: '/grupos/novo', element: <NovoGrupoPage /> },
      { path: '/grupos/:id/editar', element: <EditarGrupoPage /> },
      { path: '/recepcao/hospedes', element: <HospedesPage /> },
      { path: '/recepcao/hospedes/novo', element: <NewHospedePage /> },
      {
        path: '/recepcao/hospedes/:id/editar',
        element: <EditHospedePage />,
      },
      { path: '/usuarios', element: <UsuariosPage /> },
      { path: '/usuarios/novo', element: <NovoUsuarioPage /> },
      { path: '/usuarios/:id/editar', element: <EditarUsuarioPage /> },
      { path: '/categorias_quartos', element: <CategoriasQuartosPage /> },
      {
        path: '/categorias_quartos/novo',
        element: <NovaCategoriaQuartoPage />,
      },
      {
        path: '/categorias_quartos/:id/editar',
        element: <EditarCategoriaQuartoPage />,
      },
      { path: '/quartos', element: <QuartosPage /> },
      { path: '/quartos/novo', element: <NovoQuartoPage /> },
      { path: '/quartos/:id/editar', element: <EditarQuartoPage /> },
      { path: '/tarifarios', element: <TarifariosPage /> },
      { path: '/tarifarios/novo', element: <NovoTarifarioPage /> },
      { path: '/tarifarios/:id/editar', element: <EditarTarifarioPage /> },
      { path: '/regimes_alimentacao', element: <RegimesAlimentacaoPage /> },
      {
        path: '/regimes_alimentacao/novo',
        element: <NovoRegimeAlimentacaoPage />,
      },
      {
        path: '/regimes_alimentacao/:id/editar',
        element: <EditarRegimeAlimentacaoPage />,
      },
      {
        path: '/tarifarios/regimes_alimentacao',
        element: <RegimesAlimentacaoPage />,
      },
      {
        path: '/tarifarios/regimes_alimentacao/novo',
        element: <NovoRegimeAlimentacaoPage />,
      },
      {
        path: '/tarifarios/regimes_alimentacao/:id/editar',
        element: <EditarRegimeAlimentacaoPage />,
      },
      { path: '/recepcao/check_in', element: <CheckInPage /> },
      { path: '/reservas', element: <ReservasPage /> },
      { path: '/reservas/nova', element: <NovaReservaPage /> },
      { path: '/reservas/novo', element: <NovaReservaPage /> },
      { path: '/reservas/calendario', element: <Calendario /> },
      { path: '/reservas/:id', element: <DetalheReservaPage /> },
      { path: '/reservas/:id/editar', element: <EditarReservaPage /> },
      { path: '/reservas/orcamentos', element: <OrcamentosPage /> },
      { path: '/reservas/orcamentos/novo', element: <NovoOrcamentoPage /> },
      {
        path: '/reservas/orcamentos/:id/editar',
        element: <EditarOrcamentoPage />,
      },
      { path: '/orcamentos', element: <OrcamentosPage /> },
      { path: '/orcamentos/novo', element: <NovoOrcamentoPage /> },
      {
        path: '/orcamentos/:id/editar',
        element: <EditarOrcamentoPage />,
      },
      { path: '/comercial/parceiros', element: <ParceirosComerciaisPage /> },
      { path: '/comercial/parceiros/novo', element: <NovoParceiroPage /> },
      {
        path: '/comercial/parceiros/:id/editar',
        element: <EditarParceiroPage />,
      },
      {
        path: '/configuracoes/hotel',
        element: <HotelConfiguracoesPage />,
      },
      { path: '/configuracoes/estacoes', element: <StationsPage /> },
      { path: '/configuracoes/estacoes/novo', element: <NewStationPage /> },
      {
        path: '/configuracoes/estacoes/:id/editar',
        element: <EditStationPage />,
      },
    ],
  },
  { path: '*', element: <Error404Page /> },
])
