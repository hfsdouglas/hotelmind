import type {
  EmitenteInput,
  EmitenteSemSegredos,
  UpdateEmitenteInput,
} from '@hotelmind/contracts'
import type { Emitente } from '@/core/entities/emitente'

export interface EmitenteRepository {
  find_by_emitente_id(emitente_id: string): Promise<EmitenteSemSegredos | null>
  create(data: EmitenteInput): Promise<EmitenteSemSegredos>
  update(emitente_id: string, data: UpdateEmitenteInput): Promise<Emitente>
  delete(emitente_id: string): Promise<void>
}
