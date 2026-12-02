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

const ORANGE = '#F58A35';
const INK = '#24262B';
const MUTED = '#8A8D93';
const BORDER = '#E9EAED';
const TAGS = ['Pontualidade', 'Preço justo', 'Qualidade'];

export default function AvaliarServicoScreen() {
  const [rating, setRating] = useState(0);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [comment, setComment] = useState('');
  const [submitted, setSubmitted] = useState(false);

  function toggleTag(tag: string) {
    setSelectedTags((current) =>
      current.includes(tag) ? current.filter((item) => item !== tag) : [...current, tag],
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <KeyboardAvoidingView
        style={styles.keyboardAvoiding}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Voltar"
            onPress={() => router.back()}
            hitSlop={12}
            style={styles.backButton}>
            <Text style={styles.backArrow}>‹</Text>
          </Pressable>
          <Text style={styles.headerTitle}>Avaliar serviço</Text>
          <View style={styles.headerSpacer} />
        </View>

        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          {submitted ? (
            <View style={styles.successCard}>
              <Text style={styles.successIcon}>✓</Text>
              <Text style={styles.successTitle}>Obrigado pela avaliação!</Text>
              <Text style={styles.successMessage}>
                Sua opinião ajuda outras pessoas a escolherem uma oficina.
              </Text>
              <Pressable style={styles.primaryButton} onPress={() => router.back()}>
                <Text style={styles.primaryButtonText}>Concluir</Text>
              </Pressable>
            </View>
          ) : (
            <>
              <View style={styles.serviceCard}>
                <View style={styles.serviceIcon}>
                  <Text style={styles.serviceIconText}>M</Text>
                </View>
                <View style={styles.serviceInfo}>
                  <Text style={styles.serviceTitle}>Troca de óleo</Text>
                  <Text style={styles.serviceSubtitle}>Auto Center Premium · 08/10</Text>
                </View>
                <View style={styles.completedBadge}>
                  <Text style={styles.completedText}>Concluído</Text>
                </View>
              </View>

              <View style={styles.ratingSection}>
                <Text style={styles.question}>Como foi o atendimento?</Text>
                <View style={styles.stars}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Pressable
                      key={star}
                      accessibilityRole="button"
                      accessibilityLabel={`${star} ${star === 1 ? 'estrela' : 'estrelas'}`}
                      accessibilityState={{ selected: rating === star }}
                      onPress={() => setRating(star)}
                      hitSlop={5}>
                      <Text style={[styles.star, star <= rating && styles.selectedStar]}>
                        ★
                      </Text>
                    </Pressable>
                  ))}
                </View>
                <Text style={styles.ratingLabel}>
                  {rating === 0
                    ? 'Toque nas estrelas para avaliar'
                    : ['Muito ruim', 'Ruim', 'Regular', 'Bom', 'Excelente'][rating - 1]}
                </Text>
              </View>

              <View style={styles.commentSection}>
                <Text style={styles.sectionLabel}>Conte como foi sua experiência</Text>
                <TextInput
                  accessibilityLabel="Comentário sobre o serviço"
                  value={comment}
                  onChangeText={setComment}
                  placeholder="Escreva um comentário (opcional)..."
                  placeholderTextColor="#A6A8AD"
                  multiline
                  textAlignVertical="top"
                  maxLength={500}
                  style={styles.commentInput}
                />
              </View>

              <View style={styles.tagsSection}>
                <Text style={styles.sectionLabel}>O que se destacou?</Text>
                <View style={styles.tags}>
                  {TAGS.map((tag) => {
                    const selected = selectedTags.includes(tag);
                    return (
                      <Pressable
                        key={tag}
                        accessibilityRole="button"
                        accessibilityState={{ selected }}
                        onPress={() => toggleTag(tag)}
                        style={[styles.tag, selected && styles.selectedTag]}>
                        <Text style={[styles.tagText, selected && styles.selectedTagText]}>
                          {tag}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <Pressable
                accessibilityRole="button"
                disabled={rating === 0}
                onPress={() => setSubmitted(true)}
                style={[styles.primaryButton, rating === 0 && styles.disabledButton]}>
                <Text style={styles.primaryButtonText}>Enviar avaliação</Text>
              </Pressable>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#FFFFFF' },
  keyboardAvoiding: { flex: 1 },
  header: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    borderBottomWidth: 1,
    borderBottomColor: '#F4F4F5',
  },
  backButton: { width: 34, height: 40, justifyContent: 'center' },
  backArrow: { color: INK, fontSize: 32, lineHeight: 36 },
  headerTitle: { color: INK, fontSize: 16, fontWeight: '600' },
  headerSpacer: { width: 34 },
  content: { flexGrow: 1, paddingHorizontal: 18, paddingTop: 20, paddingBottom: 28 },
  serviceCard: {
    minHeight: 76,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 12,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  serviceIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#24262B',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  serviceIconText: { color: ORANGE, fontSize: 16, fontWeight: '800' },
  serviceInfo: { flex: 1, gap: 4 },
  serviceTitle: { color: INK, fontSize: 13, fontWeight: '600' },
  serviceSubtitle: { color: MUTED, fontSize: 10 },
  completedBadge: { backgroundColor: '#E4F5E9', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 4 },
  completedText: { color: '#3C9960', fontSize: 9, fontWeight: '600' },
  ratingSection: { alignItems: 'center', paddingTop: 34, paddingBottom: 27 },
  question: { color: INK, fontSize: 15, fontWeight: '600', marginBottom: 12 },
  stars: { flexDirection: 'row', gap: 7 },
  star: { color: '#D7D8DC', fontSize: 34, lineHeight: 40 },
  selectedStar: { color: ORANGE },
  ratingLabel: { color: ORANGE, fontSize: 11, marginTop: 6 },
  commentSection: { gap: 9 },
  sectionLabel: { color: INK, fontSize: 12, fontWeight: '500' },
  commentInput: {
    minHeight: 96,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 10,
    padding: 12,
    color: INK,
    fontSize: 12,
  },
  tagsSection: { marginTop: 22, gap: 10 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tag: { borderRadius: 15, paddingHorizontal: 11, paddingVertical: 7, backgroundColor: '#FFF0E4' },
  selectedTag: { backgroundColor: ORANGE },
  tagText: { color: '#B96322', fontSize: 10 },
  selectedTagText: { color: '#FFFFFF', fontWeight: '600' },
  primaryButton: {
    minHeight: 46,
    marginTop: 'auto',
    backgroundColor: ORANGE,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabledButton: { opacity: 0.55 },
  primaryButtonText: { color: '#FFFFFF', fontSize: 13, fontWeight: '600' },
  successCard: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  successIcon: {
    color: '#FFFFFF',
    backgroundColor: '#55AE72',
    width: 54,
    height: 54,
    borderRadius: 27,
    textAlign: 'center',
    textAlignVertical: 'center',
    overflow: 'hidden',
    fontSize: 28,
    marginBottom: 16,
  },
  successTitle: { color: INK, fontSize: 19, fontWeight: '700', textAlign: 'center' },
  successMessage: { color: MUTED, fontSize: 13, lineHeight: 20, textAlign: 'center', marginTop: 9, marginBottom: 26 },
});
