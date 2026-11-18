import { useQuery } from '@tanstack/react-query'
import { createFileRoute, redirect } from '@tanstack/react-router'
import { Printer } from 'lucide-react'
import { Button } from '#/components/ui/button'
import { FeedbackState } from '#/components/ui/feedback-state'
import { getCashierReceipt } from '#/lib/api/cashier-orders'
import { requireTenantSession } from '#/lib/auth/tenant-route-guards'
import { apiErrorMessage } from '#/lib/api/errors'

const rupiah = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
})

export const Route = createFileRoute('/receipt/$orderId')({
  beforeLoad: async ({ context, location }) => {
    const result = await requireTenantSession(
      context.queryClient,
      location.href,
    )
    if (result.session.user.role !== 'cashier') {
      throw redirect({ to: '/app' })
    }
    return result
  },
  component: ReceiptRoute,
})

function ReceiptRoute() {
  const { orderId } = Route.useParams()
  const { session } = Route.useRouteContext()
  const receipt = useQuery({
    queryKey: ['tenant', session.user.tenantId, 'cashier-receipt', orderId],
    queryFn: () => getCashierReceipt(orderId),
    retry: 1,
  })

  if (receipt.isPending) {
    return <p className="p-6 text-center text-sm">Memuat struk…</p>
  }
  if (receipt.isError) {
    return (
      <main className="mx-auto max-w-md p-4">
        <FeedbackState
          variant="error"
          title="Struk belum dapat dibuka"
          description={apiErrorMessage(
            receipt.error,
            'Pastikan pesanan sudah dibayar lalu coba lagi.',
          )}
          action={
            <Button onClick={() => void receipt.refetch()}>Coba lagi</Button>
          }
        />
      </main>
    )
  }

  const data = receipt.data
  return (
    <main className="receipt-page mx-auto min-h-screen w-full max-w-sm bg-white p-4 text-black">
      <style>{`
        @page { size: 58mm auto; margin: 3mm; }
        @media print {
          html, body { width: 58mm; background: white; }
          body { margin: 0; }
          .receipt-page { width: 52mm; min-height: auto; margin: 0; padding: 0; }
          .print-controls { display: none !important; }
        }
      `}</style>
      <div className="print-controls mb-5 flex gap-2">
        <Button className="flex-1" onClick={() => window.print()}>
          <Printer /> Cetak
        </Button>
        <Button variant="outline" onClick={() => window.close()}>
          Tutup
        </Button>
      </div>
      <article className="font-mono text-[10px] leading-snug">
        <header className="border-b border-dashed border-black pb-3 text-center">
          <h1 className="text-sm font-bold">{data.restaurantName}</h1>
          <p>{data.city}</p>
          <p className="mt-2 font-bold">{data.invoiceNumber}</p>
          <p>
            {data.tableName} · {data.tableCode}
          </p>
        </header>
        <section className="border-b border-dashed border-black py-3">
          {data.items.map((item) => (
            <div key={item.id} className="mb-2 last:mb-0">
              <div className="flex justify-between gap-2">
                <span>
                  {item.quantity}× {item.menuName}
                </span>
                <span>{rupiah.format(item.lineTotal)}</span>
              </div>
              {item.options.length > 0 ? (
                <p className="pl-3">
                  {item.options.map((option) => option.choiceName).join(', ')}
                </p>
              ) : null}
              {item.note ? <p className="pl-3">Catatan: {item.note}</p> : null}
            </div>
          ))}
        </section>
        <section className="space-y-1 border-b border-dashed border-black py-3">
          <ReceiptRow label="Subtotal" value={rupiah.format(data.subtotal)} />
          <ReceiptRow
            label={`Pajak ${(data.taxRateBps / 100).toLocaleString('id-ID')}%`}
            value={rupiah.format(data.taxAmount)}
          />
          <ReceiptRow
            label="Total"
            value={rupiah.format(data.grandTotal)}
            strong
          />
        </section>
        <footer className="pt-3 text-center">
          <p>Pembayaran: {data.paymentMethod === 'qris' ? 'QRIS' : 'Tunai'}</p>
          <p>{new Date(data.paidAt).toLocaleString('id-ID')}</p>
          {data.cashierName ? <p>Kasir: {data.cashierName}</p> : null}
          <p className="mt-3">Terima kasih</p>
        </footer>
      </article>
    </main>
  )
}

function ReceiptRow({
  label,
  value,
  strong = false,
}: {
  label: string
  value: string
  strong?: boolean
}) {
  return (
    <p className={`flex justify-between gap-2 ${strong ? 'font-bold' : ''}`}>
      <span>{label}</span>
      <span>{value}</span>
    </p>
  )
}
