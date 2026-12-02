import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const ORANGE = '#F58A35';
const INK = '#292B31';
const MUTED = '#858A94';
const BORDER = '#E3E6EA';

const appointmentDetails = [
  ['Serviço', 'Troca de óleo'],
  ['Oficina', 'Auto Center Premium'],
  ['Data', 'Quinta, 08/10'],
  ['Horário', '14:00'],
];

export default function AgendamentoConfirmadoScreen() {
  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right', 'bottom']}>
      <View style={styles.screen}>
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}>
          <View style={styles.confirmation}>
            <View style={styles.checkCircle}>
              <Text accessibilityLabel="Confirmado" style={styles.checkmark}>✓</Text>
            </View>
            <Text style={styles.title}>Agendamento confirmado!</Text>
            <Text style={styles.emailNotice}>Enviamos os detalhes para o seu e-mail</Text>
          </View>

          <View style={styles.detailsCard}>
            {appointmentDetails.map(([label, value]) => (
              <View key={label} style={styles.detailRow}>
                <Text style={styles.detailLabel}>{label}</Text>
                <Text style={styles.detailValue}>{value}</Text>
              </View>
            ))}
          </View>

          <View style={styles.actions}>
            <View style={styles.primaryButton}>
              <Text style={styles.primaryButtonText}>Ver meus agendamentos</Text>
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.replace('/notificacoes')}
              style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}>
              <Text style={styles.secondaryButtonText}>Voltar ao início</Text>
            </Pressable>
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#FFFFFF' },
  screen: { flex: 1, width: '100%', maxWidth: 460, alignSelf: 'center', backgroundColor: '#FFFFFF' },
  content: { flexGrow: 1, paddingHorizontal: 16, paddingTop: 64, paddingBottom: 28 },
  confirmation: { alignItems: 'center' },
  checkCircle: {
    width: 86,
    height: 86,
    borderRadius: 43,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#DDF5E6',
  },
  checkmark: { color: '#218C50', fontSize: 42, lineHeight: 48, fontWeight: '800' },
  title: { color: INK, fontSize: 18, fontWeight: '700', textAlign: 'center', marginTop: 14 },
  emailNotice: {
    color: '#3F719C',
    fontSize: 10,
    textDecorationLine: 'underline',
    textAlign: 'center',
    marginTop: 7,
  },
  detailsCard: {
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 12,
    marginTop: 25,
    paddingHorizontal: 13,
    paddingVertical: 10,
    gap: 1,
  },
  detailRow: { minHeight: 29, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  detailLabel: { color: MUTED, fontSize: 11 },
  detailValue: { color: INK, fontSize: 11, fontWeight: '600', textAlign: 'right' },
  actions: { marginTop: 'auto', paddingTop: 76, gap: 9 },
  primaryButton: {
    height: 46,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: ORANGE,
  },
  primaryButtonText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  secondaryButton: {
    height: 42,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: ORANGE,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  secondaryButtonText: { color: ORANGE, fontSize: 12, fontWeight: '600' },
  pressed: { opacity: 0.72 },
});
