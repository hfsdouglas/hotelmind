import { Search, X } from 'lucide-react'
import { type ReactNode, useEffect, useState } from 'react'
import { Button } from '../../components/button/button'
import { Input } from '../../components/input/input'

export interface SearchBarProps {
  value?: string
  defaultValue?: string
  onSearch: (value: string) => void
  placeholder?: string
  addon?: ReactNode
}

export function SearchBar({
  value,
  defaultValue = '',
  onSearch,
  placeholder = 'Pesquisar...',
  addon,
}: SearchBarProps) {
  const incomingValue = value !== undefined ? value : defaultValue
  const [local, setLocal] = useState(incomingValue)

  useEffect(() => {
    setLocal(incomingValue)
  }, [incomingValue])

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    onSearch(local)
  }

  function handleClear() {
    setLocal('')
    onSearch('')
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex w-full flex-wrap gap-2 md:flex-nowrap"
    >
      <div className="relative min-w-0 flex-1 md:min-w-[360px]">
        <Input
          value={local}
          onChange={e => setLocal(e.target.value)}
          placeholder={placeholder}
          className={local ? 'pr-9 w-full' : 'w-full'}
        />
        {Boolean(local) && (
          <button
            type="button"
            onClick={handleClear}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground focus:outline-none focus-visible:ring-1 focus-visible:ring-ring rounded-sm"
            aria-label="Limpar pesquisa"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
      {addon && (
        <div
          data-slot="search-bar-addon"
          className="flex shrink-0 items-center gap-2"
        >
          {addon}
        </div>
      )}
      <Button
        type="submit"
        variant="default"
        size="default"
        className="shrink-0"
      >
        <Search className="mr-2 h-4 w-4" />
        Pesquisar
      </Button>
    </form>
  )
}
