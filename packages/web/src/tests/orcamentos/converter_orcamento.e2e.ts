import { expect, type Page, test } from '@playwright/test'
import { login_as_staff } from '../utils/login_as_staff'

test.describe('Converter orçamento em reserva (web)', () => {
  test.beforeEach(async ({ page }) => {
    await login_as_staff(page)
    await page.goto('/reservas/orcamentos')
  })

  async function aprovar_na_edicao(page: Page, lead: RegExp) {
    const linha = page.getByRole('row', { name: lead })
    await linha.getByRole('link', { name: 'Editar orçamento' }).click()
    await page.getByRole('combobox').filter({ hasText: 'Pendente' }).click()
    await page.getByRole('option', { name: 'Aprovado' }).click()
    await page.getByRole('button', { name: 'Salvar' }).click()
  }

  test.describe('US1: converter um orçamento pendente ao aprová-lo na edição', () => {
    test('aprova na edição, escolhe a suíte 101, confirma e vê o aviso de reserva criada', async ({
      page,
    }) => {
      await aprovar_na_edicao(page, /Renata Vasconcellos/)

      const modal = page.getByRole('dialog')
      await expect(
        modal.getByText('Converter orçamento em reserva')
      ).toBeVisible()
      await modal.getByRole('combobox', { name: /Suíte/ }).click()
      await page.getByRole('option', { name: /^101 / }).click()
      await modal.getByRole('button', { name: 'Confirmar conversão' }).click()

      await expect(
        page.getByText('Reserva RES-0042 criada a partir do orçamento.')
      ).toBeVisible()
      await expect(modal).toBeHidden()
    })
  })

  test.describe('lista de orçamentos', () => {
    test('não oferece o botão "Converter em reserva" em nenhuma linha', async ({
      page,
    }) => {
      await expect(page.getByRole('row', { name: /Renata/ })).toBeVisible()
      await expect(
        page.getByRole('button', { name: 'Converter em reserva' })
      ).toHaveCount(0)
    })
  })

  test.describe('US2: conflito de suíte', () => {
    test('mostra o erro do servidor e mantém o modal aberto', async ({
      page,
    }) => {
      await aprovar_na_edicao(page, /Elisa Prado/)

      const modal = page.getByRole('dialog')
      await modal.getByRole('combobox', { name: /Suíte/ }).click()
      await page.getByRole('option', { name: /^101 / }).click()
      await modal.getByRole('button', { name: 'Confirmar conversão' }).click()

      await expect(
        page.getByText(
          'A suíte selecionada já possui reserva no período informado.'
        )
      ).toBeVisible()
      await expect(
        modal.getByText('Converter orçamento em reserva')
      ).toBeVisible()
    })
  })

  test.describe('US3: orçamento convertido bloqueado', () => {
    test('linha convertida mostra a reserva e não oferece converter, editar nem excluir', async ({
      page,
    }) => {
      const linha = page.getByRole('row', { name: /Diego Tavares/ })

      await expect(linha.getByText('Convertido')).toBeVisible()
      await expect(linha.getByText('Reserva RES-0001')).toBeVisible()
      await expect(
        linha.getByRole('button', { name: 'Converter em reserva' })
      ).toHaveCount(0)
      await expect(
        linha.getByRole('link', { name: 'Editar orçamento' })
      ).toHaveCount(0)
      await expect(
        linha.getByRole('button', { name: 'Excluir orçamento' })
      ).toHaveCount(0)
    })
  })
})
