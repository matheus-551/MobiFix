import { router } from 'expo-router';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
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
const MUTED = '#858A94';
const BORDER = '#E5E7EB';

type Vehicle = {
  id: number;
  model: string;
  plate: string;
  color: string;
  mileage: string;
  kind: 'car' | 'motorcycle';
};

const startingVehicles: Vehicle[] = [
  {
    id: 1,
    model: 'Honda Civic 2019',
    plate: 'ABC-1D23',
    color: 'Prata',
    mileage: '48.200 km',
    kind: 'car',
  },
  {
    id: 2,
    model: 'Fiat Argo 2021',
    plate: 'QWE-4R56',
    color: 'Branco',
    mileage: '22.900 km',
    kind: 'car',
  },
  {
    id: 3,
    model: 'Honda CG 160 2020',
    plate: 'RTY-7U89',
    color: 'Vermelha',
    mileage: '15.300 km',
    kind: 'motorcycle',
  },
];

export default function MeusVeiculosScreen() {
  const [vehicles, setVehicles] = useState(startingVehicles);
  const [primaryVehicleId, setPrimaryVehicleId] = useState(1);
  const [modalVisible, setModalVisible] = useState(false);
  const [model, setModel] = useState('');
  const [plate, setPlate] = useState('');
  const [color, setColor] = useState('');
  const [mileage, setMileage] = useState('');

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace('/perfil');
  }

  function addVehicle() {
    const cleanModel = model.trim();
    const cleanPlate = plate.trim().toUpperCase();
    if (!cleanModel || !cleanPlate) return;

    setVehicles((current) => [
      ...current,
      {
        id: Date.now(),
        model: cleanModel,
        plate: cleanPlate,
        color: color.trim() || 'Não informada',
        mileage: mileage.trim() ? `${mileage.trim()} km` : '0 km',
        kind: 'car',
      },
    ]);
    setModel('');
    setPlate('');
    setColor('');
    setMileage('');
    setModalVisible(false);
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
          <Text style={styles.headerTitle}>Meus veículos</Text>
        </View>

        <ScrollView
          style={styles.vehicleScroll}
          contentContainerStyle={styles.vehicleList}
          showsVerticalScrollIndicator={false}>
          {vehicles.map((vehicle) => {
            const isPrimary = vehicle.id === primaryVehicleId;
            return (
              <Pressable
                key={vehicle.id}
                accessibilityRole="button"
                accessibilityState={{ selected: isPrimary }}
                onPress={() => setPrimaryVehicleId(vehicle.id)}
                style={({ pressed }) => [
                  styles.vehicleCard,
                  isPrimary && styles.primaryVehicleCard,
                  pressed && styles.pressed,
                ]}>
                <View style={styles.vehicleIcon}>
                  <Text style={styles.vehicleEmoji}>{vehicle.kind === 'car' ? '🚘' : '🏍️'}</Text>
                </View>
                <View style={styles.vehicleCopy}>
                  <Text style={styles.vehicleName}>{vehicle.model}</Text>
                  <Text style={styles.vehicleDetails}>
                    {vehicle.plate} · {vehicle.color} · {vehicle.mileage}
                  </Text>
                </View>
                {isPrimary && (
                  <View style={styles.primaryBadge}>
                    <Text style={styles.primaryBadgeText}>Principal</Text>
                  </View>
                )}
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            onPress={() => setModalVisible(true)}
            style={({ pressed }) => [styles.addButton, pressed && styles.pressed]}>
            <Text style={styles.addButtonText}>+ Adicionar veículo</Text>
          </Pressable>
        </View>

        <View style={styles.bottomNav}>
          <NavItem icon="🏠" label="Início" onPress={() => router.replace('/notificacoes')} />
          <NavItem icon="🔎" label="Buscar" />
          <NavItem icon="🗓️" label="Agenda" />
          <NavItem icon="👤" label="Perfil" active onPress={() => router.push('/perfil')} />
        </View>
      </View>

      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}>
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Adicionar veículo</Text>
            <TextInput
              accessibilityLabel="Modelo e ano"
              value={model}
              onChangeText={setModel}
              placeholder="Modelo e ano"
              placeholderTextColor="#9A9DA3"
              style={styles.modalInput}
            />
            <TextInput
              accessibilityLabel="Placa"
              value={plate}
              onChangeText={setPlate}
              placeholder="Placa"
              placeholderTextColor="#9A9DA3"
              autoCapitalize="characters"
              style={styles.modalInput}
            />
            <TextInput
              accessibilityLabel="Cor"
              value={color}
              onChangeText={setColor}
              placeholder="Cor"
              placeholderTextColor="#9A9DA3"
              style={styles.modalInput}
            />
            <TextInput
              accessibilityLabel="Quilometragem"
              value={mileage}
              onChangeText={setMileage}
              placeholder="Quilometragem em km"
              placeholderTextColor="#9A9DA3"
              keyboardType="numeric"
              style={styles.modalInput}
            />
            <Pressable
              accessibilityRole="button"
              disabled={!model.trim() || !plate.trim()}
              onPress={addVehicle}
              style={[styles.saveButton, (!model.trim() || !plate.trim()) && styles.disabledButton]}>
              <Text style={styles.saveButtonText}>Adicionar</Text>
            </Pressable>
            <Pressable onPress={() => setModalVisible(false)} style={styles.cancelButton}>
              <Text style={styles.cancelText}>Cancelar</Text>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </Modal>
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
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#EBECEF',
  },
  backButton: { width: 24, height: 34, justifyContent: 'center' },
  backArrow: { color: ORANGE, fontSize: 26, lineHeight: 31 },
  headerTitle: { color: INK, fontSize: 13, fontWeight: '700', marginLeft: 3 },
  vehicleScroll: { flex: 1 },
  vehicleList: { paddingHorizontal: 15, paddingTop: 14, paddingBottom: 16, gap: 8 },
  vehicleCard: {
    minHeight: 58,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 10,
    paddingHorizontal: 9,
    paddingVertical: 7,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
  },
  primaryVehicleCard: { borderColor: ORANGE, backgroundColor: '#FFF9F4' },
  vehicleIcon: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: '#FFEBDD',
    alignItems: 'center',
    justifyContent: 'center',
  },
  vehicleEmoji: { fontSize: 17 },
  vehicleCopy: { flex: 1, gap: 3 },
  vehicleName: { color: INK, fontSize: 12, fontWeight: '600' },
  vehicleDetails: { color: MUTED, fontSize: 9 },
  primaryBadge: { borderRadius: 10, backgroundColor: '#FFE8D7', paddingHorizontal: 7, paddingVertical: 4 },
  primaryBadgeText: { color: '#BC5F1E', fontSize: 8, fontWeight: '600' },
  actions: { paddingHorizontal: 15, paddingBottom: 12, paddingTop: 8 },
  addButton: {
    height: 44,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: ORANGE,
  },
  addButtonText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  pressed: { opacity: 0.72 },
  bottomNav: {
    height: 42,
    borderTopWidth: 1,
    borderTopColor: '#E7E8EB',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: '#FFFFFF',
  },
  navItem: { minWidth: 45, alignItems: 'center', justifyContent: 'center', gap: 1 },
  navIcon: { fontSize: 10, height: 13 },
  navLabel: { color: MUTED, fontSize: 7 },
  activeNavLabel: { color: ORANGE, fontWeight: '700' },
  modalBackdrop: { flex: 1, justifyContent: 'center', padding: 22, backgroundColor: 'rgba(20, 22, 26, 0.35)' },
  modalCard: { borderRadius: 14, backgroundColor: '#FFFFFF', padding: 18, gap: 10 },
  modalTitle: { color: INK, fontSize: 16, fontWeight: '700', marginBottom: 2 },
  modalInput: {
    height: 43,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 8,
    paddingHorizontal: 11,
    color: INK,
    fontSize: 12,
  },
  saveButton: { height: 42, borderRadius: 8, backgroundColor: ORANGE, alignItems: 'center', justifyContent: 'center', marginTop: 3 },
  disabledButton: { opacity: 0.5 },
  saveButtonText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  cancelButton: { alignItems: 'center', paddingVertical: 5 },
  cancelText: { color: MUTED, fontSize: 12 },
});
