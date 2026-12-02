import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const ORANGE = '#F58A35';
const INK = '#292B31';
const MUTED = '#858A94';
const BORDER = '#E6E8EB';

const metrics = [
  { value: '6', label: 'Hoje' },
  { value: '3', label: 'Pendentes' },
  { value: '4.8', label: 'Avaliação' },
  { value: 'R$ 3.120', label: 'Receita do mês' },
];

const week = [
  { day: 'S', height: 30 },
  { day: 'T', height: 45 },
  { day: 'Q', height: 35 },
  { day: 'Q', height: 56 },
  { day: 'S', height: 41 },
  { day: 'S', height: 20 },
  { day: 'D', height: 36 },
];

export default function PainelProfissionalScreen() {
  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right', 'bottom']}>
      <View style={styles.screen}>
        <View style={styles.header}>
          <View style={styles.brandMark}>
            <Text style={styles.brandMarkText}>M</Text>
          </View>
          <Text style={styles.headerTitle}>Painel</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Abrir notificações"
            onPress={() => router.push('/notificacoes')}
            hitSlop={10}
            style={({ pressed }) => [styles.bellButton, pressed && styles.pressed]}>
            <Text style={styles.bell}>🔔</Text>
          </Pressable>
        </View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}>
          <View style={styles.metricsGrid}>
            {metrics.map((metric) => (
              <View key={metric.label} style={styles.metricCard}>
                <Text style={styles.metricValue}>{metric.value}</Text>
                <Text style={styles.metricLabel}>{metric.label}</Text>
              </View>
            ))}
          </View>

          <Text style={styles.sectionTitle}>Agendamentos da semana</Text>
          <View style={styles.chartCard}>
            <View style={styles.chart}>
              {week.map((item, index) => (
                <View key={`${item.day}-${index}`} style={styles.chartColumn}>
                  <View style={[styles.bar, { height: item.height }]} />
                  <Text style={styles.dayLabel}>{item.day}</Text>
                </View>
              ))}
            </View>
          </View>

          <View style={styles.nextAppointmentCard}>
            <Text style={styles.nextLabel}>Próximo cliente</Text>
            <Text style={styles.nextTitle}>Carlos Silva · Troca de óleo</Text>
            <Text style={styles.nextTime}>Hoje, 14:00</Text>
          </View>
        </ScrollView>

        <View style={styles.bottomNav}>
          <NavItem icon="📊" label="Painel" active />
          <NavItem icon="📥" label="Pedidos" onPress={() => router.push('/solicitacoes')} />
          <NavItem icon="📅" label="Agenda" onPress={() => router.push('/agenda-profissional')} />
          <NavItem icon="⭐" label="Avaliações" onPress={() => router.push('/avaliacoes-profissional')} />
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
  headerTitle: { color: INK, fontSize: 12, fontWeight: '700', flex: 1 },
  bellButton: { padding: 3 },
  bell: { fontSize: 12 },
  scrollView: { flex: 1 },
  content: { paddingHorizontal: 10, paddingTop: 11, paddingBottom: 12 },
  metricsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
  metricCard: {
    width: '49%',
    height: 45,
    flexGrow: 1,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  metricValue: { color: ORANGE, fontSize: 13, lineHeight: 16, fontWeight: '700' },
  metricLabel: { color: MUTED, fontSize: 7, marginTop: 1 },
  sectionTitle: { color: INK, fontSize: 9, fontWeight: '700', marginTop: 10, marginBottom: 6 },
  chartCard: {
    height: 95,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingTop: 8,
    paddingBottom: 5,
  },
  chart: { flex: 1, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-around' },
  chartColumn: { flex: 1, height: '100%', alignItems: 'center', justifyContent: 'flex-end', gap: 3 },
  bar: { width: 13, maxHeight: '78%', borderRadius: 4, backgroundColor: ORANGE },
  dayLabel: { color: MUTED, fontSize: 6, height: 8 },
  nextAppointmentCard: {
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 8,
    marginTop: 8,
    paddingHorizontal: 8,
    paddingVertical: 7,
    gap: 3,
  },
  nextLabel: { color: MUTED, fontSize: 7 },
  nextTitle: { color: INK, fontSize: 8, fontWeight: '700' },
  nextTime: { color: MUTED, fontSize: 7 },
  pressed: { opacity: 0.7 },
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
