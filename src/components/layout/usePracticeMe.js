import { api } from '../../api';
import { useQuery } from '../../lib/hooks';

/** The signed-in practitioner's practice (live). Returns undefined while loading. */
export function usePracticeMe(enabled = true) {
  const q = useQuery(() => api.practice.me(), [], { enabled });
  return q.data;
}
