'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import type { Route } from 'next';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { CheckboxField, Form, FormRootError, TextField } from '@/components/form';
import { Button } from '@/components/ui/button';
import { HOME_ROUTE } from '@/config/navigation';
import { ApiError } from '@/lib/api/errors';

const loginSchema = z.object({
  email: z.email('Ingresa un correo electrónico válido'),
  password: z.string().min(1, 'La contraseña es obligatoria'),
  remember: z.boolean(),
});

type LoginValues = z.infer<typeof loginSchema>;

/** Solo se permite volver a rutas internas (evita redirecciones abiertas). */
function safeNext(next: string | null): Route {
  return next && next.startsWith('/') && !next.startsWith('//') ? (next as Route) : HOME_ROUTE;
}

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '', remember: false },
    mode: 'onChange',
  });
  const { isSubmitting, isValid } = form.formState;

  // Despierta el API mientras el usuario escribe (en hosting gratuito puede estar
  // apagado por inactividad y tardar alrededor de un minuto en arrancar).
  useEffect(() => {
    void fetch('/api/health', { cache: 'no-store' }).catch(() => undefined);
  }, []);

  const onSubmit = async (values: LoginValues) => {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(values),
    });
    if (!response.ok) throw await ApiError.fromResponse(response);
    router.replace(safeNext(searchParams.get('next')));
    router.refresh();
  };

  return (
    <Form form={form} onSubmit={onSubmit} className="grid gap-4">
      {searchParams.get('expired') && (
        <p className="rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground">
          Tu sesión expiró. Vuelve a iniciar sesión.
        </p>
      )}
      <FormRootError />
      <TextField
        name="email"
        type="email"
        label="Correo electrónico"
        placeholder="ejemplo@mail.com"
        autoComplete="email"
        autoFocus
      />
      <TextField
        name="password"
        type="password"
        label="Contraseña"
        autoComplete="current-password"
      />
      <CheckboxField name="remember" label="Mantener sesión iniciada" />
      <Button type="submit" className="w-full" disabled={!isValid || isSubmitting}>
        {isSubmitting && <Loader2 className="size-4 animate-spin" />}
        Enviar
      </Button>
    </Form>
  );
}
