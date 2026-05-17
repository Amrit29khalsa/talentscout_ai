import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { jobsAPI } from '../services/api'
import { useUIStore } from '../store/uiStore'

export function useGetJobs(params = {}) {
  return useQuery({
    queryKey: ['jobs', params],
    queryFn: async () => {
      const res = await jobsAPI.getAll(params)
      return res.data
    },
  })
}

export function useGetJob(id) {
  return useQuery({
    queryKey: ['job', id],
    queryFn: async () => {
      const res = await jobsAPI.getOne(id)
      return res.data.data
    },
    enabled: !!id,
  })
}

export function useCreateJob() {
  const qc = useQueryClient()
  const toast = useUIStore((s) => s.addToast)
  return useMutation({
    mutationFn: (data) => jobsAPI.create(data),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['jobs'] })
      toast(`Job "${res.data.data.title}" created!`, 'success')
    },
    onError: (err) => toast(err.response?.data?.message || 'Failed to create job', 'error'),
  })
}

export function useUpdateJob() {
  const qc = useQueryClient()
  const toast = useUIStore((s) => s.addToast)
  return useMutation({
    mutationFn: ({ id, data }) => jobsAPI.update(id, data),
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: ['jobs'] })
      qc.invalidateQueries({ queryKey: ['job', id] })
      toast('Job updated', 'success')
    },
    onError: (err) => toast(err.response?.data?.message || 'Failed to update', 'error'),
  })
}

export function useDeleteJob() {
  const qc = useQueryClient()
  const toast = useUIStore((s) => s.addToast)
  return useMutation({
    mutationFn: (id) => jobsAPI.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['jobs'] })
      toast('Job closed', 'info')
    },
    onError: (err) => toast(err.response?.data?.message || 'Failed', 'error'),
  })
}

export function useDuplicateJob() {
  const qc = useQueryClient()
  const toast = useUIStore((s) => s.addToast)
  return useMutation({
    mutationFn: (id) => jobsAPI.duplicate(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['jobs'] })
      toast('Job duplicated as draft', 'success')
    },
    onError: (err) => toast(err.response?.data?.message || 'Failed', 'error'),
  })
}