import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const ORANGE = '#F58A35';
const INK = '#292B31';
const MUTED = '#858A94';
const BORDER = '#E2E5E9';
const BLUE = '#159BFA';

const menuItems = [
  'Dados pessoais',
  'Meus veículos',
  'Endereços',
  'Notificações',
  'Ajuda e suporte',
];

export default function PerfilScreen() {
  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right', 'bottom']}>
      <View style={styles.screen}>
        <View style={styles.header}>
          <View style={styles.brandMark}>
            <Text style={styles.brandMarkText}>M</Text>
          </View>
          <Text style={styles.headerTitle}>Perfil</Text>
        </View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}>
          <View style={styles.profileInfo}>
            <View style={styles.avatar}>
              <Text style={styles.initials}>CS</Text>
            </View>
            <Text style={styles.name}>Carlos Silva</Text>
            <Text style={styles.email}>carlos@email.com</Text>
          </View>

          <View style={styles.menu}>
            {menuItems.map((item, index) => {
              const row = (
                <View style={[styles.menuRow, index === 0 && styles.focusedRow]}>
                  <Text style={styles.menuLabel}>{item}</Text>
                  <Text style={styles.chevron}>›</Text>
                </View>
              );

              return item === 'Notificações' || item === 'Meus veículos' ? (
                <Pressable
                  key={item}
                  accessibilityRole="button"
                  onPress={() => router.push(item === 'Notificações' ? '/notificacoes' : '/meus-veiculos')}
                  style={({ pressed }) => pressed && styles.pressed}>
                  {row}
                </Pressable>
              ) : (
                <View key={item}>{row}</View>
              );
            })}
          </View>

          <View style={styles.logoutButton}>
            <Text style={styles.logoutText}>Sair da conta</Text>
          </View>
        </ScrollView>

        <View style={styles.bottomNav}>
          <NavItem icon="🏠" label="Início" onPress={() => router.replace('/notificacoes')} />
          <NavItem icon="🔎" label="Buscar" />
          <NavItem icon="🗓️" label="Agenda" />
          <NavItem icon="👤" label="Perfil" active />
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
  content: { paddingHorizontal: 18, paddingBottom: 26 },
  profileInfo: { alignItems: 'center', paddingTop: 24, paddingBottom: 24 },
  avatar: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: '#E9ECF0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: { color: '#7D8592', fontSize: 20, fontWeight: '700' },
  name: { color: INK, fontSize: 16, fontWeight: '700', marginTop: 15 },
  email: { color: MUTED, fontSize: 12, marginTop: 4 },
  menu: { gap: 7 },
  menuRow: {
    minHeight: 46,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 11,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
  },
  focusedRow: { borderColor: BLUE, borderWidth: 2, paddingHorizontal: 13 },
  menuLabel: { color: '#343740', fontSize: 13 },
  chevron: { color: '#78818E', fontSize: 20, lineHeight: 22 },
  pressed: { opacity: 0.72 },
  logoutButton: {
    height: 48,
    marginTop: 34,
    borderWidth: 1,
    borderColor: ORANGE,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoutText: { color: ORANGE, fontSize: 13, fontWeight: '700' },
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
