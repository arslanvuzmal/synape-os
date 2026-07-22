import { useQuery } from '@tanstack/react-query';

export function useApiHealth() {
  const { data } = useQuery({
    queryKey: ['api-health'],
    queryFn: async () => {
      const res = await fetch('/api/v1/tasks?limit=1');
      if (!res.ok) throw new Error(`API returned ${res.status}`);
      return true;
    },
    retry: false,
    refetchInterval: 15000,
  });
  return data === true;
}
