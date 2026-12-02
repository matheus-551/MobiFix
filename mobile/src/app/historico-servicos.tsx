import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const ORANGE = '#F58220';
const INK = '#292B31';
const MUTED = '#858A94';
const BORDER = '#E5E7EB';

const vehicles = ['Todos', 'Honda Civic', 'Fiat Argo'] as const;
type VehicleFilter = (typeof vehicles)[number];

const history = [
  {
    id: 1,
    service: 'Troca de óleo',
    shop: 'Auto Center Premium',
    date: '12/08/2026',
    price: 180,
    vehicle: 'Honda Civic',
    icon: '🛢️',
  },
  {
    id: 2,
    service: 'Revisão completa',
    shop: 'Mecânica Express',
    date: '03/07/2026',
    price: 640,
    vehicle: 'Fiat Argo',
    icon: '🔧',
  },
  {
    id: 3,
    service: 'Alinhamento',
    shop: 'Auto Center Premium',
    date: '14/06/2026',
    price: 120,
    vehicle: 'Honda Civic',
    icon: '🚘',
  },
  {
    id: 4,
    service: 'Pastilhas de freio',
    shop: 'Mecânica Express',
    date: '02/02/2026',
    price: 390,
    vehicle: 'Fiat Argo',
    icon: '🛠️',
  },
];

const currency = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  maximumFractionDigits: 0,
});

export default function HistoricoServicosScreen() {
  const [selectedVehicle, setSelectedVehicle] = useState<VehicleFilter>('Todos');
  const filteredHistory = useMemo(
    () =>
      selectedVehicle === 'Todos'
        ? history
        : history.filter((item) => item.vehicle === selectedVehicle),
    [selectedVehicle],
  );
  const total = filteredHistory.reduce((sum, item) => sum + item.price, 0);

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace('/perfil');
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right', 'bottom']}>
      <View style={styles.screen}>
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Voltar"
            onPress={goBack}
            hitSlop={10}
            style={styles.backButton}>
            <Text style={styles.backArrow}>‹</Text>
          </Pressable>
          <Text style={styles.headerTitle}>Histórico de serviços</Text>
        </View>

        <View style={styles.filterRow}>
          {vehicles.map((vehicle) => {
            const selected = selectedVehicle === vehicle;
            return (
              <Pressable
                key={vehicle}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => setSelectedVehicle(vehicle)}
                style={[styles.filterChip, selected && styles.selectedFilterChip]}>
                <Text style={[styles.filterText, selected && styles.selectedFilterText]}>{vehicle}</Text>
              </Pressable>
            );
          })}
        </View>

        <ScrollView
          style={styles.historyScroll}
          contentContainerStyle={styles.historyList}
          showsVerticalScrollIndicator={false}>
          {filteredHistory.map((item) => (
            <View key={item.id} style={styles.historyCard}>
              <View style={styles.serviceIcon}>
                <Text style={styles.serviceEmoji}>{item.icon}</Text>
              </View>
              <View style={styles.serviceCopy}>
                <Text style={styles.serviceName}>{item.service}</Text>
                <Text style={styles.serviceMeta}>
                  {item.shop} · {item.date}
                </Text>
              </View>
              <Text style={styles.price}>{currency.format(item.price)}</Text>
            </View>
          ))}
          {filteredHistory.length === 0 && (
            <Text style={styles.emptyMessage}>Nenhum serviço encontrado para este veículo.</Text>
          )}
        </ScrollView>

        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Total gasto em 2026:</Text>
          <Text style={styles.totalValue}>{currency.format(total)}</Text>
        </View>

        <View style={styles.bottomNav}>
          <NavItem icon="🏠" label="Início" onPress={() => router.replace('/notificacoes')} />
          <NavItem icon="🔎" label="Buscar" />
          <NavItem icon="🗓️" label="Agenda" />
          <NavItem icon="👤" label="Perfil" active onPress={() => router.push('/perfil')} />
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
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#EBECEF',
  },
  backButton: { width: 23, height: 34, justifyContent: 'center' },
  backArrow: { color: ORANGE, fontSize: 25, lineHeight: 30 },
  headerTitle: { color: INK, fontSize: 11, fontWeight: '700', marginLeft: 2 },
  filterRow: { flexDirection: 'row', gap: 5, paddingHorizontal: 10, paddingVertical: 8 },
  filterChip: {
    minHeight: 19,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 11,
    paddingHorizontal: 9,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  selectedFilterChip: { borderColor: ORANGE, backgroundColor: ORANGE },
  filterText: { color: MUTED, fontSize: 7 },
  selectedFilterText: { color: '#FFFFFF', fontWeight: '600' },
  historyScroll: { flex: 1 },
  historyList: { paddingHorizontal: 10, paddingTop: 1, paddingBottom: 12, gap: 5 },
  historyCard: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 8,
    paddingHorizontal: 7,
    paddingVertical: 5,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  serviceIcon: {
    width: 18,
    height: 18,
    borderRadius: 4,
    backgroundColor: '#FFF0E4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  serviceEmoji: { fontSize: 10 },
  serviceCopy: { flex: 1, gap: 2 },
  serviceName: { color: INK, fontSize: 8, fontWeight: '700' },
  serviceMeta: { color: MUTED, fontSize: 6 },
  price: { color: INK, fontSize: 7, fontWeight: '700' },
  emptyMessage: { color: MUTED, fontSize: 10, textAlign: 'center', paddingVertical: 22 },
  totalRow: {
    minHeight: 36,
    paddingHorizontal: 12,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 4,
  },
  totalLabel: { color: MUTED, fontSize: 7 },
  totalValue: { color: INK, fontSize: 7, fontWeight: '700' },
  bottomNav: {
    height: 36,
    borderTopWidth: 1,
    borderTopColor: '#E7E8EB',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: '#FFFFFF',
  },
  navItem: { minWidth: 43, alignItems: 'center', justifyContent: 'center', gap: 1 },
  navIcon: { fontSize: 10, height: 13 },
  navLabel: { color: MUTED, fontSize: 6 },
  activeNavLabel: { color: ORANGE, fontWeight: '700' },
});
