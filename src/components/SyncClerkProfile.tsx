import { useAuth, useUser } from '@clerk/clerk-react';
import { useEffect, useRef } from 'react';

/** Upserts MongoDB user profile from Clerk (username, email). Optional pfp base64 can be added later. */
export function SyncClerkProfile() {
  const { user, isLoaded } = useUser();
  const { getToken } = useAuth();
  const lastSyncedId = useRef<string | null>(null);

  useEffect(() => {
    if (!isLoaded || !user) return;
    if (lastSyncedId.current === user.id) return;
    lastSyncedId.current = user.id;

    (async () => {
      const token = await getToken();
      if (!token) return;
      try {
        await fetch('/api/me', {
          method: 'PUT',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            username: user.username ?? user.firstName ?? user.fullName ?? '',
            email: user.primaryEmailAddress?.emailAddress ?? '',
          }),
        });
      } catch (e) {
        console.error('Profile sync failed', e);
      }
    })();
  }, [isLoaded, user, getToken]);

  return null;
}
