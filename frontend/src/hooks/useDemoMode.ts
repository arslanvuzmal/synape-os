import { useQuery } from '@tanstack/react-query';

// VirtualizedDataTable and ExecuteJobModal write to this cache entry
// whenever they fall back to seeded/simulated data because the real
// backend is unreachable. This just reads (and stays subscribed to) it.
export function useDemoMode(): boolean {
  const { data } = useQuery<boolean>({
    queryKey: ['demo-mode'],
    enabled: false,
    queryFn: async () => {
      throw new Error('useDemoMode reads a cache flag set elsewhere; it never fetches itself.');
    },
  });
  return data === true;
}
