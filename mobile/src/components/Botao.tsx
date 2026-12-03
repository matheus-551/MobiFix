import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import { colors } from '../theme/colors';

type Props = {
  titulo: string;
  onPress?: () => void;
  variante?: 'primario' | 'contorno' | 'perigo' | 'aviso';
  carregando?: boolean;
  desabilitado?: boolean;
  compacto?: boolean;
  icone?: keyof typeof Ionicons.glyphMap;
};

export default function Botao({
  titulo,
  onPress,
  variante = 'primario',
  carregando,
  desabilitado,
  compacto,
  icone,
}: Props) {
  const fundo =
    variante === 'perigo'
      ? colors.error
      : variante === 'aviso'
        ? colors.warning
        : colors.primary;
  const contorno = variante === 'contorno';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={titulo}
      accessibilityState={{
        disabled: Boolean(desabilitado || carregando),
        busy: Boolean(carregando),
      }}
      disabled={desabilitado || carregando}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        {
          backgroundColor: contorno ? colors.white : fundo,
          borderColor: fundo,
        },
        compacto && styles.compacto,
        (pressed || desabilitado || carregando) && styles.reduzido,
      ]}
    >
      {carregando ? (
        <ActivityIndicator color={contorno ? fundo : colors.white} />
      ) : (
        <>
          {icone && (
            <Ionicons
              name={icone}
              size={18}
              color={contorno ? fundo : colors.white}
            />
          )}
          <Text style={[styles.texto, contorno && { color: fundo }]}>
            {titulo}
          </Text>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    gap: 7,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    minHeight: 44,
  },
  compacto: { alignSelf: 'flex-start', paddingVertical: 9 },
  reduzido: { opacity: 0.55 },
  texto: { color: colors.white, fontSize: 14, fontWeight: '600' },
});
