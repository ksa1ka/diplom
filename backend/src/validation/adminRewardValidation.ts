import { z } from 'zod'

import { refineImageUrl } from './imageUrlValidation.js'

export const adminShopRewardIdParamsSchema = z.object({
  rewardId: z.string().min(1),
})

export type AdminShopRewardIdParams = z.infer<typeof adminShopRewardIdParamsSchema>

export const adminUpdateShopRewardImageBodySchema = z
  .object({
    image: z.string().min(1, 'Укажите ссылку или загрузите файл'),
  })
  .superRefine((d, ctx) => refineImageUrl(d.image, ctx, ['image']))

export type AdminUpdateShopRewardImageBody = z.infer<typeof adminUpdateShopRewardImageBodySchema>

export const adminCreateShopRewardBodySchema = z
  .object({
    title: z.string().trim().min(1, 'Укажите название').max(120),
    description: z.string().trim().min(1, 'Укажите описание').max(2000),
    price: z.coerce.number().int('Цена — целое число').min(0, 'Цена не может быть отрицательной'),
    image: z.string().min(1, 'Укажите ссылку или загрузите файл'),
    sortOrder: z.coerce.number().int().min(0).optional(),
  })
  .superRefine((d, ctx) => refineImageUrl(d.image, ctx, ['image']))

export type AdminCreateShopRewardBody = z.infer<typeof adminCreateShopRewardBodySchema>
