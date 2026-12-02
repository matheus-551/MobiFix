import { router } from 'expo-router';
import { useState } from 'react';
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
const INK = '#292B31';
const MUTED = '#8A8D93';
const BORDER = '#E4E5E8';

export default function RecuperarSenhaScreen() {
  const [email, setEmail] = useState('');
  const [feedback, setFeedback] = useState('');
  const [hasError, setHasError] = useState(false);

  function returnToPreviousScreen() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/painel-profissional');
    }
  }

  function sendRecoveryLink() {
    const normalizedEmail = email.trim();
    const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail);

    if (!validEmail) {
      setHasError(true);
      setFeedback('Digite um e-mail válido.');
      return;
    }

    setHasError(false);
    setFeedback('O envio do link será ativado na etapa de autenticação.');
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
              onPress={returnToPreviousScreen}
              hitSlop={10}
              style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}>
              <Text style={styles.backArrow}>‹</Text>
            </Pressable>
            <Text style={styles.headerTitle}>Recuperar senha</Text>
          </View>

          <ScrollView
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            <View style={styles.lockCircle}>
              <Text style={styles.lockIcon}>🔒</Text>
            </View>

            <Text style={styles.title}>Esqueceu a senha?</Text>
            <Text style={styles.description}>
              Digite o e-mail da sua conta. Enviaremos um link para você criar uma nova senha.
            </Text>

            <View style={[styles.inputWrap, hasError && styles.inputError]}>
              <Text style={styles.inputLabel}>E-mail</Text>
              <TextInput
                accessibilityLabel="E-mail da conta"
                value={email}
                onChangeText={(value) => {
                  setEmail(value);
                  setFeedback('');
                  setHasError(false);
                }}
                placeholder="carlos@email.com"
                placeholderTextColor="#A4A6AB"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="send"
                onSubmitEditing={sendRecoveryLink}
                style={styles.input}
              />
            </View>

            {feedback ? (
              <Text style={[styles.feedback, hasError && styles.errorText]}>{feedback}</Text>
            ) : null}

            <Pressable
              accessibilityRole="button"
              onPress={sendRecoveryLink}
              style={({ pressed }) => [styles.submitButton, pressed && styles.pressed]}>
              <Text style={styles.submitText}>Enviar link</Text>
            </Pressable>

            <View style={styles.loginPrompt}>
              <Text style={styles.promptText}>Lembrou da senha? </Text>
              <Pressable accessibilityRole="button" onPress={returnToPreviousScreen}>
                <Text style={styles.loginLink}>Voltar ao login</Text>
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#FFFFFF' },
  keyboardAvoiding: { flex: 1 },
  screen: { flex: 1, width: '100%', maxWidth: 460, alignSelf: 'center', backgroundColor: '#FFFFFF' },
  header: {
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 13,
    borderBottomWidth: 1,
    borderBottomColor: '#EBECEF',
  },
  backButton: { width: 24, height: 36, justifyContent: 'center' },
  backArrow: { color: ORANGE, fontSize: 28, lineHeight: 32 },
  headerTitle: { color: INK, fontSize: 14, fontWeight: '700', marginLeft: 3 },
  content: { flexGrow: 1, paddingHorizontal: 18, paddingTop: 26, paddingBottom: 24 },
  lockCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FFE9D8',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 11,
  },
  lockIcon: { fontSize: 20 },
  title: { color: INK, fontSize: 18, fontWeight: '700' },
  description: { color: MUTED, fontSize: 11, lineHeight: 16, marginTop: 7 },
  inputWrap: {
    height: 54,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 9,
    paddingHorizontal: 12,
    justifyContent: 'center',
    marginTop: 15,
  },
  inputError: { borderColor: '#D94B4B' },
  inputLabel: { color: MUTED, fontSize: 9, marginBottom: 1 },
  input: { color: INK, fontSize: 12, padding: 0, height: 18 },
  feedback: { color: MUTED, fontSize: 10, marginTop: 6 },
  errorText: { color: '#D94B4B' },
  submitButton: {
    height: 42,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: ORANGE,
    marginTop: 10,
  },
  submitText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  loginPrompt: { flexDirection: 'row', justifyContent: 'center', marginTop: 13 },
  promptText: { color: MUTED, fontSize: 10 },
  loginLink: { color: ORANGE, fontSize: 10, fontWeight: '600' },
  pressed: { opacity: 0.72 },
});
