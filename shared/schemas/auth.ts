import { z } from 'zod'

const email = z.string().trim().toLowerCase().min(1, 'Email wajib diisi.').email('Format email tidak valid.').max(254)
export const passwordRule = z
  .string()
  .min(8, 'Password minimal 8 karakter.')
  .max(200, 'Password terlalu panjang.')
  .regex(/[A-Za-z]/, 'Password harus mengandung huruf.')
  .regex(/\d/, 'Password harus mengandung angka.')

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Password wajib diisi.').max(200),
  remember: z.boolean().optional()
})
export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Nama minimal 2 karakter.').max(100),
  email,
  password: passwordRule
})
export const forgotPasswordSchema = z.object({ email })
export const resetPasswordSchema = z.object({ token: z.string().min(20).max(200), password: passwordRule })
export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Password saat ini wajib diisi.').max(200),
  newPassword: passwordRule
})
export const updateProfileSchema = z.object({ name: z.string().trim().min(2, 'Nama minimal 2 karakter.').max(100) })
export const switchRoleSchema = z.object({ roleId: z.string().min(1).max(64) })

export type LoginInput = z.infer<typeof loginSchema>
