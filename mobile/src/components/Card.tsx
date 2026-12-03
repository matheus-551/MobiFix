import React, { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors } from '../theme/colors';

export default function Card({ children, destaque = false }: { children: ReactNode; destaque?: boolean }) {
    return <View style={[styles.card, destaque && styles.destaque]}>{children}</View>;
}

const styles = StyleSheet.create({
    destaque: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
    card: {
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 12,
        padding: 16,
        backgroundColor: colors.background,
    },
});
