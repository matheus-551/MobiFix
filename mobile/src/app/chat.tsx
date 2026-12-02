import { router } from 'expo-router';
import { useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const ORANGE = '#F58220';
const INK = '#25272B';
const MUTED = '#7E8289';

type ChatMessage = { id: number; sender: 'shop' | 'customer'; text: string };

const initialMessages: ChatMessage[] = [
  { id: 1, sender: 'shop', text: 'Olá, Carlos! Recebemos seu agendamento de troca de óleo.' },
  { id: 2, sender: 'customer', text: 'Oi! O óleo precisa ser sintético. Vocês têm?' },
  { id: 3, sender: 'shop', text: 'Temos sim. O sintético 5W30 fica R$ 60 a mais.' },
  { id: 4, sender: 'customer', text: 'Perfeito, pode usar esse.' },
  { id: 5, sender: 'shop', text: 'Combinado! Te esperamos amanhã às 09:00.' },
];

export default function ChatScreen() {
  const [messages, setMessages] = useState(initialMessages);
  const [draft, setDraft] = useState('');
  const scrollRef = useRef<ScrollView>(null);

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace('/notificacoes');
  }

  function sendMessage() {
    const text = draft.trim();
    if (!text) return;

    setMessages((current) => [...current, { id: Date.now(), sender: 'customer', text }]);
    setDraft('');
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.keyboardAvoiding}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.screen}>
          <View style={styles.header}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Voltar"
              onPress={goBack}
              hitSlop={10}
              style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}>
              <Text style={styles.backArrow}>‹</Text>
            </Pressable>
            <View style={styles.shopIcon}>
              <Text style={styles.toolIcon}>🔧</Text>
            </View>
            <View style={styles.headerCopy}>
              <Text style={styles.shopName}>Auto Center Premium</Text>
              <Text style={styles.onlineStatus}>Online agora</Text>
            </View>
          </View>

          <ScrollView
            ref={scrollRef}
            style={styles.messageScroll}
            contentContainerStyle={styles.messageList}
            keyboardShouldPersistTaps="handled"
            onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
            showsVerticalScrollIndicator={false}>
            {messages.map((message) => {
              const fromCustomer = message.sender === 'customer';
              return (
                <View
                  key={message.id}
                  style={[styles.messageRow, fromCustomer && styles.customerRow]}>
                  <View style={[styles.bubble, fromCustomer ? styles.customerBubble : styles.shopBubble]}>
                    <Text style={[styles.messageText, fromCustomer && styles.customerMessageText]}>
                      {message.text}
                    </Text>
                  </View>
                </View>
              );
            })}
          </ScrollView>

          <View style={styles.composer}>
            <TextInput
              accessibilityLabel="Escreva uma mensagem"
              value={draft}
              onChangeText={setDraft}
              placeholder="Escreva uma mensagem"
              placeholderTextColor="#A1A3A7"
              style={styles.messageInput}
              returnKeyType="send"
              onSubmitEditing={sendMessage}
              blurOnSubmit={false}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Enviar mensagem"
              disabled={!draft.trim()}
              onPress={sendMessage}
              style={({ pressed }) => [
                styles.sendButton,
                !draft.trim() && styles.disabledSendButton,
                pressed && styles.pressed,
              ]}>
              <Text style={styles.sendIcon}>➤</Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#FFFFFF' },
  keyboardAvoiding: { flex: 1 },
  screen: { flex: 1, width: '100%', maxWidth: 460, alignSelf: 'center', backgroundColor: '#FCFCFC' },
  header: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#E9EAEC',
    backgroundColor: '#FFFFFF',
  },
  backButton: { width: 24, height: 40, justifyContent: 'center' },
  backArrow: { color: ORANGE, fontSize: 30, lineHeight: 34 },
  shopIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#FFE8D6',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 9,
  },
  toolIcon: { fontSize: 16 },
  headerCopy: { justifyContent: 'center', gap: 2 },
  shopName: { color: INK, fontSize: 14, fontWeight: '700' },
  onlineStatus: { color: '#38A561', fontSize: 10 },
  messageScroll: { flex: 1 },
  messageList: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 14, gap: 10 },
  messageRow: { width: '100%', alignItems: 'flex-start' },
  customerRow: { alignItems: 'flex-end' },
  bubble: { maxWidth: '82%', borderRadius: 14, paddingHorizontal: 11, paddingVertical: 9 },
  shopBubble: { backgroundColor: '#F0F0F0', borderTopLeftRadius: 5 },
  customerBubble: { backgroundColor: ORANGE, borderTopRightRadius: 5 },
  messageText: { color: '#34363A', fontSize: 12, lineHeight: 17 },
  customerMessageText: { color: '#FFFFFF' },
  composer: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: '#E9EAEC',
    backgroundColor: '#FFFFFF',
  },
  messageInput: {
    flex: 1,
    height: 42,
    borderWidth: 1,
    borderColor: '#DFE1E4',
    borderRadius: 22,
    paddingHorizontal: 14,
    color: INK,
    fontSize: 12,
  },
  sendButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: ORANGE,
  },
  disabledSendButton: { opacity: 0.55 },
  sendIcon: { color: '#FFFFFF', fontSize: 17, marginLeft: 2 },
  pressed: { opacity: 0.72 },
});
