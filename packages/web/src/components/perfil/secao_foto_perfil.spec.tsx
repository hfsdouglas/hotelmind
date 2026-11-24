import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { FormProvider, useForm } from 'react-hook-form'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { stub_image_loaded } from '@/tests/utils/stub_image_loaded'
import { SecaoFotoPerfil } from './secao_foto_perfil'

const AVATAR = 'data:image/png;base64,AAAA'

function Wrapper({ avatar }: { avatar: string | null }) {
  const form = useForm({
    defaultValues: {
      avatar,
      senha_atual: '',
      nova_senha: '',
      confirmacao_nova_senha: '',
    },
  })
  return (
    <FormProvider {...form}>
      <SecaoFotoPerfil nomeCompleto="Test User" />
      <output data-testid="dirty">{String(form.formState.isDirty)}</output>
    </FormProvider>
  )
}

function file_of(size: number, type: string, name = 'foto') {
  return new File([new Uint8Array(size)], name, { type })
}

const input = () => document.querySelector('input[type="file"]') as HTMLElement

describe('SecaoFotoPerfil', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('restricts the file input to PNG, JPEG and WEBP', () => {
    render(<Wrapper avatar={null} />)

    expect(input()).toHaveAttribute('accept', 'image/png,image/jpeg,image/webp')
  })

  it('shows the initials and no remove action when there is no photo', () => {
    render(<Wrapper avatar={null} />)

    expect(screen.getByText('TU')).toBeInTheDocument()
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Remover foto' })
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Escolher foto' })
    ).toBeInTheDocument()
  })

  it('previews a valid PNG as a data URL image', async () => {
    stub_image_loaded()
    render(<Wrapper avatar={null} />)

    await userEvent.upload(input(), file_of(1024, 'image/png'))

    await waitFor(() =>
      expect(screen.getByRole('img')).toHaveAttribute(
        'src',
        expect.stringMatching(/^data:image\/png;base64,/)
      )
    )
    expect(screen.getByTestId('dirty')).toHaveTextContent('true')
  })

  it('refuses a file above 1 MB, keeps the preview and the form clean', async () => {
    render(<Wrapper avatar={null} />)

    await userEvent.upload(input(), file_of(1_048_577, 'image/png'))

    expect(
      await screen.findByText('A foto deve ter no máximo 1 MB.')
    ).toBeInTheDocument()
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
    expect(screen.getByText('TU')).toBeInTheDocument()
    expect(screen.getByTestId('dirty')).toHaveTextContent('false')
  })

  it('refuses a GIF with the format message and keeps the current photo', async () => {
    stub_image_loaded()
    render(<Wrapper avatar={AVATAR} />)

    await userEvent.upload(input(), file_of(100, 'image/gif'), {
      applyAccept: false,
    })

    expect(
      await screen.findByText('Formato inválido. Use PNG, JPEG ou WEBP.')
    ).toBeInTheDocument()
    await waitFor(() =>
      expect(screen.getByRole('img')).toHaveAttribute('src', AVATAR)
    )
  })

  it('removes the photo, showing the initials again', async () => {
    stub_image_loaded()
    render(<Wrapper avatar={AVATAR} />)
    const remover = await screen.findByRole('button', { name: 'Remover foto' })

    await userEvent.click(remover)

    expect(screen.getByText('TU')).toBeInTheDocument()
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Remover foto' })
    ).not.toBeInTheDocument()
    expect(screen.getByTestId('dirty')).toHaveTextContent('true')
  })
})
