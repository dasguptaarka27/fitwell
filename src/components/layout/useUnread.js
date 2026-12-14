import { api } from '../../api';
import { useQuery } from '../../lib/hooks';

/** Unread message count for the signed-in user (live). */
export function useUnread(enabled = true) {
  const q = useQuery(() => api.inbox.unreadCount(), [], { enabled });
  return q.data || 0;
}
