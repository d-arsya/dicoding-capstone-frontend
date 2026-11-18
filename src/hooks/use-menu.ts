import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createCategory,
  createMenuItem,
  createMenuOptionChoice,
  createMenuOptionGroup,
  getMenuItem,
  listCategories,
  listMenuItems,
  masterDataKeys,
  removeMenuImage,
  replaceMenuImage,
  updateCategory,
  updateMenuItem,
  updateMenuOptionChoice,
  updateMenuOptionGroup,
} from '#/lib/api/master-data'
import type {
  CategoryUpdateInput,
  ListInput,
  MenuItemUpdateInput,
  MenuListInput,
  MenuOptionChoiceInput,
  MenuOptionChoiceUpdateInput,
  MenuOptionGroupInput,
  MenuOptionGroupUpdateInput,
} from '#/lib/api/master-data'

export function useCategories(tenantId: string, input: ListInput) {
  return useQuery({
    queryKey: masterDataKeys.categories(tenantId, input),
    queryFn: () => listCategories(input),
  })
}

export function useMenuItems(tenantId: string, input: MenuListInput) {
  return useQuery({
    queryKey: masterDataKeys.menus(tenantId, input),
    queryFn: () => listMenuItems(input),
  })
}

export function useMenuItem(tenantId: string, id: string, enabled: boolean) {
  return useQuery({
    queryKey: masterDataKeys.menu(tenantId, id),
    queryFn: () => getMenuItem(id),
    enabled,
  })
}

function useInvalidateCatalogLists(tenantId: string) {
  const queryClient = useQueryClient()
  return () =>
    Promise.all([
      queryClient.invalidateQueries({
        queryKey: masterDataKeys.categoryLists(tenantId),
      }),
      queryClient.invalidateQueries({
        queryKey: masterDataKeys.menuLists(tenantId),
      }),
    ])
}

function useInvalidateMenuItem(tenantId: string) {
  const queryClient = useQueryClient()
  return (menuItemId: string) =>
    Promise.all([
      queryClient.invalidateQueries({
        queryKey: masterDataKeys.menuLists(tenantId),
      }),
      queryClient.invalidateQueries({
        queryKey: masterDataKeys.menu(tenantId, menuItemId),
      }),
    ])
}

export function useCreateCategory(tenantId: string) {
  const invalidate = useInvalidateCatalogLists(tenantId)
  return useMutation({ mutationFn: createCategory, onSuccess: invalidate })
}

export function useUpdateCategory(tenantId: string) {
  const invalidate = useInvalidateCatalogLists(tenantId)
  return useMutation({
    mutationFn: ({ id, ...input }: CategoryUpdateInput & { id: string }) =>
      updateCategory(id, input),
    onSuccess: invalidate,
  })
}

export function useSetMenuItemActive(tenantId: string) {
  const invalidate = useInvalidateCatalogLists(tenantId)
  return useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      updateMenuItem(id, { isActive }),
    onSuccess: invalidate,
  })
}

export function useCreateMenuItem(tenantId: string) {
  const invalidate = useInvalidateMenuItem(tenantId)
  return useMutation({
    mutationFn: createMenuItem,
    onSuccess: (saved) => invalidate(saved.id),
  })
}

export function useUpdateMenuItem(tenantId: string) {
  const invalidate = useInvalidateMenuItem(tenantId)
  return useMutation({
    mutationFn: ({ id, ...input }: MenuItemUpdateInput & { id: string }) =>
      updateMenuItem(id, input),
    onSuccess: (saved) => invalidate(saved.id),
  })
}

export function useReplaceMenuImage(tenantId: string, menuItemId: string) {
  const invalidate = useInvalidateMenuItem(tenantId)
  return useMutation({
    mutationFn: (file: File) => replaceMenuImage(menuItemId, file),
    onSuccess: () => invalidate(menuItemId),
  })
}

export function useRemoveMenuImage(tenantId: string, menuItemId: string) {
  const invalidate = useInvalidateMenuItem(tenantId)
  return useMutation({
    mutationFn: () => removeMenuImage(menuItemId),
    onSuccess: () => invalidate(menuItemId),
  })
}

export function useCreateMenuOptionGroup(tenantId: string, menuItemId: string) {
  const invalidate = useInvalidateMenuItem(tenantId)
  return useMutation({
    mutationFn: (input: MenuOptionGroupInput) =>
      createMenuOptionGroup(menuItemId, input),
    onSuccess: () => invalidate(menuItemId),
  })
}

export function useUpdateMenuOptionGroup(tenantId: string, menuItemId: string) {
  const invalidate = useInvalidateMenuItem(tenantId)
  return useMutation({
    mutationFn: ({
      id,
      ...input
    }: MenuOptionGroupUpdateInput & { id: string }) =>
      updateMenuOptionGroup(id, input),
    onSuccess: () => invalidate(menuItemId),
  })
}

export function useCreateMenuOptionChoice(
  tenantId: string,
  menuItemId: string,
) {
  const invalidate = useInvalidateMenuItem(tenantId)
  return useMutation({
    mutationFn: ({
      groupId,
      ...input
    }: MenuOptionChoiceInput & { groupId: string }) =>
      createMenuOptionChoice(groupId, input),
    onSuccess: () => invalidate(menuItemId),
  })
}

export function useUpdateMenuOptionChoice(
  tenantId: string,
  menuItemId: string,
) {
  const invalidate = useInvalidateMenuItem(tenantId)
  return useMutation({
    mutationFn: ({
      id,
      ...input
    }: MenuOptionChoiceUpdateInput & { id: string }) =>
      updateMenuOptionChoice(id, input),
    onSuccess: () => invalidate(menuItemId),
  })
}
