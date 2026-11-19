import { Link } from '@tanstack/react-router'
import { PageHeader } from '#/components/layout/page-header'
import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '#/components/ui/card'
import { FeedbackState } from '#/components/ui/feedback-state'
import { useRecipeMenus } from '#/hooks/use-inventory'
import { InventoryLoadError, InventoryLoading } from './components/query-states'
import { UnavailablePage } from './unavailable-page'
import { useInventorySession } from './use-inventory-session'

export function RecipesPage() {
  const { tenantId, isAdmin } = useInventorySession()
  const menus = useRecipeMenus(tenantId, isAdmin)
  if (!isAdmin)
    return (
      <UnavailablePage
        title="Resep"
        detail="Resep hanya dapat diakses oleh Admin."
      />
    )
  if (menus.isPending) return <InventoryLoading />
  if (menus.isError)
    return <InventoryLoadError onRetry={() => void menus.refetch()} />
  return (
    <section className="space-y-5">
      <PageHeader
        crumbs={[{ label: 'Inventori' }, { label: 'Resep' }]}
        title="Resep dan BOM"
        subtitle="Komponen disimpan sebagai jumlah integer dalam unit dasar bahan."
      />
      {menus.data.items.length === 0 ? (
        <FeedbackState
          title="Belum ada menu"
          description="Tambahkan menu melalui Pengaturan terlebih dahulu."
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {menus.data.items.map((menu) => (
            <Card key={menu.id}>
              <CardHeader className="flex-row items-start justify-between">
                <CardTitle>{menu.name}</CardTitle>
                <Badge
                  variant={
                    menu.inventoryTracked
                      ? menu.inventoryAvailable
                        ? 'success'
                        : 'danger'
                      : 'neutral'
                  }
                >
                  {menu.inventoryTracked
                    ? menu.inventoryAvailable
                      ? 'Stok cukup'
                      : 'Stok kurang'
                    : 'Tanpa BOM'}
                </Badge>
              </CardHeader>
              <CardContent>
                <p className="mb-4 text-sm text-muted-foreground">
                  {menu.optionGroups.reduce(
                    (total, group) => total + group.choices.length,
                    0,
                  )}{' '}
                  pilihan opsi
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  nativeButton={false}
                  render={
                    <Link
                      to="/inventory/recipes/$recipeId"
                      params={{ recipeId: menu.id }}
                    />
                  }
                >
                  Edit resep
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </section>
  )
}
