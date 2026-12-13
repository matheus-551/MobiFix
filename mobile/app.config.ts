import fs from 'node:fs';

import type { ConfigContext, ExpoConfig } from 'expo/config';

export default function configurar({ config }: ConfigContext): ExpoConfig {
    const projectId = process.env.EXPO_PUBLIC_EAS_PROJECT_ID?.trim();

    const arquivoFirebase = process.env.GOOGLE_SERVICES_JSON || './google-services.json';

    const homologacao = process.env.EAS_BUILD === 'true' && process.env.EAS_BUILD_PROFILE === 'homologacao';

    if (homologacao && (!projectId || !fs.existsSync(arquivoFirebase))) {
        throw new Error(
            'Configure EXPO_PUBLIC_EAS_PROJECT_ID e GOOGLE_SERVICES_JSON antes de gerar o APK. Consulte o guia de push Android.',
        );
    }

    if (homologacao) {
        const firebase = JSON.parse(fs.readFileSync(arquivoFirebase, 'utf8'));

        const clientes = firebase.client ?? [];

        if (
            firebase.type === 'service_account' ||
            firebase.project_info?.project_id !== 'mobifix-59380' ||
            !clientes.some(
                (cliente: { client_info?: { android_client_info?: { package_name?: string } } }) =>
                    cliente.client_info?.android_client_info?.package_name ===
                    'br.com.edu.ifpe.mobifix.mobile',
            )
        ) {
            throw new Error(
                'Use o google-services.json do aplicativo Android br.com.edu.ifpe.mobifix.mobile no projeto mobifix-59380. Não utilize o JSON privado da conta de serviço.',
            );
        }
    }

    return {
        ...config,
        name: config.name ?? 'MobiFix',
        slug: config.slug ?? 'mobifix-mobile',
        android: {
            ...config.android,
            package: 'br.com.edu.ifpe.mobifix.mobile',
            ...(fs.existsSync(arquivoFirebase) ? { googleServicesFile: arquivoFirebase } : {}),
        },
        extra: {
            ...config.extra,
            ...(projectId ? { eas: { projectId } } : {}),
        },
    };
}
