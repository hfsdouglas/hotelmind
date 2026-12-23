import { cn } from '@hotelmind/ui'
import type { KeyboardEvent } from 'react'
import type { PdvMesa } from '@/types/pdv'
import { MESA_STATUS_LABEL } from '@/util/pdv_labels'

interface PdvMapa3dProps {
  mesas: PdvMesa[]
  onSelect: (mesa: PdvMesa) => void
}

const COLUNAS = 6
/** Isometric step (half diagonal of one grid cell). */
const PASSO_X = 66
const PASSO_Y = 36
/** Table top diamond (half width / half height) and height of the legs. */
const TAMPO_X = 34
const TAMPO_Y = 18
const ALTURA_MESA = 20
const MARGEM = 0.75

function projetar(coluna: number, linha: number) {
  return { x: (coluna - linha) * PASSO_X, y: (coluna + linha) * PASSO_Y }
}

function losango(cx: number, cy: number, rx: number, ry: number) {
  return `${cx},${cy - ry} ${cx + rx},${cy} ${cx},${cy + ry} ${cx - rx},${cy}`
}

/** Isometric 3D selection map: flat diamond plane with 1x1 tables on legs. */
export function PdvMapa3d({ mesas, onSelect }: PdvMapa3dProps) {
  const linhas = Math.max(2, Math.ceil(mesas.length / COLUNAS))

  const cantos = [
    projetar(-MARGEM, -MARGEM),
    projetar(COLUNAS - 1 + MARGEM, -MARGEM),
    projetar(COLUNAS - 1 + MARGEM, linhas - 1 + MARGEM),
    projetar(-MARGEM, linhas - 1 + MARGEM),
  ]
  const minX = Math.min(...cantos.map(c => c.x))
  const maxX = Math.max(...cantos.map(c => c.x))
  const minY = Math.min(...cantos.map(c => c.y)) - ALTURA_MESA - 6
  const maxY = Math.max(...cantos.map(c => c.y)) + 8
  const largura = maxX - minX
  const altura = maxY - minY

  function teclar(e: KeyboardEvent<SVGGElement>, mesa: PdvMesa) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      onSelect(mesa)
    }
  }

  return (
    <div className="flex w-full items-center justify-center py-3">
      {/* biome-ignore lint/a11y/useSemanticElements: SVG cannot be a fieldset */}
      <svg
        role="group"
        aria-label="Mapa 3D de mesas"
        viewBox={`${minX} ${minY} ${largura} ${altura}`}
        className="w-full max-w-[760px]"
        style={{ aspectRatio: `${largura} / ${altura}` }}
      >
        <defs>
          <filter id="mesa-sombra" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="3" />
          </filter>
        </defs>
        <polygon
          points={cantos.map(c => `${c.x},${c.y}`).join(' ')}
          className="fill-card stroke-border/70"
          strokeWidth={1}
          strokeLinejoin="round"
        />
        {mesas.map((mesa, i) => {
          const ocupada = mesa.status === 'ocupada'
          const { x, y } = projetar(i % COLUNAS, Math.floor(i / COLUNAS))
          const topoY = y - ALTURA_MESA
          const pernas = [-TAMPO_X + 6, 0, TAMPO_X - 6].map(dx => ({
            lx: x + dx,
            ly: topoY + 4 + TAMPO_Y * (1 - Math.abs(dx) / TAMPO_X) - 1,
          }))
          return (
            // biome-ignore lint/a11y/useSemanticElements: SVG group acts as the table button
            <g
              key={mesa.id}
              role="button"
              tabIndex={0}
              aria-label={`Mesa ${mesa.identificacao}, ${MESA_STATUS_LABEL[mesa.status]}`}
              onClick={() => onSelect(mesa)}
              onKeyDown={e => teclar(e, mesa)}
              className={cn('group cursor-pointer outline-none')}
            >
              <polygon
                points={losango(x + 6, y + TAMPO_Y - 2, TAMPO_X, TAMPO_Y)}
                className="fill-black/20"
                filter="url(#mesa-sombra)"
              />
              <g className="transition-transform duration-150 group-hover:-translate-y-0.5 group-focus-visible:-translate-y-0.5">
                {pernas.map(({ lx, ly }) => (
                  <rect
                    key={`${lx}-${ly}`}
                    x={lx - 1.5}
                    y={ly}
                    width={3}
                    height={ALTURA_MESA - 2}
                    rx={1}
                    className={
                      ocupada
                        ? 'fill-[color-mix(in_srgb,var(--status-occupied)_55%,var(--card))]'
                        : 'fill-border'
                    }
                  />
                ))}
                <polygon
                  points={`${x - TAMPO_X},${topoY} ${x},${topoY + TAMPO_Y} ${x},${topoY + TAMPO_Y + 4} ${x - TAMPO_X},${topoY + 4}`}
                  className={
                    ocupada
                      ? 'fill-[color-mix(in_srgb,var(--status-occupied)_55%,var(--card))]'
                      : 'fill-muted'
                  }
                />
                <polygon
                  points={`${x + TAMPO_X},${topoY} ${x},${topoY + TAMPO_Y} ${x},${topoY + TAMPO_Y + 4} ${x + TAMPO_X},${topoY + 4}`}
                  className={
                    ocupada
                      ? 'fill-[color-mix(in_srgb,var(--status-occupied)_55%,var(--card))]'
                      : 'fill-border'
                  }
                />
                <polygon
                  points={losango(x, topoY, TAMPO_X, TAMPO_Y)}
                  strokeWidth={1}
                  strokeLinejoin="round"
                  className={cn(
                    'group-focus-visible:stroke-ring',
                    ocupada
                      ? 'fill-[color-mix(in_srgb,var(--status-occupied)_30%,var(--card))] stroke-status-occupied-border'
                      : 'fill-card stroke-border'
                  )}
                />
                <text
                  x={x}
                  y={topoY}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize={11}
                  fontWeight={600}
                  className="fill-foreground"
                >
                  {mesa.identificacao}
                </text>
              </g>
            </g>
          )
        })}
      </svg>
    </div>
  )
}
