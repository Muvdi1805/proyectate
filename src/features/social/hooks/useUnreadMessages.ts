import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useMemo, useState } from 'react';

import { useDI } from '@/src/core/di/DIProvider';
import { TOKENS } from '@/src/core/di/tokens';
import { SocialRepository } from '@/src/features/social/data/SocialRepository';

export function useUnreadMessages() {
  const di = useDI();
  const repo = useMemo(
    () => di.resolve<SocialRepository>(TOKENS.SocialRepo),
    [di],
  );
  const [hasUnreadMessages, setHasUnreadMessages] = useState(false);

  const check = useCallback(async () => {
    try {
      const convs = await repo.getDirectConversations();
      setHasUnreadMessages(convs.some((c) => c.unreadCount > 0));
    } catch {
      setHasUnreadMessages(false);
    }
  }, [repo]);

  useFocusEffect(
    useCallback(() => {
      check();
    }, [check]),
  );

  return { hasUnreadMessages, check };
}
