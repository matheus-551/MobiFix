import { useLocalSearchParams } from 'expo-router';

import Screen from '../../screens/AgendamentoDetalhesScreen';

export default function Page() {
    const { id, enviado } = useLocalSearchParams<{
        id?: string;
        enviado?: string;
    }>();

    return (
        <Screen
            key={typeof id === 'string' ? id : ''}
            id={typeof id === 'string' ? id : ''}
            enviado={enviado === '1'}
        />
    );
}
