export class NfseConflictError extends Error {
  constructor(
    readonly serie: number,
    readonly n_dps: number
  ) {
    super(
      `Já existe uma NFS-e com a série ${serie} e o número de DPS ${n_dps}.`
    )
    this.name = 'NfseConflictError'
  }
}
