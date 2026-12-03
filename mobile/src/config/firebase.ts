import AsyncStorage from '@react-native-async-storage/async-storage';
import { FirebaseError, getApp, getApps, initializeApp } from 'firebase/app';
import * as FirebaseAuth from 'firebase/auth';
import { Platform } from 'react-native';

const firebaseConfig = {
    apiKey: 'AIzaSyAlD3XHqlsmuVW_oRHY6ou1pH6dl2KPv8U',
    authDomain: 'mobifix-59380.firebaseapp.com',
    projectId: 'mobifix-59380',
    storageBucket: 'mobifix-59380.firebasestorage.app',
    messagingSenderId: '189020392437',
    appId: '1:189020392437:web:28836d2fee731d7c8e2ebc',
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

function criarAuth() {
    if (Platform.OS === 'web') return FirebaseAuth.getAuth(app);

    // O export nativo existe em runtime, mas o pacote publica os tipos do navegador.
    const nativo = FirebaseAuth as typeof FirebaseAuth & {
        getReactNativePersistence(storage: typeof AsyncStorage): FirebaseAuth.Persistence;
    };

    try {
        return FirebaseAuth.initializeAuth(app, {
            persistence: nativo.getReactNativePersistence(AsyncStorage),
        });
    } catch (erro) {
        if (erro instanceof FirebaseError && erro.code === 'auth/already-initialized') {
            return FirebaseAuth.getAuth(app);
        }

        throw erro;
    }
}

export const auth = criarAuth();
