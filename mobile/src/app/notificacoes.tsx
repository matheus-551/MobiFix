import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const ORANGE = '#F58A35';
const INK = '#292B31';
const MUTED = '#81858D';
const BORDER = '#E5E7EB';

const notifications = [
  {
    title: 'Agendamento confirmado',
    message: 'Auto Center Premium confirmou sua troca de óleo',
    time: '2 h',
    unread: true,
    opensBooking: true,
  },
  {
    title: 'Lembrete de serviço',
    message: 'Seu serviço é amanhã às 14h',
    time: '5 h',
    unread: true,
  },
  {
    title: 'Nova mensagem',
    message: 'Auto Center Premium enviou uma mensagem',
    time: '1 d',
    unread: false,
    opensChat: true,
  },
  {
    title: 'Avalie seu atendimento',
    message: 'Conte como foi sua revisão',
    time: '2 d',
    unread: false,
    opensReview: true,
  },
  {
    title: 'Promoção',
    message: '10% off em alinhamento esta semana',
    time: '3 d',
    unread: false,
  },
];

export default function NotificacoesScreen() {
  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right', 'bottom']}>
      <View style={styles.screen}>
        <View style={styles.header}>
          <View style={styles.brandMark}>
            <Text style={styles.brandMarkText}>M</Text>
          </View>
          <Text style={styles.headerTitle}>Notificações</Text>
        </View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.notificationList}
          showsVerticalScrollIndicator={false}>
          {notifications.map((notification) => {
            const card = (
              <View style={[styles.card, notification.unread && styles.unreadCard]}>
                <View style={styles.cardTopRow}>
                  <View style={styles.titleGroup}>
                    <View style={styles.dotSlot}>
                      {notification.unread && <View style={styles.unreadDot} />}
                    </View>
                    <Text style={styles.cardTitle}>{notification.title}</Text>
                  </View>
                  <Text style={styles.time}>{notification.time}</Text>
                </View>
                <Text style={styles.message}>{notification.message}</Text>
              </View>
            );

            return notification.opensReview || notification.opensBooking || notification.opensChat ? (
              <Pressable
                key={notification.title}
                accessibilityRole="button"
                accessibilityLabel={`${notification.title}. ${notification.message}`}
                onPress={() => {
                  if (notification.opensReview) router.push('/avaliar-servico');
                  else if (notification.opensBooking) router.push('/agendamento-confirmado');
                  else router.push('/chat');
                }}
                style={({ pressed }) => pressed && styles.pressed}>
                {card}
              </Pressable>
            ) : (
              <View key={notification.title}>{card}</View>
            );
          })}
        </ScrollView>

        <View style={styles.bottomNav}>
          <NavItem icon="🏠" label="Início" active />
          <NavItem icon="🔎" label="Buscar" />
          <NavItem icon="🗓️" label="Agenda" />
          <NavItem icon="👤" label="Perfil" onPress={() => router.push('/perfil')} />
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
    height: 62,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingHorizontal: 18,
    borderBottomWidth: 1,
    borderBottomColor: '#EBECEF',
  },
  brandMark: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#24262B',
  },
  brandMarkText: { color: ORANGE, fontSize: 13, fontWeight: '800' },
  headerTitle: { color: INK, fontSize: 16, fontWeight: '700' },
  scrollView: { flex: 1 },
  notificationList: { paddingHorizontal: 17, paddingTop: 15, paddingBottom: 18, gap: 9 },
  card: {
    minHeight: 59,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 11,
    paddingHorizontal: 9,
    paddingTop: 10,
    paddingBottom: 9,
    backgroundColor: '#FFFFFF',
  },
  unreadCard: { backgroundColor: '#FFF8F2' },
  cardTopRow: { minHeight: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  titleGroup: { flexDirection: 'row', alignItems: 'center', flex: 1, paddingRight: 8 },
  dotSlot: { width: 16, alignItems: 'flex-start' },
  unreadDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: ORANGE },
  cardTitle: { color: INK, fontSize: 12, fontWeight: '600', flexShrink: 1 },
  time: { color: MUTED, fontSize: 9, alignSelf: 'flex-start', paddingTop: 1 },
  message: { color: MUTED, fontSize: 10, lineHeight: 15, marginLeft: 16, marginTop: 3 },
  pressed: { opacity: 0.72 },
  bottomNav: {
    height: 58,
    borderTopWidth: 1,
    borderTopColor: '#E7E8EB',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 4,
    backgroundColor: '#FFFFFF',
  },
  navItem: { minWidth: 52, alignItems: 'center', justifyContent: 'center', gap: 2 },
  navIcon: { fontSize: 15, height: 19 },
  navLabel: { color: MUTED, fontSize: 9 },
  activeNavLabel: { color: ORANGE, fontWeight: '600' },
});
