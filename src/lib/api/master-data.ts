import axios from 'axios'
import { apiClient, apiMutation } from './client'
import type { components, operations } from './openapi.generated'

interface ApiEnvelope<T> {
  data: T
  meta: ApiMeta | null
}

export interface ApiMeta {
  page: number
  limit: number
  total: number
}

type JsonRequest<T> = T extends {
  requestBody: { content: { 'application/json': infer Body } }
}
  ? Body
  : never

export type RestaurantConfig =
  components['schemas']['RestaurantConfigResponseDto']
export type TaxRate = components['schemas']['TaxRateResponseDto']
export type Category = components['schemas']['CategoryResponseDto']
export type MenuItem = components['schemas']['MenuItemResponseDto']
export type MenuOptionGroup =
  components['schemas']['MenuOptionGroupResponseDto']
export type MenuOptionChoice =
  components['schemas']['MenuOptionChoiceResponseDto']
export type RestaurantTable = components['schemas']['TableResponseDto']

export type RestaurantConfigInput = JsonRequest<
  operations['updateRestaurantConfig']
>
export type TaxRateInput = JsonRequest<operations['createTaxRate']>
export type CategoryInput = JsonRequest<operations['createCategory']>
export type CategoryUpdateInput = JsonRequest<operations['updateCategory']>
export type MenuItemInput = JsonRequest<operations['createMenuItem']>
export type MenuItemUpdateInput = JsonRequest<operations['updateMenuItem']>
export type MenuOptionGroupInput = JsonRequest<
  operations['createMenuOptionGroup']
>
export type MenuOptionGroupUpdateInput = JsonRequest<
  operations['updateMenuOptionGroup']
>
export type MenuOptionChoiceInput = JsonRequest<
  operations['createMenuOptionChoice']
>
export type MenuOptionChoiceUpdateInput = JsonRequest<
  operations['updateMenuOptionChoice']
>
export type TableInput = JsonRequest<operations['createTable']>
export type TableUpdateInput = JsonRequest<operations['updateTable']>

export interface ListInput {
  page: number
  limit: number
  search?: string
  isActive?: boolean
}

export interface MenuListInput extends ListInput {
  categoryId?: string
  isAvailable?: boolean
}

export interface ListResult<T> {
  items: T[]
  meta: ApiMeta
}

export const masterDataKeys = {
  all: (tenantId: string) => ['tenant', tenantId, 'master-data'] as const,
  restaurant: (tenantId: string) =>
    [...masterDataKeys.all(tenantId), 'restaurant'] as const,
  taxes: (tenantId: string, input: Pick<ListInput, 'page' | 'limit'>) =>
    [...masterDataKeys.all(tenantId), 'taxes', input] as const,
  categories: (tenantId: string, input: ListInput) =>
    [...masterDataKeys.all(tenantId), 'categories', input] as const,
  menus: (tenantId: string, input: MenuListInput) =>
    [...masterDataKeys.all(tenantId), 'menus', input] as const,
  menu: (tenantId: string, id: string) =>
    [...masterDataKeys.all(tenantId), 'menu', id] as const,
  tables: (tenantId: string, input: ListInput) =>
    [...masterDataKeys.all(tenantId), 'tables', input] as const,
}

export async function getRestaurantConfig() {
  const response = await apiClient.get<ApiEnvelope<RestaurantConfig>>(
    '/api/v1/restaurant-config',
  )
  return response.data.data
}

export async function updateRestaurantConfig(input: RestaurantConfigInput) {
  const response = await apiMutation((csrf) =>
    apiClient.patch<ApiEnvelope<RestaurantConfig>>(
      '/api/v1/restaurant-config',
      input,
      { headers: { 'X-CSRF-Token': csrf } },
    ),
  )
  return response.data.data
}

export async function replaceQrisImage(file: File) {
  const upload = await apiMutation((csrf) =>
    apiClient.post<
      ApiEnvelope<components['schemas']['QrisImageUploadResponseDto']>
    >(
      '/api/v1/restaurant-config/qris-image-upload',
      { contentType: file.type, contentLength: file.size },
      { headers: { 'X-CSRF-Token': csrf } },
    ),
  )
  await uploadFile(upload.data.data, file)
  const response = await apiMutation((csrf) =>
    apiClient.post<ApiEnvelope<RestaurantConfig>>(
      '/api/v1/restaurant-config/qris-image-confirm',
      { storageKey: upload.data.data.storageKey },
      { headers: { 'X-CSRF-Token': csrf } },
    ),
  )
  return response.data.data
}

export async function removeQrisImage() {
  await apiMutation((csrf) =>
    apiClient.delete('/api/v1/restaurant-config/qris-image', {
      headers: { 'X-CSRF-Token': csrf },
    }),
  )
}

export async function listTaxRates(page = 1, limit = 20) {
  return list<TaxRate>('/api/v1/restaurant-config/tax-rates', { page, limit })
}

export async function createTaxRate(input: TaxRateInput) {
  const response = await apiMutation((csrf) =>
    apiClient.post<ApiEnvelope<TaxRate>>(
      '/api/v1/restaurant-config/tax-rates',
      input,
      { headers: { 'X-CSRF-Token': csrf } },
    ),
  )
  return response.data.data
}

export async function cancelTaxRate(id: string) {
  const response = await apiMutation((csrf) =>
    apiClient.post<ApiEnvelope<TaxRate>>(
      `/api/v1/restaurant-config/tax-rates/${id}/cancel`,
      {},
      { headers: { 'X-CSRF-Token': csrf } },
    ),
  )
  return response.data.data
}

export const listCategories = (input: ListInput) =>
  list<Category>('/api/v1/categories', input)

export async function createCategory(input: CategoryInput) {
  return mutate<Category>('post', '/api/v1/categories', input)
}

export async function updateCategory(id: string, input: CategoryUpdateInput) {
  return mutate<Category>('patch', `/api/v1/categories/${id}`, input)
}

export const listMenuItems = (input: MenuListInput) =>
  list<MenuItem>('/api/v1/menu-items', input)

export async function getMenuItem(id: string) {
  const response = await apiClient.get<ApiEnvelope<MenuItem>>(
    `/api/v1/menu-items/${id}`,
  )
  return response.data.data
}

export const createMenuItem = (input: MenuItemInput) =>
  mutate<MenuItem>('post', '/api/v1/menu-items', input)

export const updateMenuItem = (id: string, input: MenuItemUpdateInput) =>
  mutate<MenuItem>('patch', `/api/v1/menu-items/${id}`, input)

export const createMenuOptionGroup = (
  menuItemId: string,
  input: MenuOptionGroupInput,
) =>
  mutate<MenuOptionGroup>(
    'post',
    `/api/v1/menu-items/${menuItemId}/option-groups`,
    input,
  )

export const updateMenuOptionGroup = (
  id: string,
  input: MenuOptionGroupUpdateInput,
) => mutate<MenuOptionGroup>('patch', `/api/v1/menu-option-groups/${id}`, input)

export const createMenuOptionChoice = (
  groupId: string,
  input: MenuOptionChoiceInput,
) =>
  mutate<MenuOptionChoice>(
    'post',
    `/api/v1/menu-option-groups/${groupId}/choices`,
    input,
  )

export const updateMenuOptionChoice = (
  id: string,
  input: MenuOptionChoiceUpdateInput,
) =>
  mutate<MenuOptionChoice>('patch', `/api/v1/menu-option-choices/${id}`, input)

export async function replaceMenuImage(menuItemId: string, file: File) {
  const image = await toWebp(file)
  const upload = await apiMutation((csrf) =>
    apiClient.post<
      ApiEnvelope<components['schemas']['MenuImageUploadResponseDto']>
    >(
      `/api/v1/menu-items/${menuItemId}/image-upload`,
      { contentLength: image.size },
      { headers: { 'X-CSRF-Token': csrf } },
    ),
  )
  await uploadFile(upload.data.data, image)
  const response = await apiMutation((csrf) =>
    apiClient.post<ApiEnvelope<MenuItem>>(
      `/api/v1/menu-items/${menuItemId}/image-confirm`,
      { storageKey: upload.data.data.storageKey },
      { headers: { 'X-CSRF-Token': csrf } },
    ),
  )
  return response.data.data
}

export async function removeMenuImage(menuItemId: string) {
  await apiMutation((csrf) =>
    apiClient.delete(`/api/v1/menu-items/${menuItemId}/image`, {
      headers: { 'X-CSRF-Token': csrf },
    }),
  )
}

export const listTables = (input: ListInput) =>
  list<RestaurantTable>('/api/v1/tables', input)

export const createTable = (input: TableInput) =>
  mutate<RestaurantTable>('post', '/api/v1/tables', input)

export const updateTable = (id: string, input: TableUpdateInput) =>
  mutate<RestaurantTable>('patch', `/api/v1/tables/${id}`, input)

export const rotateTableToken = (id: string) =>
  mutate<RestaurantTable>('post', `/api/v1/tables/${id}/rotate-token`, {})

export function masterDataApiError(error: unknown, fallback: string) {
  if (!axios.isAxiosError(error)) {
    return error instanceof Error ? error.message : fallback
  }
  const response = error.response?.data as
    { error?: { message?: string } | string; message?: string } | undefined
  if (typeof response?.error === 'object' && response.error.message) {
    return response.error.message
  }
  return typeof response?.error === 'string'
    ? response.error
    : (response?.message ?? fallback)
}

async function list<T>(url: string, params: object): Promise<ListResult<T>> {
  const response = await apiClient.get<ApiEnvelope<T[]>>(url, { params })
  const items = response.data.data
  return {
    items,
    meta: response.data.meta ?? {
      page: 1,
      limit: items.length,
      total: items.length,
    },
  }
}

async function mutate<T>(method: 'post' | 'patch', url: string, body: object) {
  const response = await apiMutation((csrf) =>
    apiClient.request<ApiEnvelope<T>>({
      method,
      url,
      data: body,
      headers: { 'X-CSRF-Token': csrf },
    }),
  )
  return response.data.data
}

async function uploadFile(
  upload: {
    uploadUrl: string
    method: string
    headers: Record<string, string>
  },
  file: Blob,
) {
  const response = await fetch(upload.uploadUrl, {
    method: upload.method,
    headers: upload.headers,
    body: file,
  })
  if (!response.ok) throw new Error('Upload file gagal')
}

async function toWebp(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file)
  const canvas = document.createElement('canvas')
  canvas.width = bitmap.width
  canvas.height = bitmap.height
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0)
  bitmap.close()
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (result) =>
        result ? resolve(result) : reject(new Error('Konversi gambar gagal')),
      'image/webp',
      0.82,
    ),
  )
  if (blob.size > 2 * 1024 * 1024) {
    throw new Error('Gambar hasil konversi melebihi 2 MB')
  }
  return new File([blob], 'menu.webp', { type: 'image/webp' })
}
