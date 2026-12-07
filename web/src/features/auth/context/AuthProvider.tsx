"use client";

import {
    createContext,
    useCallback,
    useEffect,
    useMemo,
    useState,
    type ReactNode,
} from "react";
import { onIdTokenChanged, type User } from "firebase/auth";
import { getFirebaseAuth } from "@/shared/lib/firebase/client";
import { getFriendlyError } from "@/shared/lib/api/http";
import type { UserAccount } from "@/shared/types/domain";
import { ACCOUNT_CHANGED_EVENT, getAccount } from "../services/accountService";
import { refreshEmailVerification } from "../services/authService";

export interface AuthState {
    status: "loading" | "ready";
    authReady: boolean;
    user: User | null;
    emailVerified: boolean;
    account: UserAccount | null;
    error: string | null;
    refresh: () => Promise<boolean>;
}

type Snapshot = Omit<AuthState, "refresh">;

const INITIAL: Snapshot = {
    status: "loading",
    authReady: false,
    user: null,
    emailVerified: false,
    account: null,
    error: null,
};

export const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [state, setState] = useState<Snapshot>(INITIAL);

    useEffect(() => {
        let generation = 0;
        let active = true;
        let unsubscribe: (() => void) | undefined;

        async function load(user: User | null) {
            const request = ++generation;
            if (!user) {
                setState({ ...INITIAL, status: "ready", authReady: true });
                return;
            }
            setState({
                ...INITIAL,
                authReady: true,
                user,
                emailVerified: user.emailVerified,
            });
            try {
                const account = await getAccount();
                if (active && request === generation) {
                    setState({
                        status: "ready",
                        authReady: true,
                        user,
                        emailVerified: user.emailVerified,
                        account,
                        error: null,
                    });
                }
            } catch (error) {
                if (active && request === generation) {
                    setState({
                        status: "ready",
                        authReady: true,
                        user,
                        emailVerified: user.emailVerified,
                        account: null,
                        error: getFriendlyError(error),
                    });
                }
            }
        }

        function reloadAccount() {
            void load(getFirebaseAuth().currentUser);
        }

        try {
            unsubscribe = onIdTokenChanged(
                getFirebaseAuth(),
                (user) => void load(user),
                (error) => {
                    setState({
                        ...INITIAL,
                        status: "ready",
                        authReady: true,
                        error: getFriendlyError(error),
                    });
                },
            );
            window.addEventListener(ACCOUNT_CHANGED_EVENT, reloadAccount);
        } catch (error) {
            queueMicrotask(() => {
                if (active)
                    setState({
                        ...INITIAL,
                        status: "ready",
                        authReady: true,
                        error: getFriendlyError(error),
                    });
            });
        }

        return () => {
            active = false;
            generation++;
            unsubscribe?.();
            window.removeEventListener(ACCOUNT_CHANGED_EVENT, reloadAccount);
        };
    }, []);

    const refresh = useCallback(async () => {
        const verified = await refreshEmailVerification();
        const user = getFirebaseAuth().currentUser;
        if (user) {
            const account = await getAccount();
            setState((current) =>
                current.user?.uid === user.uid
                    ? {
                          ...current,
                          user,
                          account,
                          emailVerified: verified,
                          error: null,
                      }
                    : current,
            );
        }
        return verified;
    }, []);

    const value = useMemo<AuthState>(
        () => ({ ...state, refresh }),
        [state, refresh],
    );
    return (
        <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
    );
}
