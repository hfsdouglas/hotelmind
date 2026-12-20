import { Prisma } from 'invoicy-prisma-client'

/** Json nulo vira `Prisma.DbNull`; o campo ausente fica como está. */
export function to_json(value: unknown) {
  if (value === null) {
    return Prisma.DbNull
  }

  return value as Prisma.InputJsonValue | undefined
}

/** Campo Decimal do Prisma vira número; nulo continua nulo. */
export function to_number(value: unknown) {
  return value === null ? null : Number(value)
}
