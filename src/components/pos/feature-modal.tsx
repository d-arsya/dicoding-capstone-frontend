import {
  BadgeCheck,
  Ban,
  Banknote,
  ChefHat,
  CircleAlert,
  CreditCard,
  PackageCheck,
  Pencil,
  ReceiptText,
  ShieldCheck,
  TicketPercent,
  TriangleAlert,
  Undo2,
} from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '#/components/ui/alert'
import { Button } from '#/components/ui/button'
import { InputField, SelectField, TextareaField } from '#/components/ui/input'
import { Modal } from '#/components/ui/modal'
import {
  AddOnRow,
  DiscountEntry,
  MethodRow,
  OptionChip,
} from '#/components/ui/selection'
import type { ComponentRegistryEntry } from '#/features/component-catalog/component-registry'

interface FeatureModalProps {
  component: ComponentRegistryEntry | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

const replacements: Array<[RegExp, string]> = [
  [/^Modal \/ /, ''],
  [/^Base$/, 'Dasar'],
  [/Payment/g, 'Pembayaran'],
  [/Discount/g, 'Diskon'],
  [/Approval/g, 'Persetujuan'],
  [/Order/g, 'Pesanan'],
  [/Add Item/g, 'Tambah Item'],
  [/Edit item/g, 'Ubah item'],
  [/Edit/g, 'Ubah'],
  [/Cash/g, 'Tunai'],
  [/Not enough/g, 'Uang kurang'],
  [/Voucher applied/g, 'Voucher diterapkan'],
  [/Bank Transfer/g, 'Transfer Bank'],
  [/Manual/g, 'Manual'],
  [/Split Bill/g, 'Pisah Tagihan'],
  [/Split/g, 'Pisah'],
  [/Guest/g, 'Tamu'],
  [/Valid/g, 'Valid'],
  [/Expired/g, 'Kedaluwarsa'],
  [/Member/g, 'Member'],
  [/not found/g, 'tidak ditemukan'],
  [/Wrong PIN/g, 'PIN salah'],
  [/Approved/g, 'Disetujui'],
  [/Send to kitchen/g, 'Kirim ke dapur'],
  [/Move table/g, 'Pindah meja'],
  [/Refund/g, 'Pengembalian dana'],
  [/Full/g, 'Penuh'],
  [/Send receipt/g, 'Kirim struk'],
  [/Reprint receipt/g, 'Cetak ulang struk'],
  [/Print void slip/g, 'Cetak slip pembatalan'],
  [/Activity log/g, 'Log aktivitas'],
  [/Restore as new order/g, 'Pulihkan sebagai pesanan baru'],
  [/Chat driver/g, 'Chat pengemudi'],
  [/Report issue/g, 'Laporkan masalah'],
  [/Confirm pickup/g, 'Konfirmasi pengambilan'],
  [/Print label/g, 'Cetak label'],
  [/Duplicate as new order/g, 'Duplikasi sebagai pesanan baru'],
  [/Add more items/g, 'Tambah item'],
  [/Success/g, 'Berhasil'],
  [/New online order/g, 'Pesanan online baru'],
  [/after changes/g, 'setelah perubahan'],
  [/Declined/g, 'Ditolak'],
  [/Not detected/g, 'Tidak terdeteksi'],
  [/Not verified/g, 'Belum terverifikasi'],
  [/All paid/g, 'Semua lunas'],
  [/kitchen started/g, 'dapur sudah mulai'],
  [/Reject online order/g, 'Tolak pesanan online'],
  [/Online order/g, 'Pesanan online'],
  [/Auto-rejected/g, 'Ditolak otomatis'],
  [/Missing required/g, 'Pilihan wajib belum diisi'],
  [/Reason missing/g, 'Alasan belum diisi'],
  [/No items selected/g, 'Belum ada item dipilih'],
  [/Void/g, 'Batalkan'],
  [/Drink/g, 'Minuman'],
  [/Food/g, 'Makanan'],
  [/Free item/g, 'Item gratis'],
  [/Amount Rp/g, 'Nominal Rp'],
  [/Percent/g, 'Persen'],
]

function getComponentDisplayTitle(pencilName: string) {
  return replacements.reduce(
    (value, [pattern, replacement]) => value.replace(pattern, replacement),
    pencilName,
  )
}

function isErrorVariant(variant: string) {
  return /not-|declined|wrong|missing|expired|insufficient|unverified|auto-rejected|reason-missing|no-selection/.test(
    variant,
  )
}

function PaymentContent({ variant }: { variant: string }) {
  const error = isErrorVariant(variant)
  const success = /success|complete/.test(variant)

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_260px]">
      <section className="space-y-4 rounded-[var(--radius-xl)] bg-background p-4">
        <div className="flex items-center justify-between">
          <span>
            <span className="block text-[11px] font-semibold text-muted-foreground">
              Pesanan #BB-27862
            </span>
            <span className="block text-[13px] font-semibold">
              T-04 · Indoor · Anisa · 3 item
            </span>
          </span>
          <span className="text-right">
            <span className="block text-[11px] text-muted-foreground">
              Total tagihan
            </span>
            <strong className="text-[22px]">Rp233.200</strong>
          </span>
        </div>
        {error ? (
          <Alert variant="danger">
            <CircleAlert aria-hidden="true" />
            <AlertTitle>Pembayaran belum dapat dikonfirmasi</AlertTitle>
            <AlertDescription>
              Periksa kembali nominal atau status pada perangkat pembayaran.
            </AlertDescription>
          </Alert>
        ) : null}
        {success ? (
          <Alert variant="success">
            <BadgeCheck aria-hidden="true" />
            <AlertTitle>Pembayaran berhasil</AlertTitle>
            <AlertDescription>
              Status pada katalog ini hanya contoh tampilan, bukan transaksi
              nyata.
            </AlertDescription>
          </Alert>
        ) : null}
        <DiscountEntry />
        <InputField
          id={`payment-amount-${variant}`}
          label="Nominal diterima"
          prefix="Rp"
          defaultValue="250.000"
        />
      </section>
      <section className="space-y-2">
        <p className="text-[11px] font-semibold text-muted-foreground">
          METODE PEMBAYARAN
        </p>
        <MethodRow
          label="Tunai"
          description="Pembayaran kasir"
          icon={<Banknote />}
          selected={!/card|qris|transfer/.test(variant)}
        />
        <MethodRow
          label="Kartu"
          description="Debit / kredit · EDC"
          icon={<CreditCard />}
          selected={/card/.test(variant)}
        />
        <MethodRow
          label="QRIS"
          description="Konfirmasi manual"
          selected={/qris/.test(variant)}
        />
      </section>
    </div>
  )
}

function DiscountContent({ variant }: { variant: string }) {
  const error = isErrorVariant(variant)

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <OptionChip
          label="Voucher & promo"
          selected={!variant.includes('member')}
        />
        <OptionChip label="Member" selected={variant.includes('member')} />
        <OptionChip label="Manual" selected={variant.includes('manual')} />
      </div>
      <InputField
        id={`discount-code-${variant}`}
        label="Kode voucher"
        defaultValue={error ? 'BBMERDEKA' : 'BBNEW10'}
        state={error ? 'error' : 'success'}
        helperText={
          error
            ? 'Kode tidak berlaku atau persetujuan belum berhasil.'
            : 'Valid · potongan 10% dari subtotal.'
        }
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <SelectField id={`discount-type-${variant}`} label="Jenis diskon">
          <option>Persen</option>
          <option>Nominal rupiah</option>
          <option>Item gratis</option>
        </SelectField>
        <InputField
          id={`discount-value-${variant}`}
          label="Nilai"
          defaultValue="15"
        />
      </div>
      {variant.includes('manual') ? (
        <TextareaField
          id={`discount-reason-${variant}`}
          label="Alasan wajib"
          defaultValue="Pemulihan layanan karena pesanan terlambat."
        />
      ) : null}
    </div>
  )
}

function ItemContent({ variant }: { variant: string }) {
  const missing = variant.includes('missing')

  return (
    <div className="grid gap-5 md:grid-cols-2">
      <section className="space-y-3 rounded-[var(--radius-xl)] bg-background p-4">
        <p className="text-[11px] font-semibold text-muted-foreground">
          CATATAN UNTUK {variant.includes('drink') ? 'BARISTA' : 'DAPUR'}
        </p>
        <TextareaField
          id={`item-note-${variant}`}
          defaultValue="Saus dipisah dan kurangi rasa manis."
        />
      </section>
      <section className="space-y-3">
        {missing ? (
          <Alert variant="danger">
            <TriangleAlert aria-hidden="true" />
            <AlertTitle>Pilihan wajib belum lengkap</AlertTitle>
            <AlertDescription>
              Pilih satu ukuran sebelum melanjutkan.
            </AlertDescription>
          </Alert>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <OptionChip label="Reguler" />
          <OptionChip label="Besar" price="+8k" selected />
        </div>
        <AddOnRow label="Extra shot" price="+Rp5.000" checked />
        <AddOnRow label="Caramel drizzle" price="+Rp3.000" />
      </section>
    </div>
  )
}

function OperationalContent({ variant }: { variant: string }) {
  const destructive = /void|reject|refund/.test(variant)
  const warning = /kitchen|online|report|driver/.test(variant)

  return (
    <div className="space-y-4">
      {destructive || warning ? (
        <Alert variant={destructive ? 'danger' : 'warning'}>
          {destructive ? (
            <Ban aria-hidden="true" />
          ) : (
            <ChefHat aria-hidden="true" />
          )}
          <AlertTitle>
            {destructive
              ? 'Tindakan ini memerlukan konfirmasi'
              : 'Periksa kondisi operasional'}
          </AlertTitle>
          <AlertDescription>
            Komponen ini hanya mendemonstrasikan state visual dan tidak mengubah
            pesanan.
          </AlertDescription>
        </Alert>
      ) : null}
      <div className="grid gap-3 rounded-[var(--radius-xl)] bg-background p-4 sm:grid-cols-2">
        <span>
          <span className="block text-[11px] text-muted-foreground">
            Pesanan
          </span>
          <strong className="text-[13px]">#BB-27866 · T-07</strong>
        </span>
        <span>
          <span className="block text-[11px] text-muted-foreground">
            Status
          </span>
          <strong className="text-[13px]">Terbuka · 3 item</strong>
        </span>
      </div>
      <SelectField id={`operation-reason-${variant}`} label="Pilihan tindakan">
        <option>Pilih opsi</option>
        <option>Konfirmasi oleh supervisor</option>
      </SelectField>
      <TextareaField
        id={`operation-note-${variant}`}
        label="Catatan"
        placeholder="Tambahkan catatan operasional"
      />
    </div>
  )
}

function FeatureModal({ component, open, onOpenChange }: FeatureModalProps) {
  if (!component) return null

  const title = getComponentDisplayTitle(component.pencilName)
  const wide =
    component.family === 'PaymentModal' || component.family === 'ItemModal'
  const payment = component.family === 'PaymentModal'
  const discount = /DiscountModal|ApprovalModal/.test(component.family)
  const item = component.family === 'ItemModal'
  const icon = payment ? (
    <ReceiptText aria-hidden="true" />
  ) : discount ? (
    <TicketPercent aria-hidden="true" />
  ) : item ? (
    <Pencil aria-hidden="true" />
  ) : /refund/.test(component.variant) ? (
    <Undo2 aria-hidden="true" />
  ) : /pickup/.test(component.variant) ? (
    <PackageCheck aria-hidden="true" />
  ) : (
    <ShieldCheck aria-hidden="true" />
  )

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description="Contoh presentasional · tidak terhubung ke transaksi atau backend"
      icon={icon}
      size={wide ? 'wide' : 'default'}
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Batal
          </Button>
          <Button onClick={() => onOpenChange(false)}>
            {isErrorVariant(component.variant) ? 'Coba lagi' : 'Konfirmasi'}
          </Button>
        </>
      }
    >
      {payment ? <PaymentContent variant={component.variant} /> : null}
      {discount ? <DiscountContent variant={component.variant} /> : null}
      {item ? <ItemContent variant={component.variant} /> : null}
      {!payment && !discount && !item ? (
        <OperationalContent variant={component.variant} />
      ) : null}
      <p className="mt-4 text-[10px] text-muted-foreground">
        Referensi Pencil: {component.pencilName} · {component.id}
      </p>
    </Modal>
  )
}

export { FeatureModal, getComponentDisplayTitle }
