export class SenhaAtualIncorretaError extends Error {
  constructor() {
    super('Senha atual incorreta.')
    this.name = 'SenhaAtualIncorretaError'
  }
}

export class NovaSenhaIgualAtualError extends Error {
  constructor() {
    super('A nova senha deve ser diferente da senha atual.')
    this.name = 'NovaSenhaIgualAtualError'
  }
}

export class AvatarInvalidoError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'AvatarInvalidoError'
  }
}

export class AlteracaoSenhaEmSuporteError extends Error {
  constructor() {
    super('A senha não pode ser alterada durante uma sessão de suporte.')
    this.name = 'AlteracaoSenhaEmSuporteError'
  }
}
