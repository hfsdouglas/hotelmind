import {
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@hotelmind/ui'
import { Controller, useFormContext } from 'react-hook-form'
import type { ProdutoFormData } from '@/schemas/produtos/produto_schema'
import { Campo } from './produto_campos'

interface CampoCadastroProps {
  nome: 'categoria_id' | 'unidade_id'
  rotulo: string
  /** Registros do cadastro; ausente enquanto carrega. */
  registros?: { id: string; nome: string; ativo: boolean }[]
}

/** Select alimentado por um cadastro (categorias, unidades). */
export function CampoCadastro({ nome, rotulo, registros }: CampoCadastroProps) {
  const { control } = useFormContext<ProdutoFormData>()

  return (
    <Controller
      name={nome}
      control={control}
      render={({ field, fieldState }) => {
        // inativo só aparece se já estiver no produto
        const opcoes = registros?.filter(r => r.ativo || r.id === field.value)

        return (
          <Campo
            id={nome}
            rotulo={rotulo}
            erro={fieldState.error?.message}
            className="md:col-span-2"
          >
            {opcoes ? (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id={nome}>
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  {opcoes.map(opcao => (
                    <SelectItem key={opcao.id} value={opcao.id}>
                      {opcao.nome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <Input id={nome} disabled placeholder="Carregando..." />
            )}
          </Campo>
        )
      }}
    />
  )
}
