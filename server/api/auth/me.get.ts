import { toAuthUser } from '../../utils/auth'

export default defineEventHandler(async (event) => toAuthUser(await requireAuth(event)))
