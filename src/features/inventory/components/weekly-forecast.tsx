import { useQuery } from '@tanstack/react-query'
import { Button } from '#/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '#/components/ui/card'
import { getInventoryForecast, inventoryKeys } from '#/lib/api/inventory'
import { unitLabels } from '../inventory-format'

export function WeeklyForecast({ tenantId }: { tenantId: string }) {
  const query = useQuery({
    queryKey: [...inventoryKeys.all(tenantId), 'forecast'],
    queryFn: getInventoryForecast,
    enabled: Boolean(tenantId),
    staleTime: 60_000,
    retry: false,
  })
  return (
    <Card>
      <CardHeader>
        <CardTitle>Prediksi pemakaian bahan tujuh hari</CardTitle>
      </CardHeader>
      <CardContent>
        {query.isPending && <p>Memuat prediksi…</p>}
        {query.isError && (
          <div role="alert">
            Prediksi belum tersedia.{' '}
            <Button variant="outline" onClick={() => void query.refetch()}>
              Coba lagi
            </Button>
          </div>
        )}
        {query.isSuccess && (
          <>
            <p>
              {query.data.dates[0]} hingga {query.data.dates.at(-1)} · Model{' '}
              {query.data.modelVersion}
            </p>
            <div className="max-h-80 overflow-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr>
                    <th>Bahan</th>
                    <th>Prediksi tujuh hari</th>
                    <th>Catatan model</th>
                  </tr>
                </thead>
                <tbody>
                  {query.data.items.map((item) => (
                    <tr key={item.id}>
                      <td>{item.name}</td>
                      <td>
                        {item.weeklyTotal === null
                          ? 'Belum ada riwayat'
                          : `${item.weeklyTotal.toLocaleString('id-ID', { maximumFractionDigits: 12 })} ${unitLabels[item.unit]}`}
                      </td>
                      <td>
                        {item.note ||
                          (item.reliable ? '—' : 'Riwayat terbatas')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}
