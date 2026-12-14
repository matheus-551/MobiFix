"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SESSION_EXPIRED_FLAG } from "@/shared/lib/firebase/session";
import { SESSION_EXPIRED_MESSAGE } from "@/shared/lib/firebase/session";
import { routes } from "@/routes";
import { Alert } from "@/shared/components/Alert";
import { AuthPage } from "@/shared/components/AuthCard";
import { BrandLogo } from "@/shared/components/BrandLogo";
import { Button } from "@/shared/components/Button";
import { PasswordField, TextField } from "@/shared/components/FormControls";
import { isEmailAccessGranted } from "@/shared/config/features";
import { getErrorMessage } from "@/shared/utils/firebaseErrors";
import {
    compactErrors,
    required,
    validateEmail,
} from "@/shared/validators/fields";
import { GuestOnly } from "../components/RouteGuards";
import { useAuth } from "../hooks/useAuth";
import { signIn, signOutUser } from "../services/authService";

type Errors = Partial<Record<"email" | "password", string>>;

const MISSING_PROFILE_MESSAGE =
    "Sua senha está correta, mas não encontramos o perfil desta conta no MobiFix. " +
    "O cadastro na API pode não ter sido concluído. Retome o cadastro com o mesmo e-mail ou fale com o suporte.";

function LoginForm() {
    const router = useRouter();
    const {
        status,
        user,
        emailVerified,
        account,
        error: authError,
    } = useAuth();
    const [sessionExpired, setSessionExpired] = useState(false);

    useEffect(() => {
        try {
            if (sessionStorage.getItem(SESSION_EXPIRED_FLAG)) {
                sessionStorage.removeItem(SESSION_EXPIRED_FLAG);
                queueMicrotask(() => setSessionExpired(true));
            }
        } catch {
            return;
        }
    }, []);

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [remember, setRemember] = useState(true);
    const [errors, setErrors] = useState<Errors>({});
    const [formError, setFormError] = useState<string | null>(null);
    /** `true` apenas enquanto o Firebase Authentication processa o e-mail e a senha. */
    const [submitting, setSubmitting] = useState(false);
    /** `true` depois que o Firebase aceitou as credenciais; a partir daí o <GuestOnly> deve redirecionar. */
    const [submitted, setSubmitted] = useState(false);

    // Sessão encerrada depois do login (ex.: "Sair" ou token revogado): volta ao estado inicial do formulário.
    const [previousUser, setPreviousUser] = useState(user);
    if (user !== previousUser) {
        setPreviousUser(user);
        if (!user) setSubmitted(false);
    }

    const accessGranted =
        submitted &&
        user &&
        status === "ready" &&
        isEmailAccessGranted(emailVerified);
    const needsSignup = Boolean(accessGranted && !authError && !account);
    const profileProblem =
        accessGranted && (authError || !account)
            ? (authError ?? MISSING_PROFILE_MESSAGE)
            : null;

    // O carregamento só dura enquanto há algo em andamento: validando credenciais ou aguardando o redirecionamento.
    const loading = submitting || (submitted && profileProblem === null);

    function handleResumeSignup() {
        router.replace(
            `${routes.signup}?retomar=1&email=${encodeURIComponent(user?.email ?? email)}`,
        );
    }

    async function handleLeaveAccount() {
        await signOutUser().catch(() => undefined);
        setSubmitted(false);
    }

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (loading) return;

        const found = compactErrors({
            email: validateEmail(email),
            password: required(password, "sua senha"),
        });
        setErrors(found);
        setFormError(null);
        if (Object.keys(found).length > 0) return;

        setSubmitting(true);
        try {
            await signIn(email, password, remember);
            // verificação ativa → /verificar-email). Se não puder redirecionar, `profileProblem` explica o motivo.
            setSubmitted(true);
        } catch (error) {
            setFormError(getErrorMessage(error));
        } finally {
            // Sempre encerra o estado de envio: sucesso, senha errada, e-mail inexistente, rede ou tempo esgotado.
            setSubmitting(false);
        }
    }

    return (
        <AuthPage>
            <div className="mb-2 text-center">
                <BrandLogo />
            </div>
            <h1 className="mb-7 text-center text-sm font-normal text-gray-500">
                Acesse sua conta para continuar
            </h1>

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
                {sessionExpired && (
                    <Alert tone="info">{SESSION_EXPIRED_MESSAGE}</Alert>
                )}
                {formError && <Alert tone="error">{formError}</Alert>}
                {profileProblem && (
                    <>
                        <Alert tone="error">{profileProblem}</Alert>
                        {needsSignup && (
                            <Button onClick={handleResumeSignup}>
                                Retomar cadastro
                            </Button>
                        )}
                        <Button
                            variant="secondary"
                            onClick={handleLeaveAccount}
                        >
                            Sair desta conta
                        </Button>
                    </>
                )}

                <TextField
                    label="E-mail"
                    type="email"
                    name="email"
                    autoComplete="email"
                    placeholder="nome@exemplo.com"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    error={errors.email}
                    required
                />

                <PasswordField
                    label="Senha"
                    name="password"
                    autoComplete="current-password"
                    placeholder="Digite sua senha"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    error={errors.password}
                    required
                />

                <div className="flex items-center justify-between gap-3">
                    <label className="flex items-center gap-2 text-sm text-gray-600">
                        <input
                            type="checkbox"
                            checked={remember}
                            onChange={(event) =>
                                setRemember(event.target.checked)
                            }
                            className="h-4 w-4 accent-orange-500"
                        />
                        Manter conectado neste navegador
                    </label>
                    <Link
                        href={routes.forgotPassword}
                        className="text-sm text-orange-500 hover:underline"
                    >
                        Esqueceu a senha?
                    </Link>
                </div>

                <Button
                    type="submit"
                    loading={loading}
                    loadingLabel="Entrando..."
                >
                    Entrar
                </Button>
            </form>

            <p className="mt-7 text-center text-sm text-gray-500">
                Não tem uma conta?{" "}
                <Link
                    href={routes.signup}
                    className="font-semibold text-orange-500 hover:underline"
                >
                    Criar conta
                </Link>
            </p>
            <p className="mt-5 text-center text-sm">
                <Link
                    href={routes.home}
                    className="text-gray-500 hover:text-orange-500"
                >
                    Voltar para a página inicial
                </Link>
            </p>
        </AuthPage>
    );
}

export default function Login() {
    return (
        <GuestOnly>
            <LoginForm />
        </GuestOnly>
    );
}
