import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useDI } from '@/src/core/di/DIProvider';
import { TOKENS } from '@/src/core/di/tokens';
import { colors } from '@/src/core/theme/colors';
import { useAuth } from '@/src/features/auth/AuthContext';
import { DirectMessage } from '@/src/features/social/domain/models';
import { SocialRepository } from '@/src/features/social/data/SocialRepository';
import { RootStackParamList } from '@/src/navigation/types';
import { CircleIconButton } from '@/src/ui/components';

type Props = NativeStackScreenProps<RootStackParamList, 'DirectChat'>;

export default function DirectChatScreen({ navigation, route }: Props) {
  const { recipientId, recipientName } = route.params;
  const { user } = useAuth();
  const di = useDI();
  const repo = useMemo(
    () => di.resolve<SocialRepository>(TOKENS.SocialRepo),
    [di],
  );

  const [messages, setMessages] = useState<DirectMessage[]>([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);

  const loadMessages = useCallback(async () => {
    try {
      const msgs = await repo.getDirectMessages(recipientId);
      setMessages(msgs);
    } catch {
      // ignore
    }
  }, [recipientId, repo]);

  useEffect(() => {
    loadMessages();
  }, [loadMessages]);

  const handleSend = async () => {
    if (!text.trim() || sending) return;
    setSending(true);
    try {
      const sent = await repo.sendDirectMessage(recipientId, text.trim());
      setMessages((curr) => [...curr, sent]);
      setText('');
    } catch {
      // ignore
    } finally {
      setSending(false);
    }
  };

  const myId = user?.userId || user?.id || 'me';

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Header */}
        <View style={styles.header}>
          <CircleIconButton icon="arrow-left" onPress={() => navigation.goBack()} />
          <View style={styles.headerInfo}>
            <Text style={styles.partnerName}>{recipientName}</Text>
            <Text style={styles.statusText}>En línea</Text>
          </View>
          <View style={{ width: 40 }} />
        </View>

        {/* Messages List */}
        <FlatList
          data={messages}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => {
            const isMe = item.senderId === myId;
            return (
              <View
                style={[
                  styles.bubbleContainer,
                  isMe ? styles.bubbleMeContainer : styles.bubbleOtherContainer,
                ]}
              >
                <View
                  style={[
                    styles.bubble,
                    isMe ? styles.bubbleMe : styles.bubbleOther,
                  ]}
                >
                  <Text
                    style={[
                      styles.bubbleText,
                      isMe ? styles.bubbleMeText : styles.bubbleOtherText,
                    ]}
                  >
                    {item.text}
                  </Text>
                  <Text
                    style={[
                      styles.timeText,
                      isMe ? styles.timeMeText : styles.timeOtherText,
                    ]}
                  >
                    {item.sentAt.toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </Text>
                </View>
              </View>
            );
          }}
        />

        {/* Bottom Input */}
        <View style={styles.inputBar}>
          <TextInput
            placeholder="Escribe un mensaje..."
            placeholderTextColor={colors.subtle}
            value={text}
            onChangeText={setText}
            style={styles.textInput}
            multiline
          />
          <Pressable
            style={[
              styles.sendBtn,
              !text.trim() && { backgroundColor: colors.disabled },
            ]}
            onPress={handleSend}
            disabled={!text.trim() || sending}
          >
            <MaterialCommunityIcons name="send" size={18} color={colors.white} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.cream,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.cream,
  },
  headerInfo: {
    alignItems: 'center',
  },
  partnerName: {
    fontSize: 15.5,
    fontWeight: '800',
    color: colors.text,
  },
  statusText: {
    fontSize: 11,
    color: '#4CAF50',
    fontWeight: '700',
    marginTop: 2,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  bubbleContainer: {
    flexDirection: 'row',
    marginVertical: 4,
  },
  bubbleMeContainer: {
    justifyContent: 'flex-end',
  },
  bubbleOtherContainer: {
    justifyContent: 'flex-start',
  },
  bubble: {
    maxWidth: '78%',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 18,
  },
  bubbleMe: {
    backgroundColor: colors.primary,
    borderBottomRightRadius: 4,
  },
  bubbleOther: {
    backgroundColor: colors.white,
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  bubbleText: {
    fontSize: 14,
    lineHeight: 19,
  },
  bubbleMeText: {
    color: colors.white,
  },
  bubbleOtherText: {
    color: colors.text,
  },
  timeText: {
    fontSize: 10,
    marginTop: 4,
    alignSelf: 'flex-end',
  },
  timeMeText: {
    color: 'rgba(255, 255, 255, 0.7)',
  },
  timeOtherText: {
    color: colors.muted,
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: 10,
  },
  textInput: {
    flex: 1,
    backgroundColor: colors.chipBg,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 13.5,
    color: colors.text,
    maxHeight: 90,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
