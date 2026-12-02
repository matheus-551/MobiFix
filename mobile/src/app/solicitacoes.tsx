import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const ORANGE = '#F58A35';
const INK = '#292B31';
const MUTED = '#858A94';
const BORDER = '#E5E7EB';

type RequestStatus = 'Pendente' | 'Aceita' | 'Recusada';
type RequestFilter = 'Pendentes' | 'Aceitas' | 'Recusadas';

type ServiceRequest = {
  id: number;
  name: string;
  service: string;
  time: string;
  status: RequestStatus;
};

const initialRequests: ServiceRequest[] = [
  {
    id: 1,
    name: 'Carlos Silva',
    service: 'Troca de óleo',
    time: 'Qui 08/10 · 14:00',
    status: 'Pendente',
  },
  {
    id: 2,
    name: 'Ana Souza',
    service: 'Revisão completa',
    time: 'Sex 09/10 · 09:00',
    status: 'Pendente',
  },
  {
    id: 3,
    name: 'João Lima',
    service: 'Alinhamento',
    time: 'Sáb 10/10 · 10:30',
    status: 'Pendente',
  },
];

const filters: RequestFilter[] = ['Pendentes', 'Aceitas', 'Recusadas'];

export default function SolicitacoesScreen() {
  const [selectedFilter, setSelectedFilter] = useState<RequestFilter>('Pendentes');
  const [requests, setRequests] = useState(initialRequests);
  const visibleRequests = requests.filter((request) => {
    if (selectedFilter === 'Pendentes') return request.status === 'Pendente';
    if (selectedFilter === 'Aceitas') return request.status === 'Aceita';
    return request.status === 'Recusada';
  });

  function updateStatus(id: number, status: RequestStatus) {
    setRequests((current) =>
      current.map((request) => (request.id === id ? { ...request, status } : request)),
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right', 'bottom']}>
      <View style={styles.screen}>
        <View style={styles.header}>
          <View style={styles.brandMark}>
            <Text style={styles.brandMarkText}>M</Text>
          </View>
          <Text style={styles.headerTitle}>Solicitações</Text>
        </View>

        <View style={styles.filterRow}>
          {filters.map((filter) => {
            const active = filter === selectedFilter;
            return (
              <Pressable
                key={filter}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => setSelectedFilter(filter)}
                style={[styles.filterChip, active && styles.activeFilterChip]}>
                <Text style={[styles.filterText, active && styles.activeFilterText]}>{filter}</Text>
              </Pressable>
            );
          })}
        </View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.requestList}
          showsVerticalScrollIndicator={false}>
          {visibleRequests.length > 0 ? (
            visibleRequests.map((request) => (
              <View key={request.id} style={styles.requestCard}>
                <View style={styles.requestInfo}>
                  <View style={styles.avatar}>
                    <Text style={styles.avatarText}>{request.name.slice(0, 1)}</Text>
                  </View>
                  <View style={styles.requestCopy}>
                    <Text style={styles.clientName}>{request.name}</Text>
                    <Text style={styles.serviceLine}>
                      {request.service} · {request.time}
                    </Text>
                  </View>
                </View>

                {request.status === 'Pendente' ? (
                  <View style={styles.actions}>
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => updateStatus(request.id, 'Aceita')}
                      style={({ pressed }) => [styles.acceptButton, pressed && styles.pressed]}>
                      <Text style={styles.acceptText}>Aceitar</Text>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => updateStatus(request.id, 'Recusada')}
                      style={({ pressed }) => [styles.rejectButton, pressed && styles.pressed]}>
                      <Text style={styles.rejectText}>Recusar</Text>
                    </Pressable>
                  </View>
                ) : (
                  <Text style={request.status === 'Aceita' ? styles.acceptedStatus : styles.rejectedStatus}>
                    {request.status}
                  </Text>
                )}
              </View>
            ))
          ) : (
            <View style={styles.emptyState}>
              <Text style={styles.emptyText}>
                {selectedFilter === 'Aceitas'
                  ? 'Nenhuma solicitação aceita ainda.'
                  : selectedFilter === 'Recusadas'
                    ? 'Nenhuma solicitação recusada.'
                    : 'Não há solicitações pendentes.'}
              </Text>
            </View>
          )}
        </ScrollView>

        <View style={styles.bottomNav}>
          <NavItem icon="📊" label="Painel" onPress={() => router.replace('/painel-profissional')} />
          <NavItem icon="📥" label="Pedidos" active />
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
  filterRow: { flexDirection: 'row', gap: 6, paddingHorizontal: 11, paddingVertical: 9 },
  filterChip: { borderRadius: 13, backgroundColor: '#FFF0E4', paddingHorizontal: 10, paddingVertical: 5 },
  activeFilterChip: { backgroundColor: ORANGE },
  filterText: { color: '#B96322', fontSize: 8, fontWeight: '600' },
  activeFilterText: { color: '#FFFFFF' },
  scrollView: { flex: 1 },
  requestList: { paddingHorizontal: 10, paddingBottom: 12, gap: 7 },
  requestCard: {
    minHeight: 66,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 9,
    paddingHorizontal: 7,
    paddingTop: 6,
    paddingBottom: 6,
    backgroundColor: '#FFFFFF',
  },
  requestInfo: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 26 },
  avatar: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#E9ECF0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: '#7D8592', fontSize: 9, fontWeight: '600' },
  requestCopy: { flex: 1, gap: 2 },
  clientName: { color: INK, fontSize: 8, fontWeight: '700' },
  serviceLine: { color: MUTED, fontSize: 6, lineHeight: 9 },
  actions: { flexDirection: 'row', gap: 7, marginTop: 4 },
  acceptButton: {
    flex: 1,
    height: 23,
    borderRadius: 6,
    backgroundColor: ORANGE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  acceptText: { color: '#FFFFFF', fontSize: 8, fontWeight: '700' },
  rejectButton: {
    flex: 1,
    height: 23,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: ORANGE,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rejectText: { color: ORANGE, fontSize: 8, fontWeight: '600' },
  acceptedStatus: { color: '#2B8E50', fontSize: 8, fontWeight: '600', marginTop: 5 },
  rejectedStatus: { color: '#BF5555', fontSize: 8, fontWeight: '600', marginTop: 5 },
  emptyState: { padding: 22, alignItems: 'center' },
  emptyText: { color: MUTED, fontSize: 11, textAlign: 'center' },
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
