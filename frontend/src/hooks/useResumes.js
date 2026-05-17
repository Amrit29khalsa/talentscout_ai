import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { resumesAPI } from '../services/api'
import { useUIStore } from '../store/uiStore'

export function useGetResumes(jobId, params = {}) {
  return useQuery({
    queryKey: ['resumes', jobId, params],
    queryFn: async () => {
      const res = await resumesAPI.getByJob(jobId, params)
      return res.data
    },
    enabled: !!jobId,
  })
}

export function useGetResume(id) {
  return useQuery({
    queryKey: ['resume', id],
    queryFn: async () => {
      const res = await resumesAPI.getOne(id)
      return res.data.data
    },
    enabled: !!id,
  })
}

export function useUpdateResumeStatus() {
  const qc = useQueryClient()
  const toast = useUIStore((s) => s.addToast)
  return useMutation({
    mutationFn: ({ id, status }) => resumesAPI.updateStatus(id, status),
    onSuccess: (_, { status }) => {
      qc.invalidateQueries({ queryKey: ['resumes'] })
      const labels = { shortlisted: '✓ Added to shortlist', rejected: 'Candidate rejected', pending: 'Status reset' }
      toast(labels[status] || 'Updated', status === 'shortlisted' ? 'success' : 'info')
    },
    onError: (err) => toast(err.response?.data?.message || 'Failed', 'error'),
  })
}

export function useDeleteResume() {
  const qc = useQueryClient()
  const toast = useUIStore((s) => s.addToast)
  return useMutation({
    mutationFn: (id) => resumesAPI.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['resumes'] })
      toast('Resume deleted', 'info')
    },
    onError: (err) => toast(err.response?.data?.message || 'Failed', 'error'),
  })
}