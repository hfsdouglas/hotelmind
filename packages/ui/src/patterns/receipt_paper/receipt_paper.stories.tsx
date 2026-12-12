import type { Meta, StoryObj } from '@storybook/react-vite'
import {
  ReceiptDivider,
  ReceiptPaper,
  ReceiptQrCode,
  ReceiptRow,
  ReceiptSignature,
  ReceiptText,
} from './receipt_paper'

const meta = {
  title: 'Patterns/ReceiptPaper',
  component: ReceiptPaper,
  args: { children: null },
  decorators: [
    Story => (
      <div className="w-[300px]">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ReceiptPaper>

export default meta

export const Default: StoryObj<typeof meta> = {
  render: () => (
    <ReceiptPaper aria-label="Prévia do extrato">
      <ReceiptText align="center" strong>
        HOTEL EXEMPLO
      </ReceiptText>
      <ReceiptText align="center" muted>
        RESTAURANTE PRINCIPAL
      </ReceiptText>
      <ReceiptDivider />
      <ReceiptRow left="1x Prato do dia" right="48,00" />
      <ReceiptText indent muted>
        ↳ Obs: sem cebola
      </ReceiptText>
      <ReceiptRow left="2x Suco natural" right="32,00" />
      <ReceiptDivider />
      <ReceiptRow left="TOTAL" right="R$ 80,00" strong />
      <ReceiptSignature label="ASSINATURA DO HÓSPEDE" caption="MARIA SOUZA" />
      <ReceiptDivider />
      <ReceiptText align="center">DOCUMENTO SEM VALOR FISCAL</ReceiptText>
    </ReceiptPaper>
  ),
}

export const CompactWithQrCode: StoryObj<typeof meta> = {
  render: () => (
    <ReceiptPaper aria-label="Prévia fiscal" density="compact">
      <ReceiptText align="center" strong>
        DANFE NFC-e · Documento Auxiliar
      </ReceiptText>
      <ReceiptDivider />
      <ReceiptRow left="104 Prato" right="94,00" />
      <ReceiptText indent muted>
        1 UN x 94,00
      </ReceiptText>
      <ReceiptQrCode value="chave-de-acesso" aria-label="QR Code NFC-e" />
    </ReceiptPaper>
  ),
}
