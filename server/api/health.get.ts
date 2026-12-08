import { prisma } from '../utils/prisma'

/** Cek kesiapan aplikasi + koneksi database. Tidak membocorkan detail error. */
export default defineEventHandler(async (event) => {
  try {
    await prisma.$queryRaw`SELECT 1`
    return { status: 'ok' as const, database: 'up' as const }
  } catch {
    setResponseStatus(event, 503)
    return { status: 'degraded' as const, database: 'down' as const }
  }
})
