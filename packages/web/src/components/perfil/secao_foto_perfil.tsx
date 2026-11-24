import {
  Avatar,
  AvatarFallback,
  AvatarImage,
  Button,
  FormField,
} from '@hotelmind/ui'
import { useRef, useState } from 'react'
import { useFormContext } from 'react-hook-form'
import {
  FOTO_PERFIL_ACCEPT,
  ler_arquivo_como_data_url,
  validar_foto_perfil,
} from '@/lib/foto_perfil'
import { iniciais } from '@/lib/iniciais'
import type { PerfilFormData } from '@/schemas/perfil/perfil_schema'

interface SecaoFotoPerfilProps {
  nomeCompleto: string
}

export function SecaoFotoPerfil({ nomeCompleto }: SecaoFotoPerfilProps) {
  const form = useFormContext<PerfilFormData>()
  const inputRef = useRef<HTMLInputElement>(null)
  const [erro, setErro] = useState<string | null>(null)

  async function handleFile(file: File | undefined) {
    if (!file) return
    const mensagem = validar_foto_perfil(file)
    setErro(mensagem)
    if (mensagem) return
    const dataUrl = await ler_arquivo_como_data_url(file)
    form.setValue('avatar', dataUrl, { shouldDirty: true })
  }

  function handleRemove() {
    setErro(null)
    form.setValue('avatar', null, { shouldDirty: true })
  }

  return (
    <section className="space-y-4">
      <h2 className="border-b pb-2 text-base font-semibold text-primary">
        Foto
      </h2>
      <FormField
        control={form.control}
        name="avatar"
        render={({ field }) => (
          <div className="flex items-center gap-4">
            <Avatar className="size-20">
              {field.value && (
                <AvatarImage src={field.value} alt="Foto de perfil" />
              )}
              <AvatarFallback className="font-semibold">
                {iniciais(nomeCompleto)}
              </AvatarFallback>
            </Avatar>
            <div className="flex flex-col gap-2">
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => inputRef.current?.click()}
                >
                  Escolher foto
                </Button>
                {field.value && (
                  <Button type="button" variant="ghost" onClick={handleRemove}>
                    Remover foto
                  </Button>
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                PNG, JPEG ou WEBP, até 1 MB.
              </p>
              {erro && (
                <p role="alert" className="text-sm text-destructive">
                  {erro}
                </p>
              )}
            </div>
            <input
              ref={inputRef}
              type="file"
              accept={FOTO_PERFIL_ACCEPT}
              className="hidden"
              aria-label="Arquivo da foto de perfil"
              onChange={event => {
                handleFile(event.target.files?.[0])
                event.target.value = ''
              }}
            />
          </div>
        )}
      />
    </section>
  )
}
