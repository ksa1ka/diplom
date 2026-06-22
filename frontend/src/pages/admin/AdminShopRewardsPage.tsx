import { useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { ImageIcon, Pencil, Plus, RefreshCw } from 'lucide-react'
import { useCallback, useState } from 'react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { useAuth } from '@/context/AuthContext'
import {
  adminShopRewardsQueryKey,
  useAdminShopRewardsQuery,
  useCreateShopRewardMutation,
  useDeleteShopRewardMutation,
  useUpdateShopRewardImageMutation,
  type AdminShopRewardListItem,
} from '@/features/admin/api/useAdminShopRewardsQuery'
import { getRestErrorMessage } from '@/shared/lib/restErrors'
import { PageLoader } from '@/shared/ui/PageLoader'
import { AdminCrudTable, type AdminTableColumn } from '@/widgets/admin-dashboard/ui/AdminCrudTable'

const MAX_IMAGE_FILE_BYTES = 1_800_000

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const r = reader.result
      if (typeof r === 'string') resolve(r)
      else reject(new Error('Не удалось прочитать файл'))
    }
    reader.onerror = () => reject(reader.error ?? new Error('Ошибка чтения файла'))
    reader.readAsDataURL(file)
  })
}

type RewardFormState = {
  title: string
  description: string
  price: string
  image: string
  sortOrder: string
}

const emptyForm: RewardFormState = {
  title: '',
  description: '',
  price: '',
  image: '',
  sortOrder: '',
}

export function AdminShopRewardsPage() {
  const { user } = useAuth()
  const enabled = user?.role === 'ADMIN'
  const queryClient = useQueryClient()
  const listQuery = useAdminShopRewardsQuery(enabled)

  const updateMutation = useUpdateShopRewardImageMutation()
  const createMutation = useCreateShopRewardMutation()
  const deleteMutation = useDeleteShopRewardMutation()

  const [editOpen, setEditOpen] = useState(false)
  const [createOpen, setCreateOpen] = useState(false)
  const [editing, setEditing] = useState<AdminShopRewardListItem | null>(null)
  const [imageUrl, setImageUrl] = useState('')
  const [form, setForm] = useState<RewardFormState>(emptyForm)

  const openEdit = useCallback((r: AdminShopRewardListItem) => {
    setEditing(r)
    setImageUrl(r.image)
    setEditOpen(true)
  }, [])

  const closeEdit = useCallback(() => {
    setEditOpen(false)
    setEditing(null)
    setImageUrl('')
  }, [])

  const openCreate = useCallback(() => {
    setForm(emptyForm)
    setCreateOpen(true)
  }, [])

  const closeCreate = useCallback(() => {
    setCreateOpen(false)
    setForm(emptyForm)
  }, [])

  const handlePickFile = useCallback(async (e: React.ChangeEvent<HTMLInputElement>, target: 'edit' | 'create') => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file || !file.type.startsWith('image/')) {
      toast.error('Выберите файл изображения (PNG, JPEG, WebP, GIF)')
      return
    }
    if (file.size > MAX_IMAGE_FILE_BYTES) {
      toast.error('Файл слишком большой', { description: 'Максимум ~1,7 МБ для загрузки в базу.' })
      return
    }
    try {
      const dataUrl = await readFileAsDataUrl(file)
      if (target === 'edit') setImageUrl(dataUrl)
      else setForm((f) => ({ ...f, image: dataUrl }))
    } catch {
      toast.error('Не удалось прочитать файл')
    }
  }, [])

  const handleSaveImage = async () => {
    if (!editing) return
    const trimmed = imageUrl.trim()
    if (!trimmed) {
      toast.error('Укажите ссылку на картинку или загрузите файл')
      return
    }
    try {
      await updateMutation.mutateAsync({ rewardId: editing.id, image: trimmed })
      toast.success('Картинка обновлена', { description: editing.title })
      closeEdit()
    } catch (err) {
      toast.error('Не сохранено', { description: getRestErrorMessage(err) })
    }
  }

  const handleCreate = async () => {
    const title = form.title.trim()
    const description = form.description.trim()
    const image = form.image.trim()
    const price = Number.parseInt(form.price, 10)
    const sortOrderRaw = form.sortOrder.trim()
    const sortOrder = sortOrderRaw === '' ? undefined : Number.parseInt(sortOrderRaw, 10)

    if (!title || !description) {
      toast.error('Заполните название и описание')
      return
    }
    if (!image) {
      toast.error('Укажите картинку товара')
      return
    }
    if (!Number.isFinite(price) || price < 0) {
      toast.error('Укажите корректную цену в очках')
      return
    }
    if (sortOrder !== undefined && (!Number.isFinite(sortOrder) || sortOrder < 0)) {
      toast.error('Порядок сортировки — целое число ≥ 0')
      return
    }

    try {
      await createMutation.mutateAsync({ title, description, price, image, sortOrder })
      toast.success('Товар добавлен', { description: title })
      closeCreate()
    } catch (err) {
      toast.error('Не удалось создать', { description: getRestErrorMessage(err) })
    }
  }

  const handleDelete = async (r: AdminShopRewardListItem) => {
    try {
      await deleteMutation.mutateAsync(r.id)
      toast.success('Товар удалён', { description: r.title })
    } catch (err) {
      toast.error('Не удалось удалить', { description: getRestErrorMessage(err) })
    }
  }

  const rows = listQuery.data ?? []

  const columns: AdminTableColumn<AdminShopRewardListItem>[] = [
    {
      id: 'thumb',
      header: '',
      cell: (r) => (
        <img
          src={r.image}
          alt=""
          className="h-12 w-12 rounded-md border border-border object-cover"
          loading="lazy"
        />
      ),
      className: 'w-[1%]',
    },
    {
      id: 'title',
      header: 'Товар',
      cell: (r) => (
        <div className="min-w-0">
          <p className="truncate font-medium text-foreground">{r.title}</p>
          <p className="line-clamp-2 text-xs text-muted-foreground">{r.description}</p>
        </div>
      ),
    },
    {
      id: 'price',
      header: 'Цена',
      cell: (r) => <span className="whitespace-nowrap font-mono text-sm tabular-nums">{r.price} очков</span>,
      className: 'w-[1%]',
    },
    {
      id: 'sort',
      header: 'Порядок',
      cell: (r) => <span className="font-mono text-sm tabular-nums text-muted-foreground">{r.sortOrder}</span>,
      className: 'w-[1%]',
    },
    {
      id: 'imageBtn',
      header: '',
      cell: (r) => (
        <Button type="button" variant="outline" size="sm" className="gap-1.5 shrink-0" onClick={() => openEdit(r)}>
          <Pencil className="h-3.5 w-3.5" />
          Картинка
        </Button>
      ),
      className: 'w-[1%] whitespace-nowrap',
    },
  ]

  if (user?.role !== 'ADMIN') {
    return null
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-muted-foreground">Магазин наград</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">Товары магазина</h1>
          <p className="mt-2 max-w-xl text-sm text-muted-foreground">
            Добавляйте и удаляйте товары в фэнтези-магазине. Картинку можно указать ссылкой или загрузить файлом.
          </p>
        </motion.div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            className="shrink-0 gap-2"
            disabled={listQuery.isFetching}
            onClick={() => void queryClient.invalidateQueries({ queryKey: adminShopRewardsQueryKey })}
          >
            <RefreshCw className={`h-4 w-4 ${listQuery.isFetching ? 'animate-spin' : ''}`} />
            Обновить
          </Button>
          <Button type="button" className="gap-2" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Добавить товар
          </Button>
        </div>
      </div>

      {listQuery.isError ? (
        <p className="text-sm text-destructive">
          {listQuery.error instanceof Error ? listQuery.error.message : 'Не удалось загрузить'}
        </p>
      ) : null}

      {listQuery.isPending ? (
        <PageLoader message="Загрузка каталога…" />
      ) : (
        <AdminCrudTable
          caption="Товары магазина: каталог и инвентарь игроков"
          columns={columns}
          data={rows}
          getRowId={(r) => r.id}
          emptyLabel="В каталоге пока нет товаров"
          onDelete={handleDelete}
          confirmDelete
        />
      )}

      <Dialog open={editOpen} onOpenChange={(o) => !o && closeEdit()}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ImageIcon className="h-5 w-5 text-primary" />
              Картинка товара
            </DialogTitle>
            <DialogDescription>
              {editing?.title ?? ''} — укажите ссылку на изображение или загрузите файл с диска.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex justify-center rounded-lg border border-border bg-muted/30 p-4">
              {imageUrl ? (
                <img src={imageUrl} alt="" className="max-h-48 max-w-full rounded-md object-contain" />
              ) : (
                <p className="text-sm text-muted-foreground">Нет превью</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="reward-image-url">Ссылка на картинку</Label>
              <Input
                id="reward-image-url"
                type="url"
                placeholder="https://example.com/skin.png"
                value={imageUrl.startsWith('data:') ? '' : imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="reward-image-file">Или файл с компьютера</Label>
              <Input
                id="reward-image-file"
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={(e) => void handlePickFile(e, 'edit')}
              />
              {imageUrl.startsWith('data:') ? (
                <p className="text-xs text-muted-foreground">Сейчас выбран загруженный файл (data URL).</p>
              ) : null}
            </div>
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="outline" onClick={closeEdit}>
              Отмена
            </Button>
            <Button type="button" onClick={() => void handleSaveImage()} disabled={updateMutation.isPending}>
              {updateMutation.isPending ? 'Сохранение…' : 'Сохранить'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={createOpen} onOpenChange={(o) => !o && closeCreate()}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Plus className="h-5 w-5 text-primary" />
              Новый товар
            </DialogTitle>
            <DialogDescription>Товар сразу появится в фэнтези-магазине на сайте.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="reward-title">Название</Label>
              <Input
                id="reward-title"
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="Скин «Нео-Нуар»"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="reward-desc">Описание</Label>
              <Textarea
                id="reward-desc"
                rows={3}
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                placeholder="Краткое описание для карточки в магазине"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="reward-price">Цена (очки)</Label>
                <Input
                  id="reward-price"
                  type="number"
                  min={0}
                  step={1}
                  value={form.price}
                  onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
                  placeholder="15000"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="reward-sort">Порядок (необязательно)</Label>
                <Input
                  id="reward-sort"
                  type="number"
                  min={0}
                  step={1}
                  value={form.sortOrder}
                  onChange={(e) => setForm((f) => ({ ...f, sortOrder: e.target.value }))}
                  placeholder="Авто"
                />
              </div>
            </div>
            <div className="flex justify-center rounded-lg border border-border bg-muted/30 p-4">
              {form.image ? (
                <img src={form.image} alt="" className="max-h-40 max-w-full rounded-md object-contain" />
              ) : (
                <p className="text-sm text-muted-foreground">Превью появится после выбора картинки</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="reward-create-image-url">Ссылка на картинку</Label>
              <Input
                id="reward-create-image-url"
                type="url"
                placeholder="https://example.com/item.png"
                value={form.image.startsWith('data:') ? '' : form.image}
                onChange={(e) => setForm((f) => ({ ...f, image: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="reward-create-image-file">Или файл</Label>
              <Input
                id="reward-create-image-file"
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={(e) => void handlePickFile(e, 'create')}
              />
            </div>
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="outline" onClick={closeCreate}>
              Отмена
            </Button>
            <Button type="button" onClick={() => void handleCreate()} disabled={createMutation.isPending}>
              {createMutation.isPending ? 'Создание…' : 'Добавить'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
