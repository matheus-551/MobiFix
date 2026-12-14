import { Ionicons } from '@expo/vector-icons';
import React, { forwardRef, useState } from 'react';
import { Pressable, StyleSheet, TextInput, TextInputProps, TextInputInstance, View } from 'react-native';

import { colors } from '../theme/colors';

const Campo = forwardRef<TextInputInstance, TextInputProps>((props, ref) => {
    const [senhaVisivel, setSenhaVisivel] = useState(false);

    const senhaProtegida = Boolean(props.secureTextEntry);

    return (
        <View style={styles.container}>
            <TextInput
                ref={ref}
                placeholderTextColor={colors.muted}
                accessibilityLabel={props.placeholder}
                {...props}
                secureTextEntry={senhaProtegida ? !senhaVisivel : props.secureTextEntry}
                style={[styles.input, senhaProtegida && styles.inputSenha, props.style]}
            />

            {senhaProtegida && (
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={senhaVisivel ? 'Ocultar senha' : 'Mostrar senha'}
                    accessibilityState={{ selected: senhaVisivel }}
                    hitSlop={8}
                    onPress={() => setSenhaVisivel((atual) => !atual)}
                    style={styles.botaoSenha}
                >
                    <Ionicons
                        name={senhaVisivel ? 'eye-off-outline' : 'eye-outline'}
                        size={20}
                        color={colors.muted}
                    />
                </Pressable>
            )}
        </View>
    );
});

Campo.displayName = 'Campo';

export default Campo;

const styles = StyleSheet.create({
    container: { position: 'relative' },
    input: {
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 10,
        paddingHorizontal: 14,
        paddingVertical: 12,
        fontSize: 14,
        color: colors.ink,
        backgroundColor: colors.background,
        marginBottom: 12,
    },
    inputSenha: { paddingRight: 52 },
    botaoSenha: {
        position: 'absolute',
        top: 0,
        right: 4,
        width: 44,
        height: 46,
        alignItems: 'center',
        justifyContent: 'center',
    },
});
