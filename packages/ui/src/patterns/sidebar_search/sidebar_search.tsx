import { Search } from 'lucide-react'
import { Input } from '../../components/input/input'
import { cn } from '../../lib/cn'

export interface SidebarSearchProps {
  value: string
  onChange: (value: string) => void
  onClear: () => void
}

/** Menu filter, styled for the primary-colored sidebar. */
export function SidebarSearch({
  value,
  onChange,
  onClear,
}: SidebarSearchProps) {
  return (
    <div className="relative">
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute left-3 inset-y-0 my-auto h-4 w-4 text-primary-foreground/70"
      />
      <Input
        type="search"
        aria-label="Filtrar menu"
        placeholder="Buscar no menu"
        value={value}
        onChange={event => onChange(event.target.value)}
        onKeyDown={event => {
          if (event.key === 'Escape') {
            event.stopPropagation()
            onClear()
          }
        }}
        className={cn(
          'border border-primary bg-primary-deeper pl-9 text-primary-foreground placeholder:text-primary-foreground/60 hover:bg-primary-deeper focus-visible:bg-primary-deeper focus-visible:ring-primary-foreground/70'
        )}
      />
    </div>
  )
}
