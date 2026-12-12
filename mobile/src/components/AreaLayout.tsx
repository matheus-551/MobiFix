import { Tabs, useRouter, type Href } from 'expo-router';
import { Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';

import { colors } from '../theme/colors';

type Aba = {
    nome: string;
    titulo: string;
    rotulo?: string;
    icone: ComponentProps<typeof Ionicons>['name'];
    oculta?: boolean;
};

export default function AreaLayout({ abas, inicio }: { abas: Aba[]; inicio: Href }) {
    const router = useRouter();

    return (
        <Tabs
            backBehavior="history"
            screenOptions={{
                headerShown: true,
                headerTintColor: colors.ink,
                tabBarActiveTintColor: colors.primary,
                tabBarInactiveTintColor: colors.muted,
                sceneStyle: { backgroundColor: colors.white },
            }}
        >
            {abas.map((aba) => (
                <Tabs.Screen
                    key={aba.nome}
                    name={aba.nome}
                    options={{
                        title: aba.titulo,
                        tabBarLabel: aba.rotulo ?? aba.titulo,
                        tabBarButton: aba.oculta ? () => null : undefined,
                        tabBarItemStyle: aba.oculta ? { display: 'none' } : undefined,
                        headerLeft: () => (
                            <Pressable
                                accessibilityRole="button"
                                accessibilityLabel="Voltar à tela anterior"
                                onPress={() => {
                                    if (router.canGoBack()) {
                                        router.back();
                                    } else {
                                        router.replace(inicio);
                                    }
                                }}
                                style={{
                                    minWidth: 48,
                                    minHeight: 44,
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                }}
                            >
                                <Ionicons name="arrow-back" size={24} color={colors.primary} />
                            </Pressable>
                        ),
                        tabBarIcon: ({ color, size }) => (
                            <Ionicons
                                name={aba.icone}
                                color={typeof color === 'string' ? color : colors.primary}
                                size={size}
                            />
                        ),
                    }}
                />
            ))}
        </Tabs>
    );
}
