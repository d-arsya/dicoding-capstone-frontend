import { Badge } from '#/components/ui/badge'
import {
  INFO_TOPIC_LABEL,
  healthSummary,
  intentShares,
  topCounts,
  totalMessages,
  unansweredLabel,
} from '../assistant-intents'
import type { AssistantIntents, IntentHealth } from '../assistant-intents'
import { dateOnly, integer, percent, usd } from '../reporting-format'
import { Panel, PanelEmpty, ValueRow } from './report-blocks'

function BetaNote() {
  return (
    <div className="flex items-start gap-2 text-xs leading-5 text-muted-foreground">
      <Badge variant="info">Beta</Badge>
      <p>
        Label dibuat otomatis dari model yang dilatih dengan data sintetis dan
        masih divalidasi tim. Pakai untuk melihat kecenderungan, bukan angka
        pasti.
      </p>
    </div>
  )
}

type AssistantIntentPanelProps = {
  intents: AssistantIntents | null
}

/** Distribusi maksud pesan pelanggan untuk Owner, Admin tenant, dan Platform Admin. */
export function AssistantIntentPanel({ intents }: AssistantIntentPanelProps) {
  if (!intents)
    return (
      <Panel title="Maksud pesan pelanggan" meta="Beta">
        <PanelEmpty text="Label maksud pesan belum tersedia dari layanan asisten." />
      </Panel>
    )
  const shares = intentShares(intents.byIntent)
  const total = totalMessages(intents.byIntent)
  const days = intents.daily.filter((day) => totalMessages(day.counts) > 0)
  return (
    <Panel
      title="Maksud pesan pelanggan"
      meta={`${integer.format(total)} pesan pelanggan · label ${intents.version}`}
    >
      {intents.beta ? <BetaNote /> : null}
      {total === 0 ? (
        <PanelEmpty text="Belum ada pesan pelanggan pada periode ini." />
      ) : (
        <>
          <ul className="space-y-2.5" aria-label="Pesan per maksud">
            {shares.map((row) => (
              <li key={row.key}>
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="font-medium">
                    {row.label}
                    <span className="ml-2 text-xs font-normal text-muted-foreground">
                      {row.note}
                    </span>
                  </span>
                  <span className="shrink-0 font-semibold tabular-nums">
                    {integer.format(row.count)} · {percent(row.bps)}
                  </span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${(row.bps ?? 0) / 100}%`,
                      background: row.color,
                    }}
                  />
                </div>
              </li>
            ))}
          </ul>
          {days.length > 1 ? (
            <figure className="space-y-1.5">
              <figcaption className="text-xs font-semibold text-muted-foreground">
                Komposisi per hari
              </figcaption>
              {days.map((day) => {
                const dayTotal = totalMessages(day.counts)
                return (
                  <div
                    key={day.date}
                    className="flex items-center gap-2 text-xs"
                  >
                    <span className="w-20 shrink-0 text-muted-foreground">
                      {dateOnly(day.date)}
                    </span>
                    <div
                      className="flex h-3 flex-1 overflow-hidden rounded-full bg-muted"
                      title={intentShares(day.counts)
                        .filter((row) => row.count > 0)
                        .map((row) => `${row.label}: ${row.count}`)
                        .join(', ')}
                    >
                      {intentShares(day.counts).map((row) =>
                        row.count ? (
                          <div
                            key={row.key}
                            style={{
                              width: `${(row.count * 100) / dayTotal}%`,
                              background: row.color,
                            }}
                          />
                        ) : null,
                      )}
                    </div>
                    <span className="w-10 shrink-0 text-right tabular-nums">
                      {integer.format(dayTotal)}
                    </span>
                  </div>
                )
              })}
            </figure>
          ) : null}
        </>
      )}
    </Panel>
  )
}

type AssistantIntentHealthPanelProps = {
  health: IntentHealth
}

/** Kesehatan model intent; endpoint hanya mengirimnya ke Platform Admin. */
export function AssistantIntentHealthPanel({
  health,
}: AssistantIntentHealthPanelProps) {
  const summary = healthSummary(health)
  const maxBucket = Math.max(1, ...health.modelConfidence)
  return (
    <Panel title="Kesehatan label maksud" meta="Khusus Platform Admin">
      <ValueRow
        label="Sumber label"
        note="Tool asisten · model · LLM"
        value={`${percent(summary.aturanBps)} · ${percent(summary.modelBps)} · ${percent(summary.llmBps)}`}
      />
      <ValueRow
        label="Model berbeda dengan LLM"
        note={`${integer.format(health.modelLlmDisagreed)} dari ${integer.format(health.llmChecked)} contoh di antrean`}
        value={percent(summary.disagreementBps)}
        tone={
          summary.disagreementBps !== null && summary.disagreementBps > 3000
            ? 'warning'
            : undefined
        }
      />
      <ValueRow
        label="Biaya pelabelan LLM"
        note={`${integer.format(health.tokensIn)} token masuk · ${integer.format(health.tokensOut)} keluar`}
        value={usd.format(health.costUsd)}
      />
      <figure className="space-y-1.5">
        <figcaption className="text-xs font-semibold text-muted-foreground">
          Keyakinan model (pesan berlabel model, 0 sampai 1)
        </figcaption>
        <div className="flex h-16 items-end gap-1" aria-hidden="true">
          {health.modelConfidence.map((count, bucket) => (
            <div
              key={bucket}
              className="flex-1 rounded-t bg-primary"
              title={`${bucket / 10}–${(bucket + 1) / 10}: ${count} pesan`}
              style={{ height: `${Math.max(2, (count * 100) / maxBucket)}%` }}
            />
          ))}
        </div>
        <div className="flex justify-between text-[11px] text-muted-foreground">
          <span>0</span>
          <span>0,5</span>
          <span>1</span>
        </div>
      </figure>
    </Panel>
  )
}

type AssistantInsightsPanelProps = {
  intents: AssistantIntents | null
}

/**
 * Wawasan yang bisa ditindaklanjuti pemilik: info yang sering ditanyakan, pertanyaan
 * yang belum bisa dijawab asisten, dan sesi yang bertanya menu lalu memesan.
 */
export function AssistantInsightsPanel({
  intents,
}: AssistantInsightsPanelProps) {
  if (!intents) return null
  const topics = topCounts(intents.infoTopics)
  const unanswered = topCounts(intents.unanswered?.byKey)
  const menu = intents.menuQuestions
  const any = intents.byIntentAny
  const extraOrders =
    any && any.pemesanan !== undefined
      ? any.pemesanan - intents.byIntent.pemesanan
      : 0
  return (
    <Panel
      title="Yang perlu ditindaklanjuti"
      meta="Dari maksud pesan pelanggan"
    >
      {intents.beta ? <BetaNote /> : null}
      <div className="grid gap-5 md:grid-cols-3">
        <section className="space-y-2">
          <h3 className="text-sm font-bold">Info yang sering ditanyakan</h3>
          {topics.length ? (
            topics
              .slice(0, 5)
              .map((row) => (
                <ValueRow
                  key={row.key}
                  label={INFO_TOPIC_LABEL[row.key] ?? row.key}
                  value={integer.format(row.count)}
                />
              ))
          ) : (
            <PanelEmpty text="Belum ada pertanyaan info restoran." />
          )}
          <p className="text-xs text-muted-foreground">
            Info yang sering ditanyakan bisa dipasang di meja atau halaman menu.
          </p>
        </section>
        <section className="space-y-2">
          <h3 className="text-sm font-bold">
            Belum bisa dijawab asisten
            {intents.unanswered?.total
              ? ` (${integer.format(intents.unanswered.total)})`
              : ''}
          </h3>
          {unanswered.length ? (
            unanswered
              .slice(0, 5)
              .map((row) => (
                <ValueRow
                  key={row.key}
                  label={unansweredLabel(row.key)}
                  value={integer.format(row.count)}
                  tone="warning"
                />
              ))
          ) : (
            <PanelEmpty text="Semua pertanyaan terjawab pada periode ini." />
          )}
          <p className="text-xs text-muted-foreground">
            Lengkapi infonya di Pengaturan → Info restoran agar asisten bisa
            menjawab.
          </p>
        </section>
        <section className="space-y-2">
          <h3 className="text-sm font-bold">Bertanya menu, lalu memesan?</h3>
          {menu && menu.sessions > 0 ? (
            <>
              <ValueRow
                label="Sesi yang bertanya menu"
                value={`${integer.format(menu.sessions)}${menu.truncated ? '+' : ''}`}
              />
              {menu.withOrder !== null ? (
                <ValueRow
                  label="Berakhir dengan pesanan"
                  note="Pesanan dari meja dan sesi chat yang sama"
                  value={`${integer.format(menu.withOrder)} · ${percent(menu.conversionBps)}`}
                />
              ) : null}
            </>
          ) : (
            <PanelEmpty text="Belum ada sesi yang bertanya menu." />
          )}
          {extraOrders > 0 ? (
            <p className="text-xs text-muted-foreground">
              {integer.format(extraOrders)} pesan juga memuat pesanan selain
              maksud utamanya (mis. keluhan sekaligus menambah menu).
            </p>
          ) : null}
        </section>
      </div>
    </Panel>
  )
}
