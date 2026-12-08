export interface ApiError { message: string; fieldErrors: Record<string, string> }

/** Ekstrak pesan + error per-field dari error $fetch (format: createError dari server). */
export function apiError(e: unknown): ApiError {
  const err = e as { data?: { message?: string; data?: { fieldErrors?: Record<string, string[] | undefined> } }; statusMessage?: string }
  const fieldErrors: Record<string, string> = {}
  for (const [k, v] of Object.entries(err.data?.data?.fieldErrors ?? {})) if (v?.[0]) fieldErrors[k] = v[0]
  return { message: err.data?.message ?? err.statusMessage ?? 'Terjadi kesalahan. Silakan coba lagi.', fieldErrors }
}

/** Ubah hasil zod.safeParse yang gagal menjadi error per-field. */
export function zodFieldErrors(error: { issues: { path: (string | number)[]; message: string }[] }): Record<string, string> {
  const out: Record<string, string> = {}
  for (const i of error.issues) out[String(i.path[0])] ??= i.message
  return out
}
