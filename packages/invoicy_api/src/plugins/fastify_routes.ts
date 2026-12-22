import { setInvoicyAuth } from '@/plugins/invoicy_auth_plugin'
import { create_emitente_route } from '@/routes/emitente/create_emitente_route'
import { get_emitente_keys_route } from '@/routes/emitente/get_emitente_keys_route'
import { update_emitente_cert_route } from '@/routes/emitente/update_emitente_cert_route'
// Routes Imports
import { health_routes } from '@/routes/health/health_routes'
import { create_nfce_route } from '@/routes/nfce/create_nfce_route'
import { download_nfce_pdf_preview_route } from '@/routes/nfce/download_nfce_pdf_preview_route'
import { download_nfce_pdf_route } from '@/routes/nfce/download_nfce_pdf_route'
import { download_nfce_xml_preview_route } from '@/routes/nfce/download_nfce_xml_preview_route'
import { download_nfce_xml_route } from '@/routes/nfce/download_nfce_xml_route'
import { get_nfce_message_route } from '@/routes/nfce/get_nfce_message_route'
import { update_nfce_route } from '@/routes/nfce/update_nfce_route'
import { create_nfse_route } from '@/routes/nfse/create_nfse_route'
import { download_nfse_pdf_preview_route } from '@/routes/nfse/download_nfse_pdf_preview_route'
import { download_nfse_pdf_route } from '@/routes/nfse/download_nfse_pdf_route'
import { download_nfse_xml_preview_route } from '@/routes/nfse/download_nfse_xml_preview_route'
import { download_nfse_xml_route } from '@/routes/nfse/download_nfse_xml_route'
import { get_nfse_message_route } from '@/routes/nfse/get_nfse_message_route'
import { update_nfse_route } from '@/routes/nfse/update_nfse_route'
import type { FastifyTypedInstance } from '@/types/fastify'

export function setRoutes(app: FastifyTypedInstance) {
  // Rotas públicas: não exigem as chaves
  app.register(health_routes)
  app.register(create_emitente_route)
  app.register(get_emitente_keys_route)

  // Rotas protegidas: exigem x-invoicy-key e x-invoicy-secret
  app.register(async protected_app => {
    setInvoicyAuth(protected_app)

    // Emitente
    protected_app.register(update_emitente_cert_route)

    // NFCe (GET, POST, PUT)
    protected_app.register(create_nfce_route)
    protected_app.register(update_nfce_route)
    protected_app.register(download_nfce_pdf_route)
    protected_app.register(download_nfce_xml_route)
    protected_app.register(download_nfce_xml_preview_route)
    protected_app.register(download_nfce_pdf_preview_route)
    protected_app.register(get_nfce_message_route)

    // NFSe (GET, POST, PUT)
    protected_app.register(create_nfse_route)
    protected_app.register(update_nfse_route)
    protected_app.register(download_nfse_pdf_route)
    protected_app.register(download_nfse_xml_route)
    protected_app.register(download_nfse_xml_preview_route)
    protected_app.register(download_nfse_pdf_preview_route)
    protected_app.register(get_nfse_message_route)
  })
}
