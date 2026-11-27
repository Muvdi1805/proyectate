import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useMemo, useState } from 'react';

import { useDI } from '@/src/core/di/DIProvider';
import { TOKENS } from '@/src/core/di/tokens';
import { SocialRepository } from '@/src/features/social/data/SocialRepository';

export function useUnreadNotifications() {
  const di = useDI();
  const repo = useMemo(
    () => di.resolve<SocialRepository>(TOKENS.SocialRepo),
    [di],
  );
  const [hasUnread, setHasUnread] = useState(false);

  const check = useCallback(async () => {
    try {
      const notices = await repo.getNotifications();
      setHasUnread(notices.some((n) => !n.isRead));
    } catch {
      setHasUnread(false);
    }
  }, [repo]);

  useFocusEffect(
    useCallback(() => {
      check();
    }, [check]),
  );

  return { hasUnread, check };
}
