import { create_emitente_route } from '@/routes/emitente/create_emitente_route'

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
  app.register(health_routes)

  // Emitente (GET, POST, PUT, DELETE)
  app.register(create_emitente_route)

  // NFCe (GET, POST, PUT)
  app.register(create_nfce_route)
  app.register(update_nfce_route)
  app.register(download_nfce_pdf_route)
  app.register(download_nfce_xml_route)

  // NFSe (GET, POST, PUT)
  app.register(create_nfse_route)
  app.register(update_nfse_route)
  app.register(download_nfse_pdf_route)
  app.register(download_nfse_xml_route)
  app.register(download_nfce_xml_preview_route)
  app.register(download_nfce_pdf_preview_route)
  app.register(download_nfse_xml_preview_route)
  app.register(download_nfse_pdf_preview_route)
  app.register(get_nfce_message_route)
  app.register(get_nfse_message_route)
}
