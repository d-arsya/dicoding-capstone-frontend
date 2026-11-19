import { PageHeader } from '#/components/layout/page-header'
import { PurchaseEditor } from './components/purchase-editor'

export function PurchaseFormPage() {
  return (
    <section className="space-y-5">
      <PageHeader
        crumbs={[
          { label: 'Pembelian', to: '/inventory/purchases' },
          { label: 'Baru' },
        ]}
        title="Pembelian baru"
        subtitle="Masukkan jumlah dalam unit dasar dan biaya sebagai Rupiah bulat."
      />
      <PurchaseEditor />
    </section>
  )
}
