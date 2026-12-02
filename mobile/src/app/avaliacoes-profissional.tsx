import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const ORANGE = '#F58A35';
const INK = '#292B31';
const MUTED = '#858A94';
const BORDER = '#E6E8EB';

const distribution = [
  { stars: 5, fill: '100%' as const },
  { stars: 4, fill: '40%' as const },
  { stars: 3, fill: '10%' as const },
  { stars: 2, fill: '5%' as const },
  { stars: 1, fill: '3%' as const },
];

const reviews = [
  { name: 'Carlos Silva', initials: 'C', comment: 'Atendimento rápido e preço justo.' },
  { name: 'Ana Souza', initials: 'A', comment: 'Serviço de qualidade, recomendo!' },
];

export default function AvaliacoesProfissionalScreen() {
  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right', 'bottom']}>
      <View style={styles.screen}>
        <View style={styles.header}>
          <View style={styles.brandMark}>
            <Text style={styles.brandMarkText}>M</Text>
          </View>
          <Text style={styles.headerTitle}>Avaliações</Text>
        </View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}>
          <View style={styles.summaryCard}>
            <View style={styles.overallRating}>
              <Text style={styles.ratingValue}>4.8</Text>
              <Text style={styles.overallStars}>★★★★★</Text>
              <Text style={styles.reviewCount}>124 avaliações</Text>
            </View>

            <View style={styles.distribution}>
              {distribution.map(({ stars, fill }) => (
                <View key={stars} style={styles.distributionRow}>
                  <Text style={styles.distributionLabel}>{stars}★</Text>
                  <View style={styles.track}>
                    <View style={[styles.fill, { width: fill }]} />
                  </View>
                </View>
              ))}
            </View>
          </View>

          <View style={styles.reviewList}>
            {reviews.map((review) => (
              <View key={review.name} style={styles.reviewCard}>
                <View style={styles.reviewTopRow}>
                  <View style={styles.avatar}>
                    <Text style={styles.avatarInitial}>{review.initials}</Text>
                  </View>
                  <Text style={styles.reviewerName}>{review.name}</Text>
                  <Text accessibilityLabel="5 de 5 estrelas" style={styles.reviewStars}>
                    ★★★★★
                  </Text>
                </View>
                <Text style={styles.comment}>{review.comment}</Text>
              </View>
            ))}
          </View>
        </ScrollView>

        <View style={styles.bottomNav}>
          <NavItem icon="📊" label="Painel" onPress={() => router.replace('/painel-profissional')} />
          <NavItem icon="📥" label="Pedidos" onPress={() => router.push('/solicitacoes')} />
          <NavItem icon="📅" label="Agenda" onPress={() => router.push('/agenda-profissional')} />
          <NavItem icon="⭐" label="Avaliações" active />
        </View>
      </View>
    </SafeAreaView>
  );
}

function NavItem({
  icon,
  label,
  active = false,
  onPress,
}: {
  icon: string;
  label: string;
  active?: boolean;
  onPress?: () => void;
}) {
  const content = (
    <>
      <Text style={styles.navIcon}>{icon}</Text>
      <Text style={[styles.navLabel, active && styles.activeNavLabel]}>{label}</Text>
    </>
  );

  if (!onPress) return <View style={styles.navItem}>{content}</View>;

  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.navItem}>
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#FFFFFF' },
  screen: { flex: 1, width: '100%', maxWidth: 460, alignSelf: 'center', backgroundColor: '#FFFFFF' },
  header: {
    height: 42,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#EBECEF',
  },
  brandMark: {
    width: 17,
    height: 17,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#24262B',
  },
  brandMarkText: { color: ORANGE, fontSize: 8, fontWeight: '800' },
  headerTitle: { color: INK, fontSize: 12, fontWeight: '700' },
  scrollView: { flex: 1 },
  content: { paddingHorizontal: 12, paddingTop: 12, paddingBottom: 14 },
  summaryCard: {
    minHeight: 105,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 9,
    paddingHorizontal: 9,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  overallRating: { width: '42%', alignItems: 'flex-start', paddingLeft: 3 },
  ratingValue: { color: ORANGE, fontSize: 27, lineHeight: 30, fontWeight: '700' },
  overallStars: { color: ORANGE, fontSize: 11, letterSpacing: 1, marginTop: 1 },
  reviewCount: { color: MUTED, fontSize: 7, marginTop: 5 },
  distribution: { flex: 1, gap: 5 },
  distributionRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  distributionLabel: { width: 17, color: MUTED, fontSize: 7, textAlign: 'right' },
  track: { flex: 1, height: 5, borderRadius: 3, backgroundColor: '#E3E6EA', overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 3, backgroundColor: ORANGE },
  reviewList: { gap: 7, marginTop: 8 },
  reviewCard: {
    minHeight: 61,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 9,
    paddingHorizontal: 8,
    paddingVertical: 7,
    justifyContent: 'center',
    gap: 6,
  },
  reviewTopRow: { flexDirection: 'row', alignItems: 'center' },
  avatar: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#E9ECF0',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 6,
  },
  avatarInitial: { color: '#7D8592', fontSize: 9, fontWeight: '600' },
  reviewerName: { color: INK, fontSize: 9, fontWeight: '700', flex: 1 },
  reviewStars: { color: ORANGE, fontSize: 9, letterSpacing: 1 },
  comment: { color: MUTED, fontSize: 8, lineHeight: 12 },
  bottomNav: {
    height: 46,
    borderTopWidth: 1,
    borderTopColor: '#E7E8EB',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: '#FFFFFF',
  },
  navItem: { minWidth: 50, alignItems: 'center', justifyContent: 'center', gap: 1 },
  navIcon: { fontSize: 11, height: 14 },
  navLabel: { color: MUTED, fontSize: 6 },
  activeNavLabel: { color: ORANGE, fontWeight: '700' },
});
