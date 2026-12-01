import { Badge } from '#/components/ui/badge'
import {
  healthSummary,
  intentShares,
  totalMessages,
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

/** Distribusi maksud pesan pelanggan untuk Owner, Admin tenant, dan Platform Admin. */
export function AssistantIntentPanel({
  intents,
}: {
  intents: AssistantIntents | null
}) {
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

/** Kesehatan model intent; endpoint hanya mengirimnya ke Platform Admin. */
export function AssistantIntentHealthPanel({
  health,
}: {
  health: IntentHealth
}) {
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
