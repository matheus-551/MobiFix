import { Tabs, router } from 'expo-router';
import { Image, Pressable } from 'react-native';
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

export default function AreaLayout({ abas }: { abas: Aba[] }) {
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
                        headerRight: () => (
                            <Image
                                source={require('../../assets/logo.png')}
                                style={{ width: 32, height: 32, marginRight: 16 }}
                                accessibilityLabel="Logo MobiFix"
                            />
                        ),
                        tabBarLabel: aba.rotulo ?? aba.titulo,
                        tabBarButton: aba.oculta ? () => null : undefined,
                        tabBarItemStyle: aba.oculta ? { display: 'none' } : undefined,
                        headerLeft: aba.oculta
                            ? () => (
                                  <Pressable
                                      accessibilityRole="button"
                                      accessibilityLabel="Voltar"
                                      onPress={() => router.back()}
                                      style={{
                                          minWidth: 48,
                                          minHeight: 44,
                                          alignItems: 'center',
                                          justifyContent: 'center',
                                      }}
                                  >
                                      <Ionicons name="arrow-back" size={24} color={colors.primary} />
                                  </Pressable>
                              )
                            : undefined,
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
