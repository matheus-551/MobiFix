import { router } from 'expo-router';

import CadastroScreen from '../screens/CadastroScreen';

export default function Cadastro() {
    return <CadastroScreen onVoltar={() => router.replace('/login')} />;
}
