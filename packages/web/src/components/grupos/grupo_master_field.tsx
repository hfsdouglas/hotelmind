import type { GrupoMaster } from '@hotelmind/contracts'
import { Label } from '@hotelmind/ui'

interface GrupoMasterFieldProps {
  value: GrupoMaster
  onChange: (value: GrupoMaster) => void
  disabled?: boolean
}

export function GrupoMasterField({
  value,
  onChange,
  disabled,
}: GrupoMasterFieldProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label id="master-label">Master</Label>
      <div
        role="radiogroup"
        aria-labelledby="master-label"
        className="flex h-9 items-center gap-6"
      >
        <div className="flex items-center gap-2">
          <input
            id="master_sim"
            type="radio"
            name="master"
            value="S"
            checked={value === 'S'}
            disabled={disabled}
            onChange={() => onChange('S')}
            className="h-4 w-4 cursor-pointer accent-primary"
          />
          <Label htmlFor="master_sim" className="cursor-pointer">
            Sim
          </Label>
        </div>
        <div className="flex items-center gap-2">
          <input
            id="master_nao"
            type="radio"
            name="master"
            value="N"
            checked={value === 'N'}
            disabled={disabled}
            onChange={() => onChange('N')}
            className="h-4 w-4 cursor-pointer accent-primary"
          />
          <Label htmlFor="master_nao" className="cursor-pointer">
            Não
          </Label>
        </div>
      </div>
    </div>
  )
}
