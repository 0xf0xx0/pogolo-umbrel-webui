import {useQuery} from '@tanstack/react-query'

import {api} from '@/lib/api'

import type {ConnectionDetails} from '#types'

export function useConnectionDetails() {
	return useQuery({
		queryKey: ['connect', 'details'],
		queryFn: () => api<ConnectionDetails>('/connect/details'),
		refetchInterval: 10_000,
	})
}
