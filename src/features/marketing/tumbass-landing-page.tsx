import {
  ArrowDown,
  BarChart3,
  CheckCircle2,
  QrCode,
  Store,
  WalletCards,
} from 'lucide-react'

const features = [
  {
    icon: QrCode,
    title: 'Pemesanan QR yang lebih ringkas',
    description:
      'Pelanggan membuka menu dari meja, memilih pesanan, dan mengirimkannya tanpa antre panjang.',
  },
  {
    icon: WalletCards,
    title: 'Operasional kasir dalam satu alur',
    description:
      'Pesanan, pembayaran tunai maupun QRIS manual, dan status layanan tersusun untuk tim restoran.',
  },
  {
    icon: BarChart3,
    title: 'Ringkasan yang mudah dipahami',
    description:
      'Pemilik mendapatkan gambaran operasional restoran tanpa harus merapikan catatan dari banyak tempat.',
  },
] as const

const steps = [
  'Restoran memperoleh domain tenant dan akun Owner.',
  'Tim menyiapkan menu, meja, serta alur kerja restoran.',
  'Pelanggan dan staf memakai surface yang sesuai dari satu sistem.',
] as const

export function TumbassLandingPage() {
  return (
    <main className="min-h-screen overflow-hidden bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b border-border/80 bg-background/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:px-8">
          <a href="#beranda" className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-primary text-primary-foreground">
              <Store aria-hidden="true" className="size-5" />
            </span>
            <span>
              <strong className="block text-[15px] tracking-[0.16em]">
                TUMBASS
              </strong>
              <span className="block text-[10px] text-muted-foreground">
                SaaS operasional restoran
              </span>
            </span>
          </a>
          <nav
            aria-label="Navigasi landing page"
            className="hidden items-center gap-7 text-[13px] font-semibold sm:flex"
          >
            <a className="hover:text-secondary" href="#manfaat">
              Manfaat
            </a>
            <a className="hover:text-secondary" href="#fitur">
              Fitur
            </a>
            <a className="hover:text-secondary" href="#cara-kerja">
              Cara kerja
            </a>
          </nav>
          <a
            href="#fitur"
            className="rounded-full bg-secondary px-4 py-2.5 text-[12px] font-bold text-secondary-foreground transition-colors hover:bg-[var(--secondary-hover)]"
          >
            Lihat Tumbass
          </a>
        </div>
      </header>

      <section
        id="beranda"
        className="relative scroll-mt-20 px-5 py-20 sm:px-8 sm:py-28"
      >
        <div className="absolute -top-24 -right-24 size-80 rounded-full bg-secondary/15 blur-3xl" />
        <div className="absolute top-56 -left-36 size-80 rounded-full bg-primary/10 blur-3xl" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-14 lg:grid-cols-[1.05fr_0.95fr]">
          <div className="max-w-3xl">
            <p className="inline-flex rounded-full bg-secondary-soft px-4 py-2 text-[11px] font-bold tracking-[0.12em] text-warning-foreground uppercase">
              Dibuat untuk operasional restoran
            </p>
            <h1 className="mt-6 text-4xl leading-[1.12] font-bold tracking-[-0.03em] sm:text-6xl">
              Satu tempat untuk menjalankan restoran dengan lebih tenang.
            </h1>
            <p className="mt-6 max-w-2xl text-[15px] leading-7 text-muted-foreground sm:text-lg">
              Tumbass menghubungkan pengalaman pelanggan, pekerjaan kasir, dan
              kebutuhan pemilik dalam satu fondasi SaaS yang terarah.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href="#fitur"
                className="inline-flex h-12 items-center gap-2 rounded-full bg-primary px-6 text-[14px] font-semibold text-primary-foreground hover:bg-[var(--primary-hover)]"
              >
                Jelajahi manfaat
                <ArrowDown aria-hidden="true" className="size-4" />
              </a>
              <a
                href="#cara-kerja"
                className="inline-flex h-12 items-center rounded-full border border-border bg-card px-6 text-[14px] font-semibold hover:bg-muted"
              >
                Lihat cara kerja
              </a>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-xl">
            <div className="rounded-[32px] border border-border bg-card p-5 shadow-[var(--shadow-elevated)] sm:p-7">
              <div className="flex items-center justify-between border-b border-border pb-5">
                <div>
                  <p className="text-[11px] font-semibold text-muted-foreground">
                    Ringkasan restoran
                  </p>
                  <p className="mt-1 text-xl font-bold">Operasional hari ini</p>
                </div>
                <span className="rounded-full bg-success-soft px-3 py-1.5 text-[11px] font-semibold text-success-foreground">
                  Terhubung
                </span>
              </div>
              <div className="mt-5 grid grid-cols-2 gap-3">
                {[
                  'Pesanan pelanggan',
                  'Pembayaran',
                  'Menu & meja',
                  'Ringkasan pemilik',
                ].map((item, index) => (
                  <div key={item} className="min-h-28 rounded-2xl bg-muted p-4">
                    <span className="grid size-8 place-items-center rounded-lg bg-card text-primary shadow-sm">
                      {index + 1}
                    </span>
                    <p className="mt-4 text-[12px] leading-5 font-semibold">
                      {item}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section
        id="manfaat"
        className="scroll-mt-20 bg-primary px-5 py-16 text-white sm:px-8"
      >
        <div className="mx-auto grid max-w-7xl gap-8 md:grid-cols-3">
          {[
            [
              'Satu sistem',
              'Surface pelanggan, platform, dan tenant tetap terpisah namun berada dalam satu fondasi.',
            ],
            [
              'Konteks yang jelas',
              'Setiap restoran bekerja pada domain dan data tenant-nya sendiri.',
            ],
            [
              'Siap bertumbuh',
              'Mulai dari alur inti restoran tanpa memaksakan kompleksitas yang belum dibutuhkan.',
            ],
          ].map(([title, description]) => (
            <article key={title} className="border-l border-white/20 pl-5">
              <h2 className="text-lg font-bold">{title}</h2>
              <p className="mt-2 text-[13px] leading-6 text-white/70">
                {description}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section id="fitur" className="scroll-mt-20 px-5 py-20 sm:px-8 sm:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="max-w-2xl">
            <p className="text-[11px] font-bold tracking-[0.14em] text-warning-foreground uppercase">
              Alur utama
            </p>
            <h2 className="mt-3 text-3xl leading-tight font-bold sm:text-4xl">
              Teknologi yang mengikuti cara kerja restoran.
            </h2>
            <p className="mt-4 text-[14px] leading-7 text-muted-foreground">
              Tumbass dirancang agar pelanggan, staf, dan pemilik memperoleh
              pengalaman yang sesuai dengan perannya.
            </p>
          </div>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {features.map(({ icon: Icon, title, description }) => (
              <article
                key={title}
                className="rounded-[var(--radius-2xl)] border border-border bg-card p-6 shadow-[var(--shadow-soft)]"
              >
                <span className="grid size-12 place-items-center rounded-2xl bg-secondary-soft text-warning-foreground">
                  <Icon aria-hidden="true" className="size-6" />
                </span>
                <h3 className="mt-6 text-lg font-bold">{title}</h3>
                <p className="mt-3 text-[13px] leading-6 text-muted-foreground">
                  {description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section
        id="cara-kerja"
        className="scroll-mt-20 bg-muted px-5 py-20 sm:px-8"
      >
        <div className="mx-auto max-w-5xl rounded-[32px] bg-card p-7 shadow-[var(--shadow-soft)] sm:p-12">
          <div className="text-center">
            <p className="text-[11px] font-bold tracking-[0.14em] text-warning-foreground uppercase">
              Cara kerja
            </p>
            <h2 className="mt-3 text-3xl font-bold">
              Mulai dari fondasi yang sederhana.
            </h2>
          </div>
          <ol className="mt-10 grid gap-6 md:grid-cols-3">
            {steps.map((step, index) => (
              <li key={step} className="flex gap-4 md:flex-col">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary font-bold text-primary-foreground">
                  {index + 1}
                </span>
                <p className="text-[13px] leading-6 text-muted-foreground">
                  {step}
                </p>
              </li>
            ))}
          </ol>
          <div className="mt-10 flex items-center justify-center gap-2 text-[12px] font-semibold text-success-foreground">
            <CheckCircle2 aria-hidden="true" className="size-4" />
            Setiap tenant tetap memiliki konteks dan aksesnya sendiri.
          </div>
        </div>
      </section>

      <footer className="border-t border-border px-5 py-8 sm:px-8">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 text-[12px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p className="font-bold tracking-[0.12em] text-foreground">TUMBASS</p>
          <p>SaaS operasional restoran.</p>
        </div>
      </footer>
    </main>
  )
}
