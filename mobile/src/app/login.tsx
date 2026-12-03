import { router } from 'expo-router';
import { View, Text } from 'react-native';

import LoginScreen from '../screens/LoginScreen';
import { useAuth } from '../context/AuthContext';
import { colors } from '../theme/colors';

export default function Login() {
    const { aviso } = useAuth();

    return (
        <View style={{ flex: 1 }}>
            {aviso ? (
                <Text accessibilityRole="alert" style={{ color: colors.warning, padding: 16 }}>
                    {aviso}
                </Text>
            ) : null}

            <LoginScreen
                onCadastro={() => router.push('/cadastro')}
                onEsqueciSenha={(email) => router.push({ pathname: '/recuperar-senha', params: { email } })}
            />
        </View>
    );
}
