import * as Location from 'expo-location';
import { Platform } from 'react-native';

import { cidadeUf } from '../utils/localizacao';

export class ErroLocalizacao extends Error {}

async function comPrazo<T>(tarefa: Promise<T>): Promise<T> {
    let timer: ReturnType<typeof setTimeout> | undefined;

    try {
        return await Promise.race([
            tarefa,
            new Promise<never>((_, reject) => {
                timer = setTimeout(
                    () =>
                        reject(
                            new ErroLocalizacao(
                                'A localização demorou para responder. Tente novamente ou informe cidade e UF.',
                            ),
                        ),
                    20_000,
                );
            }),
        ]);
    } finally {
        if (timer) clearTimeout(timer);
    }
}

export async function localizarCidade() {
    if (Platform.OS === 'web') {
        throw new ErroLocalizacao(
            'No navegador, informe cidade e UF manualmente. A localização automática está disponível no aplicativo Android e iOS.',
        );
    }

    try {
        const permissao = await Location.requestForegroundPermissionsAsync();

        if (permissao.status !== 'granted')
            throw new ErroLocalizacao(
                'Permissão de localização não concedida. Você pode informar cidade e UF manualmente.',
            );

        if (!(await Location.hasServicesEnabledAsync()))
            throw new ErroLocalizacao('Ative a localização do aparelho ou informe cidade e UF manualmente.');

        const posicao = await comPrazo(
            Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
        );

        const enderecos = await comPrazo(Location.reverseGeocodeAsync(posicao.coords));

        const local = enderecos.map(cidadeUf).find((item) => item !== null);

        if (!local)
            throw new ErroLocalizacao(
                'Não foi possível identificar uma cidade e UF brasileiras. Informe sua região manualmente.',
            );

        return local;
    } catch (erro) {
        if (erro instanceof ErroLocalizacao) throw erro;

        throw new ErroLocalizacao(
            'Não foi possível consultar a localização. Tente novamente ou informe cidade e UF.',
        );
    }
}
