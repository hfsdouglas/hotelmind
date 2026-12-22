import { compare, hash } from '@/lib/hash'

export interface HashProvider {
  hash(value: string): Promise<string>
  compare(value: string, hashed: string): Promise<boolean>
}

const default_provider: HashProvider = { hash, compare }

export class HashService {
  constructor(private readonly provider: HashProvider = default_provider) {}

  /** Devolve o hash do valor. */
  hash(value: string): Promise<string> {
    return this.provider.hash(value)
  }

  /** Devolve se o valor corresponde ao hash. */
  compare(value: string, hashed: string): Promise<boolean> {
    return this.provider.compare(value, hashed)
  }
}
