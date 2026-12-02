import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const ORANGE = '#F58A35';
const INK = '#292B31';
const MUTED = '#858A94';
const BORDER = '#E6E8EB';

const weekDays = [
  { label: 'S', date: 5 },
  { label: 'T', date: 6 },
  { label: 'Q', date: 7 },
  { label: 'Q', date: 8 },
  { label: 'S', date: 9 },
  { label: 'S', date: 10 },
  { label: 'D', date: 11 },
];

const appointments = [
  { time: '09:00', service: 'Revisão completa', client: 'Ana Souza', accent: ORANGE },
  { time: '11:00', service: 'Alinhamento', client: 'João Lima', accent: ORANGE },
  { time: '14:00', service: 'Troca de óleo', client: 'Carlos Silva', accent: ORANGE },
  { time: '16:30', service: 'Freios', client: 'Marta Reis', accent: '#C7CFD9' },
];

export default function AgendaProfissionalScreen() {
  const [selectedDate, setSelectedDate] = useState(8);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right', 'bottom']}>
      <View style={styles.screen}>
        <View style={styles.header}>
          <View style={styles.brandMark}>
            <Text style={styles.brandMarkText}>M</Text>
          </View>
          <Text style={styles.headerTitle}>Agenda</Text>
        </View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}>
          <Text style={styles.monthTitle}>Outubro 2026</Text>
          <View style={styles.calendarRow}>
            {weekDays.map((day) => {
              const selected = day.date === selectedDate;
              return (
                <Pressable
                  key={day.date}
                  accessibilityRole="button"
                  accessibilityLabel={`${day.label}, ${day.date} de outubro`}
                  accessibilityState={{ selected }}
                  onPress={() => setSelectedDate(day.date)}
                  style={[styles.dayCell, selected && styles.selectedDayCell]}>
                  <Text style={[styles.weekday, selected && styles.selectedDayText]}>{day.label}</Text>
                  <Text style={[styles.date, selected && styles.selectedDayText]}>{day.date}</Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.timeline}>
            {selectedDate === 8 ? (
              appointments.map((appointment) => (
                <View key={appointment.time} style={styles.timelineRow}>
                  <Text style={styles.timeLabel}>{appointment.time}</Text>
                  <View style={styles.appointmentCard}>
                    <View style={[styles.appointmentAccent, { backgroundColor: appointment.accent }]} />
                    <View style={styles.appointmentCopy}>
                      <Text style={styles.serviceName}>{appointment.service}</Text>
                      <Text style={styles.clientName}>{appointment.client}</Text>
                    </View>
                  </View>
                </View>
              ))
            ) : (
              <Text style={styles.emptyMessage}>Nenhum agendamento neste dia.</Text>
            )}
          </View>
        </ScrollView>

        <View style={styles.bottomNav}>
          <NavItem icon="📊" label="Painel" onPress={() => router.replace('/painel-profissional')} />
          <NavItem icon="📥" label="Pedidos" onPress={() => router.push('/solicitacoes')} />
          <NavItem icon="📅" label="Agenda" active />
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
    height: 43,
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
  content: { paddingHorizontal: 10, paddingTop: 12, paddingBottom: 12 },
  monthTitle: { color: INK, fontSize: 10, fontWeight: '700', marginBottom: 7 },
  calendarRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 13 },
  dayCell: {
    width: 25,
    height: 37,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  selectedDayCell: { backgroundColor: ORANGE },
  weekday: { color: MUTED, fontSize: 7 },
  date: { color: INK, fontSize: 8, fontWeight: '600' },
  selectedDayText: { color: '#FFFFFF' },
  timeline: { gap: 6 },
  timelineRow: { minHeight: 42, flexDirection: 'row', alignItems: 'center', gap: 7 },
  timeLabel: { width: 31, color: MUTED, fontSize: 7 },
  appointmentCard: {
    flex: 1,
    minHeight: 42,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'stretch',
    overflow: 'hidden',
  },
  appointmentAccent: { width: 3, borderRadius: 2 },
  appointmentCopy: { justifyContent: 'center', paddingHorizontal: 7, gap: 3 },
  serviceName: { color: INK, fontSize: 8, fontWeight: '700' },
  clientName: { color: MUTED, fontSize: 6 },
  emptyMessage: { color: MUTED, fontSize: 10, paddingVertical: 18, textAlign: 'center' },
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
