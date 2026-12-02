import { toast } from 'sonner'
import { DropdownField } from '#/components/ui/dropdown'
import {
  useRecommendationSettings,
  useSetCategoryRole,
} from '#/hooks/use-recommendation'
import type { RecommendationRole } from '#/lib/api/recommendation'
import { apiErrorMessage } from '#/lib/api/errors'
import { RECOMMENDATION_ROLE_OPTIONS } from './recommendation-copy'

type CategoryRoleFieldProps = {
  tenantId: string
  categoryId: string
}

/**
 * Peran kategori untuk aturan pasangan rekomendasi. Disimpan langsung saat
 * dipilih, terpisah dari formulir kategori.
 */
export function CategoryRoleField({
  tenantId,
  categoryId,
}: CategoryRoleFieldProps) {
  const settings = useRecommendationSettings(tenantId)
  const setRole = useSetCategoryRole(tenantId)
  const current = settings.data?.categories.find(
    (category) => category.categoryId === categoryId,
  )
  return (
    <div>
      <DropdownField
        label="Peran di rekomendasi"
        placeholder={settings.isPending ? 'Memuat…' : 'Pilih peran'}
        options={RECOMMENDATION_ROLE_OPTIONS}
        value={current?.role ?? ''}
        disabled={!current || setRole.isPending}
        onValueChange={(role) =>
          setRole.mutate(
            { categoryId, role: role as RecommendationRole },
            {
              onSuccess: () => toast.success('Peran kategori disimpan.'),
              onError: (error) =>
                toast.error(apiErrorMessage(error, 'Peran gagal disimpan.')),
            },
          )
        }
      />
      <p className="mt-1 text-[12px] text-muted-foreground">
        Menentukan pasangan otomatis, mis. makanan utama ditawari minuman dan
        sambal.
        {current && !current.configured ? ' Masih memakai peran bawaan.' : ''}
      </p>
      {settings.isError ? (
        <p role="alert" className="mt-1 text-[12px] text-danger-foreground">
          {apiErrorMessage(settings.error, 'Peran kategori gagal dimuat.')}
        </p>
      ) : null}
    </div>
  )
}
