import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { CheckCircle2, Eye, XCircle } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '#/components/ui/button'
import { DropdownField } from '#/components/ui/dropdown'
import { TextareaField } from '#/components/ui/input'
import { useAccessPaymentProof } from '#/hooks/use-cashier-orders'
import type { ProofRejectInput } from '#/lib/api/cashier-orders'
import { apiErrorMessage } from '#/lib/api/errors'
import { proofRejectionSchema } from '../cashier.schema'
import type { ProofRejectionValues } from '../cashier.schema'
import { ActionPanel } from './action-panel'

const rejectionOptions = [
  { value: 'unreadable', label: 'Tidak terbaca' },
  { value: 'amount_mismatch', label: 'Nominal tidak sesuai' },
  { value: 'wrong_recipient', label: 'Penerima salah' },
  { value: 'duplicate', label: 'Bukti duplikat' },
  { value: 'other', label: 'Lainnya' },
]

type PaymentProofReviewProps = {
  orderId: string
  attemptId: string
  pending: boolean
  settlementDisabled: boolean
  onAccept: () => void
  onReject: (payload: ProofRejectInput) => void
}

export function PaymentProofReview({
  orderId,
  attemptId,
  pending,
  settlementDisabled,
  onAccept,
  onReject,
}: PaymentProofReviewProps) {
  const [proofUrl, setProofUrl] = useState<string | null>(null)
  const proof = useAccessPaymentProof()
  const form = useForm<ProofRejectionValues>({
    resolver: zodResolver(proofRejectionSchema),
    mode: 'onTouched',
    defaultValues: { rejectionCode: 'unreadable', rejectionNote: '' },
  })
  const submit = form.handleSubmit(({ rejectionCode, rejectionNote }) =>
    onReject({ rejectionCode, rejectionNote: rejectionNote || undefined }),
  )
  const viewProof = () =>
    proof.mutate(
      { orderId, attemptId },
      {
        onSuccess: (result) => setProofUrl(result.url),
        onError: (error) =>
          toast.error(
            apiErrorMessage(error, 'Bukti pembayaran belum dapat dibuka.'),
          ),
      },
    )

  return (
    <ActionPanel
      title="Review bukti QRIS"
      description="Periksa nominal dan penerima sebelum menerima bukti."
    >
      <Button
        variant="outline"
        className="w-full"
        loading={proof.isPending}
        onClick={viewProof}
      >
        <Eye />{' '}
        {proofUrl ? 'Buka ulang bukti pembayaran' : 'Buka bukti pembayaran'}
      </Button>
      {proofUrl ? (
        <a
          href={proofUrl}
          target="_blank"
          rel="noreferrer"
          className="block overflow-hidden rounded-xl border border-border bg-muted"
        >
          <img
            src={proofUrl}
            alt="Bukti pembayaran QRIS"
            className="max-h-64 w-full object-contain"
          />
        </a>
      ) : null}
      <div className="grid gap-3 sm:grid-cols-2">
        <Button
          loading={pending}
          disabled={settlementDisabled}
          onClick={onAccept}
        >
          <CheckCircle2 /> Terima bukti
        </Button>
        <Button
          type="submit"
          form="proof-rejection-form"
          variant="outline"
          loading={pending}
        >
          <XCircle /> Tolak bukti
        </Button>
      </div>
      <form
        id="proof-rejection-form"
        noValidate
        onSubmit={submit}
        className="grid gap-3 sm:grid-cols-2"
      >
        <Controller
          control={form.control}
          name="rejectionCode"
          render={({ field, fieldState }) => (
            <DropdownField
              label="Alasan penolakan"
              options={rejectionOptions}
              value={field.value}
              onValueChange={field.onChange}
              error={fieldState.error?.message}
            />
          )}
        />
        <TextareaField
          label="Catatan (opsional)"
          placeholder="Jelaskan jika memilih alasan lainnya"
          error={form.formState.errors.rejectionNote?.message}
          {...form.register('rejectionNote')}
        />
      </form>
    </ActionPanel>
  )
}
