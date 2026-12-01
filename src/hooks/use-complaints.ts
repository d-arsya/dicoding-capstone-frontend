import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  complaintKeys,
  getComplaintsSummary,
  handleComplaint,
  listActiveComplaints,
  listComplaints,
} from '#/lib/api/complaints'
import type { ListComplaintsParams } from '#/lib/api/complaints'

/** Keluhan aktif untuk layar kasir, diperbarui tiap 15 detik (tanpa realtime baru). */
export function useActiveComplaints(tenantId: string) {
  return useQuery({
    queryKey: complaintKeys.active(tenantId),
    queryFn: listActiveComplaints,
    refetchInterval: 15_000,
    retry: 1,
  })
}

export function useHandleComplaint(tenantId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: handleComplaint,
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: complaintKeys.all(tenantId) }),
  })
}

export function useComplaints(tenantId: string, params: ListComplaintsParams) {
  return useQuery({
    queryKey: complaintKeys.list(tenantId, params),
    queryFn: () => listComplaints(params),
  })
}

export function useComplaintsSummary(tenantId: string) {
  return useQuery({
    queryKey: complaintKeys.summary(tenantId),
    queryFn: getComplaintsSummary,
  })
}
