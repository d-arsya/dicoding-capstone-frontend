import { useState } from 'react'
import type { ReactNode } from 'react'
import {
  ArrowRight,
  Banknote,
  Bell,
  CheckCircle2,
  CircleAlert,
  Coffee,
  CreditCard,
  TicketPercent,
  Trash2,
} from 'lucide-react'
import {
  CategoryCard,
  DiscountResultBar,
  OrderLine,
  ProductCard,
} from '#/components/pos/catalog-patterns'
import {
  FeatureModal,
  getComponentDisplayTitle,
} from '#/components/pos/feature-modal'
import { PosShell } from '#/components/pos/pos-shell'
import { Alert, AlertDescription, AlertTitle } from '#/components/ui/alert'
import { Avatar } from '#/components/ui/avatar'
import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '#/components/ui/card'
import { DropdownField } from '#/components/ui/dropdown'
import { FeedbackState } from '#/components/ui/feedback-state'
import {
  AmountInput,
  InputField,
  SearchInput,
  SelectField,
  TextareaField,
} from '#/components/ui/input'
import { Drawer } from '#/components/ui/modal'
import { QuantityStepper } from '#/components/ui/quantity-stepper'
import {
  AddOnRow,
  Chip,
  DiscountEntry,
  MethodRow,
  OptionChip,
  OptionGroupHeader,
  PaymentTile,
} from '#/components/ui/selection'
import { Skeleton } from '#/components/ui/skeleton'
import { SegmentedTabs } from '#/components/ui/tabs'
import { ToastNotice } from '#/components/ui/toast'
import { catalogImages, productFixtures } from './catalog-fixtures'
import {
  componentRegistry,
  expectedComponentCount,
  implementedComponentCount,
  intentionalExclusions,
} from './component-registry'
import type {
  CatalogSection as RegistrySection,
  ComponentRegistryEntry,
} from './component-registry'

const navigation = [
  { href: '#foundations', label: 'Foundations' },
  { href: '#primitives', label: 'Primitives' },
  { href: '#product-pos', label: 'Product & POS' },
  { href: '#payment-discount', label: 'Payment & Discount' },
  { href: '#operational', label: 'Operational States' },
  { href: '#coverage', label: 'Coverage 106 node' },
]

const colors = [
  { name: 'Primary', token: '--primary', className: 'bg-[var(--primary)]' },
  {
    name: 'Secondary',
    token: '--secondary',
    className: 'bg-[var(--secondary)]',
  },
  { name: 'Background', token: '--bg', className: 'bg-[var(--bg)]' },
  { name: 'Surface', token: '--surface', className: 'bg-[var(--surface)]' },
  { name: 'Success', token: '--success', className: 'bg-[var(--success)]' },
  { name: 'Warning', token: '--warning', className: 'bg-[var(--warning)]' },
  { name: 'Danger', token: '--danger', className: 'bg-[var(--danger)]' },
  { name: 'Info', token: '--info', className: 'bg-[var(--info)]' },
]

const typeScale = [
  {
    name: 'Display',
    className: 'text-[length:var(--text-display)]',
    sample: 'Banyu Bening',
  },
  {
    name: 'Heading 1',
    className: 'text-[length:var(--text-h1)]',
    sample: 'Katalog komponen',
  },
  {
    name: 'Heading 2',
    className: 'text-[length:var(--text-h2)]',
    sample: 'Pesanan aktif',
  },
  {
    name: 'Heading 3',
    className: 'text-[length:var(--text-h3)]',
    sample: 'Detail pembayaran',
  },
  {
    name: 'Title',
    className: 'text-[length:var(--text-title)]',
    sample: 'Rice Bowl Ayam',
  },
  {
    name: 'Body',
    className: 'text-[length:var(--text-body)]',
    sample: 'Komponen menggunakan Lexend Variable.',
  },
  {
    name: 'Caption',
    className: 'text-[length:var(--text-caption)]',
    sample: 'Data ilustrasi',
  },
]

const paymentModalEntries = componentRegistry.filter(
  (component) =>
    component.section === 'payment' && component.family.includes('Modal'),
)

const productModalEntries = componentRegistry.filter(
  (component) =>
    component.section === 'product' && component.family.includes('Modal'),
)

const operationalModalEntries = componentRegistry.filter(
  (component) => component.section === 'operational',
)

interface CatalogSectionProps {
  id: string
  eyebrow: string
  title: string
  description: string
  children: ReactNode
}

function CatalogSection({
  id,
  eyebrow,
  title,
  description,
  children,
}: CatalogSectionProps) {
  return (
    <section id={id} className="scroll-mt-8 space-y-6">
      <header className="max-w-3xl">
        <p className="text-[10px] font-bold tracking-[0.16em] text-warning-foreground uppercase">
          {eyebrow}
        </p>
        <h2 className="mt-2 text-[length:var(--text-h1)] leading-tight font-bold">
          {title}
        </h2>
        <p className="mt-2 text-[14px] leading-relaxed text-muted-foreground">
          {description}
        </p>
      </header>
      {children}
    </section>
  )
}

function DemoCard({
  title,
  description,
  children,
  className,
}: {
  title: string
  description?: string
  children: ReactNode
  className?: string
}) {
  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {description ? <CardDescription>{description}</CardDescription> : null}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  )
}

function ModalGrid({
  entries,
  onSelect,
}: {
  entries: ComponentRegistryEntry[]
  onSelect: (entry: ComponentRegistryEntry) => void
}) {
  return (
    <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
      {entries.map((entry) => (
        <button
          key={entry.id}
          type="button"
          onClick={() => onSelect(entry)}
          className="group flex min-h-20 flex-col justify-between rounded-[var(--radius-lg)] border border-border bg-card p-4 text-left hover:border-primary hover:shadow-[var(--shadow-soft)]"
        >
          <span className="text-[12px] leading-snug font-semibold">
            {getComponentDisplayTitle(entry.pencilName)}
          </span>
          <span className="mt-3 flex items-center justify-between text-[10px] text-muted-foreground">
            {entry.id}
            <ArrowRight
              aria-hidden="true"
              className="size-3.5 transition-transform group-hover:translate-x-1"
            />
          </span>
        </button>
      ))}
    </div>
  )
}

function FoundationsSection() {
  return (
    <CatalogSection
      id="foundations"
      eyebrow="01 · Design tokens"
      title="Fondasi visual"
      description="58 variable Pencil dipetakan ke primitive dan semantic CSS variables. Theme ini light-only dan menggunakan Lexend Variable."
    >
      <div className="grid gap-4 xl:grid-cols-2">
        <DemoCard title="Warna" description="Brand dan warna status semantic.">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {colors.map((color) => (
              <div key={color.token} className="space-y-2">
                <div
                  className={`aspect-[1.35] rounded-[var(--radius-lg)] border border-border ${color.className}`}
                />
                <div>
                  <p className="text-[11px] font-semibold">{color.name}</p>
                  <code className="text-[10px] text-muted-foreground">
                    {color.token}
                  </code>
                </div>
              </div>
            ))}
          </div>
        </DemoCard>
        <DemoCard
          title="Typography"
          description="Satu family, hirarki melalui ukuran dan weight."
        >
          <div className="divide-y divide-border">
            {typeScale.map((type) => (
              <div
                key={type.name}
                className="grid gap-2 py-3 sm:grid-cols-[90px_1fr] sm:items-baseline"
              >
                <span className="text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
                  {type.name}
                </span>
                <span
                  className={`${type.className} leading-tight font-semibold`}
                >
                  {type.sample}
                </span>
              </div>
            ))}
          </div>
        </DemoCard>
        <DemoCard title="Spacing" description="Skala 4–48 px dari Pencil.">
          <div className="space-y-3">
            {[4, 8, 12, 16, 20, 24, 32, 40, 48].map((space) => (
              <div key={space} className="flex items-center gap-3">
                <code className="w-12 text-[10px] text-muted-foreground">
                  {space}px
                </code>
                <div
                  className={`h-2 rounded-full bg-secondary ${
                    {
                      4: 'w-1',
                      8: 'w-2',
                      12: 'w-3',
                      16: 'w-4',
                      20: 'w-5',
                      24: 'w-6',
                      32: 'w-8',
                      40: 'w-10',
                      48: 'w-12',
                    }[space as 4 | 8 | 12 | 16 | 20 | 24 | 32 | 40 | 48]
                  }`}
                />
              </div>
            ))}
          </div>
        </DemoCard>
        <DemoCard
          title="Radius & elevation"
          description="Kontainer lunak dan action pill."
        >
          <div className="grid grid-cols-3 gap-3">
            {[
              ['8', 'rounded-[var(--radius-sm)]'],
              ['12', 'rounded-[var(--radius-md)]'],
              ['16', 'rounded-[var(--radius-lg)]'],
              ['20', 'rounded-[var(--radius-xl)]'],
              ['26', 'rounded-[var(--radius-2xl)]'],
              ['34', 'rounded-[var(--radius-3xl)]'],
            ].map(([label, radius]) => (
              <div
                key={label}
                className={`flex aspect-square items-center justify-center border border-border bg-muted text-[11px] font-semibold ${radius}`}
              >
                {label}px
              </div>
            ))}
          </div>
        </DemoCard>
      </div>
    </CatalogSection>
  )
}

function PrimitivesSection({
  onOpenBaseModal,
}: {
  onOpenBaseModal: () => void
}) {
  const [activeChip, setActiveChip] = useState('Semua')
  const [tab, setTab] = useState('dine-in')
  const [quantity, setQuantity] = useState(2)
  const [toastVisible, setToastVisible] = useState(true)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [area, setArea] = useState('indoor')

  return (
    <CatalogSection
      id="primitives"
      eyebrow="02 · UI primitives"
      title="Komponen dasar yang fungsional"
      description="State, focus, disabled, controlled value, dan dialog memakai API React bertipe dengan Base UI pada primitive yang sesuai."
    >
      <div className="grid gap-4 xl:grid-cols-2">
        <DemoCard
          title="Tombol"
          description="Primary, secondary, outline, ghost, destructive, disabled, dan icon."
        >
          <div className="flex flex-wrap items-center gap-3">
            <Button>
              Buat pesanan <ArrowRight aria-hidden="true" />
            </Button>
            <Button variant="secondary">Bayar sekarang</Button>
            <Button variant="outline">Kembali</Button>
            <Button variant="ghost">Tambah catatan</Button>
            <Button variant="destructive">
              <Trash2 aria-hidden="true" /> Batalkan
            </Button>
            <Button disabled>Nonaktif</Button>
            <Button size="icon" variant="outline" aria-label="Notifikasi">
              <Bell aria-hidden="true" />
            </Button>
            <Button loading>Memproses</Button>
          </div>
        </DemoCard>
        <DemoCard
          title="Badge, tag, dan chip"
          description="Status semantic dan filter interaktif."
        >
          <div className="space-y-5">
            <div className="flex flex-wrap gap-2">
              <Badge variant="success">Tersedia</Badge>
              <Badge variant="warning">Stok rendah</Badge>
              <Badge variant="danger">Habis</Badge>
              <Badge variant="info">Pesanan online</Badge>
              <Badge variant="neutral">Draf</Badge>
              <Badge variant="accent" showDot={false}>
                Terlaris
              </Badge>
            </div>
            <div className="flex flex-wrap gap-2">
              {['Semua', 'Dingin', 'Panas', 'Tanpa gula'].map((label) => (
                <Chip
                  key={label}
                  active={activeChip === label}
                  onClick={() => setActiveChip(label)}
                >
                  {label}
                </Chip>
              ))}
            </div>
          </div>
        </DemoCard>
        <DemoCard title="Tab & kontrol formulir">
          <div className="space-y-4">
            <SegmentedTabs
              items={[
                { label: 'Makan di tempat', value: 'dine-in' },
                { label: 'Bawa pulang', value: 'takeaway' },
                { label: 'Online', value: 'online' },
              ]}
              value={tab}
              onValueChange={setTab}
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <SearchInput
                id="catalog-customer"
                label="Pelanggan"
                placeholder="Masukkan nama"
              />
              <SelectField id="catalog-table" label="Meja" defaultValue="T-04">
                <option>T-04 · Indoor</option>
                <option>T-05 · Indoor</option>
              </SelectField>
              <InputField
                id="catalog-phone"
                label="Nomor telepon"
                prefix="+62"
                defaultValue="8123"
                state="error"
                helperText="Nomor telepon terlalu pendek"
              />
              <InputField
                id="catalog-name-success"
                label="Nama lengkap"
                defaultValue="Anisa Rahma"
                state="success"
                helperText="Data pelanggan ditemukan"
              />
              <DropdownField
                id="catalog-area"
                label="Area layanan"
                options={[
                  { label: 'Indoor', value: 'indoor' },
                  { label: 'Teras', value: 'terrace' },
                  { label: 'Bawa pulang', value: 'takeaway' },
                ]}
                value={area}
                onValueChange={setArea}
              />
            </div>
            <TextareaField
              id="catalog-note"
              label="Catatan"
              placeholder="Tambahkan catatan pesanan"
            />
          </div>
        </DemoCard>
        <DemoCard title="Nominal, jumlah & avatar">
          <div className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-2">
              <AmountInput defaultValue="250.000" note="= 0% dari subtotal" />
              <AmountInput
                prefix=""
                defaultValue="65"
                suffix="%"
                state="error"
                note="Persentase melebihi batas 50%"
              />
            </div>
            <div className="flex flex-wrap items-center gap-6">
              <QuantityStepper value={quantity} onValueChange={setQuantity} />
              <Avatar name="Rina Andini" />
              <Avatar name="Anisa Rahma" src={catalogImages.avatar} />
            </div>
          </div>
        </DemoCard>
        <DemoCard title="Umpan balik & loading">
          <div className="space-y-4">
            {toastVisible ? (
              <ToastNotice
                title="Pembayaran diterima"
                description="Pesanan #BB-27862 · Rp233.200"
                onDismiss={() => setToastVisible(false)}
              />
            ) : (
              <Button variant="outline" onClick={() => setToastVisible(true)}>
                Tampilkan toast
              </Button>
            )}
            <ToastNotice
              variant="danger"
              title="Item dihapus"
              description="Rice Bowl Ayam dibatalkan"
            />
            <Alert variant="info">
              <CircleAlert aria-hidden="true" />
              <AlertTitle>Komponen katalog</AlertTitle>
              <AlertDescription>
                Data ini sintetis dan tidak terhubung ke backend.
              </AlertDescription>
            </Alert>
            <div className="space-y-2" aria-label="Contoh skeleton">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-2/3" />
            </div>
          </div>
        </DemoCard>
        <DemoCard
          title="Modal & drawer"
          description="Focus trap, Escape, backdrop, dan tombol tutup disediakan Base UI."
        >
          <div className="flex flex-wrap gap-3">
            <Button onClick={onOpenBaseModal}>Buka modal dasar</Button>
            <Button variant="outline" onClick={() => setDrawerOpen(true)}>
              Buka drawer
            </Button>
          </div>
        </DemoCard>
        <DemoCard title="State kosong & gagal">
          <div className="grid gap-3 sm:grid-cols-2">
            <FeedbackState
              title="Belum ada pesanan"
              description="Pesanan baru akan muncul di area ini."
            />
            <FeedbackState
              variant="error"
              title="Data gagal dimuat"
              description="Periksa koneksi lalu coba kembali."
              action={<Button size="sm">Coba lagi</Button>}
            />
          </div>
        </DemoCard>
      </div>
      <Drawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        title="Ringkasan pesanan"
        description="Contoh drawer responsif tanpa data server."
        footer={
          <Button variant="outline" onClick={() => setDrawerOpen(false)}>
            Tutup
          </Button>
        }
      >
        <OrderLine
          name="Es Kopi Karamel"
          meta="Reguler · Es normal"
          price="Rp48.000"
          imageSrc={catalogImages.latte}
          imageAlt="Ilustrasi es kopi karamel dari Unsplash"
          quantity={quantity}
          onQuantityChange={setQuantity}
        />
      </Drawer>
    </CatalogSection>
  )
}

function ProductSection({
  onSelectModal,
}: {
  onSelectModal: (entry: ComponentRegistryEntry) => void
}) {
  const [quantity, setQuantity] = useState(2)
  const [activeCategory, setActiveCategory] = useState('Kopi')
  const [option, setOption] = useState('Besar')
  const [addon, setAddon] = useState(true)

  return (
    <CatalogSection
      id="product-pos"
      eyebrow="03 · Product & POS"
      title="Pola produk dan shell kasir"
      description="Composite hanya menerima data dan callback. Harga, total, serta transisi bisnis tetap milik backend."
    >
      <PosShell title="Home POS · contoh komponen">
        <div className="space-y-6">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {[
              ['Kopi', 24, <Coffee key="coffee" />],
              ['Makanan', 18, undefined],
              ['Dessert', 12, undefined],
            ].map(([name, count, icon]) => (
              <CategoryCard
                key={String(name)}
                name={String(name)}
                count={Number(count)}
                icon={icon}
                active={activeCategory === name}
                onClick={() => setActiveCategory(String(name))}
              />
            ))}
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {productFixtures.map((product) => (
              <ProductCard key={product.name} {...product} />
            ))}
          </div>
        </div>
      </PosShell>
      <div className="grid gap-4 xl:grid-cols-2">
        <DemoCard title="Baris pesanan">
          <OrderLine
            name="Caffè Latte"
            meta="Besar · Es sedikit"
            price="Rp86.000"
            imageSrc={catalogImages.coffee}
            imageAlt="Ilustrasi caffè latte dari Unsplash"
            quantity={quantity}
            onQuantityChange={setQuantity}
          />
        </DemoCard>
        <DemoCard title="Opsi & add-on">
          <div className="space-y-3">
            <OptionGroupHeader title="Ukuran" required instruction="Pilih 1" />
            <div className="flex flex-wrap gap-2">
              {['Reguler', 'Besar'].map((label) => (
                <OptionChip
                  key={label}
                  label={label}
                  price={label === 'Besar' ? '+8k' : undefined}
                  selected={option === label}
                  onClick={() => setOption(label)}
                />
              ))}
            </div>
            <AddOnRow
              label="Extra shot"
              price="+Rp5.000"
              checked={addon}
              onClick={() => setAddon((checked) => !checked)}
            />
            <AddOnRow label="Caramel drizzle" price="+Rp3.000" />
          </div>
        </DemoCard>
      </div>
      <DemoCard
        title="Modal item"
        description="Presentasional, tanpa kalkulasi harga atau penyimpanan."
      >
        <ModalGrid entries={productModalEntries} onSelect={onSelectModal} />
      </DemoCard>
    </CatalogSection>
  )
}

function PaymentSection({
  onSelectModal,
}: {
  onSelectModal: (entry: ComponentRegistryEntry) => void
}) {
  const [method, setMethod] = useState('Tunai')
  const [discountApplied, setDiscountApplied] = useState(false)

  return (
    <CatalogSection
      id="payment-discount"
      eyebrow="04 · Payment & Discount"
      title="Metode, diskon, dan seluruh modal pembayaran"
      description="Semua flow eksplorasi tersedia sebagai presentational variants. Tidak ada pembayaran atau diskon yang diproses di browser."
    >
      <div className="grid gap-4 xl:grid-cols-2">
        <DemoCard title="Tile & baris metode pembayaran">
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {[
                ['Tunai', <Banknote key="cash" />],
                ['Kartu', <CreditCard key="card" />],
                ['QRIS', <TicketPercent key="qris" />],
              ].map(([label, icon]) => (
                <PaymentTile
                  key={String(label)}
                  label={String(label)}
                  icon={icon}
                  selected={method === label}
                  onClick={() => setMethod(String(label))}
                />
              ))}
            </div>
            <MethodRow
              label="Tunai"
              description="Pembayaran kasir"
              icon={<Banknote />}
              selected={method === 'Tunai'}
              onClick={() => setMethod('Tunai')}
            />
            <MethodRow
              label="Kartu"
              description="Debit / kredit · EDC"
              icon={<CreditCard />}
              selected={method === 'Kartu'}
              onClick={() => setMethod('Kartu')}
            />
          </div>
        </DemoCard>
        <DemoCard title="Pola diskon">
          <div className="space-y-3">
            <DiscountEntry
              applied={discountApplied}
              label={discountApplied ? 'BBNEW10 diterapkan · −10%' : undefined}
              onClick={() => setDiscountApplied((applied) => !applied)}
            />
            <DiscountResultBar
              label="Diskon −Rp21.200 · BBNEW10"
              description="Pajak dihitung ulang setelah diskon"
              total="Rp209.880"
            />
          </div>
        </DemoCard>
      </div>
      <DemoCard
        title="Varian modal pembayaran & diskon"
        description={`${paymentModalEntries.length} reusable Pencil nodes dipetakan ke modal families bertipe.`}
      >
        <ModalGrid entries={paymentModalEntries} onSelect={onSelectModal} />
      </DemoCard>
    </CatalogSection>
  )
}

function OperationalSection({
  onSelectModal,
}: {
  onSelectModal: (entry: ComponentRegistryEntry) => void
}) {
  return (
    <CatalogSection
      id="operational"
      eyebrow="05 · Operational states"
      title="State pesanan dan operasi lanjutan"
      description="Edit, void, dapur, refund, receipt, online order, dan failure states ditampilkan sebagai komponen presentasional."
    >
      <DemoCard
        title="Varian modal operasional"
        description={`${operationalModalEntries.length} node; klik untuk menguji dialog, focus, dan state visual.`}
      >
        <ModalGrid entries={operationalModalEntries} onSelect={onSelectModal} />
      </DemoCard>
    </CatalogSection>
  )
}

const sectionLabels: Record<RegistrySection, string> = {
  primitives: 'Primitives',
  product: 'Product & POS',
  payment: 'Payment & Discount',
  operational: 'Operational States',
}

function CoverageSection() {
  return (
    <CatalogSection
      id="coverage"
      eyebrow="06 · Pencil registry"
      title="Coverage 106 reusable node"
      description="Registry adalah bukti mapping desain-ke-kode. Tiga logo dicatat sebagai intentional exclusion karena keputusan produk tidak menampilkan logo."
    >
      <div className="grid gap-4 sm:grid-cols-3">
        <DemoCard title="Node terdaftar">
          <strong className="text-[length:var(--text-display)]">
            {componentRegistry.length}
          </strong>
        </DemoCard>
        <DemoCard title="Diimplementasikan">
          <strong className="text-[length:var(--text-display)]">
            {implementedComponentCount}
          </strong>
        </DemoCard>
        <DemoCard title="Intentional exclusion">
          <strong className="text-[length:var(--text-display)]">
            {intentionalExclusions.length}
          </strong>
        </DemoCard>
      </div>
      <div className="space-y-3">
        {(Object.keys(sectionLabels) as RegistrySection[]).map((section) => {
          const entries = componentRegistry.filter(
            (entry) => entry.section === section,
          )
          return (
            <details
              key={section}
              className="rounded-[var(--radius-xl)] border border-border bg-card"
            >
              <summary className="cursor-pointer px-5 py-4 text-[13px] font-bold">
                {sectionLabels[section]} · {entries.length} node
              </summary>
              <div className="border-t border-border px-5 py-3">
                <ul className="divide-y divide-border">
                  {entries.map((entry) => (
                    <li
                      key={entry.id}
                      className="grid gap-1 py-2 text-[11px] sm:grid-cols-[80px_1fr_140px]"
                    >
                      <code className="text-muted-foreground">{entry.id}</code>
                      <span>{entry.pencilName}</span>
                      <span className="text-muted-foreground">
                        {entry.excluded ??
                          `${entry.reactComponent} · ${entry.variant}`}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </details>
          )
        })}
      </div>
      {componentRegistry.length !== expectedComponentCount ? (
        <Alert variant="danger">
          <CircleAlert aria-hidden="true" />
          <AlertTitle>Registry tidak lengkap</AlertTitle>
          <AlertDescription>
            Diharapkan {expectedComponentCount} node, ditemukan{' '}
            {componentRegistry.length}.
          </AlertDescription>
        </Alert>
      ) : (
        <Alert variant="success">
          <CheckCircle2 aria-hidden="true" />
          <AlertTitle>Registry lengkap</AlertTitle>
          <AlertDescription>
            Seluruh 106 reusable node Pencil memiliki mapping eksplisit.
          </AlertDescription>
        </Alert>
      )}
    </CatalogSection>
  )
}

export function ComponentCatalogPage() {
  const [selectedModal, setSelectedModal] =
    useState<ComponentRegistryEntry | null>(null)

  const selectModal = (entry: ComponentRegistryEntry) => setSelectedModal(entry)
  const baseModal = componentRegistry.find((entry) => entry.id === 'zMcLN')

  return (
    <main className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-[1500px] flex-col gap-5 px-5 py-8 sm:px-8 lg:flex-row lg:items-end lg:justify-between lg:px-10 lg:py-10">
          <div className="max-w-3xl">
            <Badge variant="accent" showDot={false}>
              Fondasi frontend
            </Badge>
            <h1 className="mt-4 text-[length:var(--text-display)] leading-[1.05] font-bold tracking-[-0.03em]">
              Banyu Bening · katalog komponen
            </h1>
            <p className="mt-3 text-[14px] leading-relaxed text-muted-foreground">
              Implementasi theme terang dari design system Pencil. Seluruh data
              dan gambar adalah ilustrasi; tidak ada transaksi atau API bisnis
              yang dijalankan.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 text-[11px]">
            <span className="rounded-full bg-primary-soft px-3 py-2 font-semibold">
              58 token
            </span>
            <span className="rounded-full bg-secondary-soft px-3 py-2 font-semibold">
              106 node
            </span>
            <span className="rounded-full bg-success-soft px-3 py-2 font-semibold text-success-foreground">
              Tema terang
            </span>
          </div>
        </div>
      </header>
      <div className="mx-auto grid max-w-[1500px] gap-8 px-5 py-8 sm:px-8 lg:grid-cols-[220px_minmax(0,1fr)] lg:px-10 lg:py-12">
        <aside className="hidden lg:block">
          <nav
            aria-label="Daftar isi katalog"
            className="sticky top-6 space-y-1 rounded-[var(--radius-xl)] border border-border bg-card p-3"
          >
            {navigation.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="block rounded-[var(--radius-md)] px-3 py-2 text-[12px] font-semibold text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                {item.label}
              </a>
            ))}
          </nav>
        </aside>
        <div className="min-w-0 space-y-20">
          <FoundationsSection />
          <PrimitivesSection
            onOpenBaseModal={() => baseModal && selectModal(baseModal)}
          />
          <ProductSection onSelectModal={selectModal} />
          <PaymentSection onSelectModal={selectModal} />
          <OperationalSection onSelectModal={selectModal} />
          <CoverageSection />
          <footer className="border-t border-border pt-6 text-[11px] leading-relaxed text-muted-foreground">
            Gambar merupakan ilustrasi dari Unsplash dan bukan aset asli Banyu
            Bening. Katalog ini adalah surface review frontend sementara.
          </footer>
        </div>
      </div>
      <FeatureModal
        component={selectedModal}
        open={selectedModal !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedModal(null)
        }}
      />
    </main>
  )
}
