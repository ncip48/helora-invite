import type { H3Event } from 'h3'
import type { z } from 'zod'

type Schema<T> = z.ZodType<T, z.ZodTypeDef, unknown>

export function parse<T>(schema: Schema<T>, data: unknown): T {
  const result = schema.safeParse(data)
  if (result.success) return result.data
  throw createError({
    statusCode: 422,
    statusMessage: 'Data tidak valid.',
    message: 'Data tidak valid.',
    data: { fieldErrors: result.error.flatten().fieldErrors }
  })
}

export async function parseBody<T>(event: H3Event, schema: Schema<T>): Promise<T> {
  return parse(schema, await readBody(event).catch(() => undefined))
}
export const parseQuery = <T>(event: H3Event, schema: Schema<T>): T => parse(schema, getQuery(event))
