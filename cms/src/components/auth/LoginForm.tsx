"use client";

import { AlertCircle, Eye, EyeOff, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";

export function LoginForm() {
  const [visible, setVisible] = useState(false);
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !trimmedEmail.includes("@")) {
      setErrorMessage("Informe um e-mail válido.");
      return;
    }
    if (!password) {
      setErrorMessage("Informe sua senha.");
      return;
    }

    setSubmitting(true);
    try {
      const result = await authClient.signIn.email({
        email: trimmedEmail,
        password,
      });

      if (result.error) {
        setErrorMessage(
          result.error.status === 429
            ? "Muitas tentativas. Aguarde alguns minutos e tente novamente."
            : result.error.code === "INVALID_ORIGIN"
              ? "Endereço do painel não autorizado. Abra o endereço oficial do painel e tente novamente."
              : result.error.status === 401
                ? "E-mail ou senha incorretos."
                : "Não foi possível entrar. Tente novamente em alguns instantes.",
        );
        return;
      }

      router.push("/");
      router.refresh();
    } catch {
      setErrorMessage("Não foi possível conectar ao servidor.");
    } finally {
      setSubmitting(false);
    }
  }

  const emailError = errorMessage === "Informe um e-mail válido.";
  const passwordError = errorMessage === "Informe sua senha.";
  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      {errorMessage && !emailError && !passwordError && (
        <Alert id="login-error" variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertTitle>Erro ao entrar</AlertTitle>
          <AlertDescription>{errorMessage}</AlertDescription>
        </Alert>
      )}

      <div className="flex flex-col gap-2">
        <Label htmlFor="login-email">E-mail</Label>
        <Input
          id="login-email"
          aria-invalid={emailError}
          aria-describedby={
            errorMessage && !passwordError ? "login-error" : undefined
          }
          name="email"
          type="email"
          autoComplete="email"
          placeholder="nome@servosdoespiritosanto.com"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            if (errorMessage) setErrorMessage(null);
          }}
          required
          disabled={submitting}
        />
        {emailError && (
          <p id="login-error" className="field-error" role="alert">
            {errorMessage}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="login-password">Senha</Label>
        <div className="relative">
          <Input
            id="login-password"
            className="pr-14"
            aria-invalid={passwordError}
            aria-describedby={
              errorMessage && !emailError ? "login-error" : undefined
            }
            name="password"
            type={visible ? "text" : "password"}
            autoComplete="current-password"
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
              if (errorMessage) setErrorMessage(null);
            }}
            required
            disabled={submitting}
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            disabled={submitting}
            className="absolute right-0 top-0 size-12 rounded-full"
            onClick={() => setVisible(!visible)}
          >
            {visible ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
            <span className="sr-only">
              {visible ? "Ocultar senha" : "Mostrar senha"}
            </span>
          </Button>
        </div>
        {passwordError && (
          <p id="login-error" className="field-error" role="alert">
            {errorMessage}
          </p>
        )}
      </div>

      <Button type="submit" disabled={submitting} className="mt-2 h-11 w-full">
        {submitting && <Loader2 className="animate-spin" aria-hidden="true" />}
        {submitting ? "Entrando..." : "Entrar"}
      </Button>
    </form>
  );
}
