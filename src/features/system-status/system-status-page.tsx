import { isAxiosError } from 'axios'
import {
  Activity,
  ArrowUpRight,
  Database,
  RefreshCw,
  Server,
} from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '#/components/ui/alert'
import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '#/components/ui/card'
import { Skeleton } from '#/components/ui/skeleton'
import { useHealthQuery } from './use-health-query'

function getErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message.startsWith('VITE_API_BASE_URL')) {
    return 'Alamat API belum dikonfigurasi untuk build ini.'
  }

  if (isAxiosError(error) && error.response?.status === 503) {
    return 'API dapat dijangkau, tetapi koneksi database sedang terganggu.'
  }

  return 'API belum dapat dijangkau. Periksa alamat API, koneksi jaringan, dan konfigurasi CORS.'
}

export function SystemStatusPage() {
  const healthQuery = useHealthQuery()
  const checking = healthQuery.isPending || healthQuery.isFetching
  const available = !checking && healthQuery.isSuccess

  return (
    <main className="min-h-screen bg-background px-5 py-8 text-foreground sm:px-8 sm:py-12">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-16 sm:gap-20">
        <header className="flex items-center justify-between gap-4 border-b border-border pb-5">
          <div className="flex items-center gap-3">
            <div className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Activity aria-hidden="true" className="size-5" />
            </div>
            <span className="font-heading text-base font-semibold tracking-tight">
              Banyu Bening
            </span>
          </div>
          <Badge variant="outline">Status sistem</Badge>
        </header>

        <section className="flex flex-col gap-8">
          <div className="flex max-w-2xl flex-col gap-4">
            <Badge variant="secondary">Fondasi aplikasi</Badge>
            <h1 className="font-heading text-4xl font-semibold tracking-tight sm:text-5xl">
              Koneksi aplikasi, sekilas.
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-muted-foreground">
              Halaman ini memeriksa apakah frontend dapat menghubungi API dan
              database pengembangan. Fitur bisnis akan ditambahkan setelah
              kebutuhannya final.
            </p>
          </div>

          <Card className="max-w-2xl">
            <CardHeader>
              <CardTitle>Kesehatan layanan</CardTitle>
              <CardDescription>
                Pemeriksaan langsung melalui GET /api/v1/health.
              </CardDescription>
              <CardAction>
                <Badge
                  variant={
                    checking
                      ? 'secondary'
                      : available
                        ? 'default'
                        : 'destructive'
                  }
                >
                  {checking ? 'Memeriksa' : available ? 'Tersedia' : 'Gagal'}
                </Badge>
              </CardAction>
            </CardHeader>

            <CardContent aria-live="polite">
              {checking ? (
                <div className="flex flex-col gap-3" role="status">
                  <Skeleton className="h-5 w-40" />
                  <Skeleton className="h-4 w-full max-w-sm" />
                  <span className="sr-only">Sedang memeriksa layanan</span>
                </div>
              ) : available ? (
                <Alert>
                  <Server aria-hidden="true" />
                  <AlertTitle>API dan database tersedia</AlertTitle>
                  <AlertDescription>
                    Pemeriksaan database berhasil. Aplikasi siap menerima
                    pengembangan fitur berikutnya.
                  </AlertDescription>
                </Alert>
              ) : (
                <Alert variant="destructive">
                  <Database aria-hidden="true" />
                  <AlertTitle>Pemeriksaan gagal</AlertTitle>
                  <AlertDescription>
                    {getErrorMessage(healthQuery.error)}
                  </AlertDescription>
                </Alert>
              )}
            </CardContent>

            <CardFooter className="justify-between gap-4">
              <p className="text-xs text-muted-foreground">
                {checking
                  ? 'Menunggu respons layanan…'
                  : available
                    ? 'Respons terakhir: status ok'
                    : 'Coba lagi setelah masalah diperbaiki.'}
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={checking}
                onClick={() => void healthQuery.refetch()}
              >
                <RefreshCw data-icon="inline-start" aria-hidden="true" />
                Coba lagi
              </Button>
            </CardFooter>
          </Card>
        </section>

        <footer className="flex items-center gap-2 text-xs text-muted-foreground">
          <ArrowUpRight aria-hidden="true" className="size-4" />
          <span>Fondasi siap dikembangkan sesuai fitur final.</span>
        </footer>
      </div>
    </main>
  )
}
