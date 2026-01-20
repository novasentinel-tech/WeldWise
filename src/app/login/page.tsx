'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import * as z from 'zod';

import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Icons } from '@/components/icons';
import { useAuth } from '@/hooks/use-auth';
import { useState } from 'react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertCircle } from 'lucide-react';
import { useRouter } from 'next/navigation';

const formSchema = z.object({
  username: z.string().min(1, {
    message: 'Nome de usuário é obrigatório.',
  }),
  password: z.string().min(1, {
    message: 'Senha é obrigatória.',
  }),
});

export default function LoginPage() {
  const { login } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      username: '',
      password: '',
    },
  });

  function onSubmit(values: z.infer<typeof formSchema>) {
    const success = login(values.username, values.password);
    if (!success) {
      setError('Credenciais inválidas. Verifique o nome de usuário e a senha.');
      form.reset();
    } else {
      setError(null);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4">
            <Icons.logo />
          </div>
          <CardTitle className="text-2xl">Sistema de Registro de Juntas de Solda</CardTitle>
          <CardDescription>Faça login para acessar o painel</CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="username"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nome de Usuário</FormLabel>
                    <FormControl>
                      <Input placeholder="ex: JAMES" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Senha</FormLabel>
                    <FormControl>
                      <Input type="password" placeholder="••••••••" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              {error && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle>Erro de Login</AlertTitle>
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}
              <div className="flex items-center justify-between pt-2">
                <Button type="button" variant="outline" onClick={() => router.push('/')}>
                  Cancelar
                </Button>
                <Button type="submit" disabled={form.formState.isSubmitting}>
                  {form.formState.isSubmitting ? 'Entrando...' : 'Login'}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
        <CardFooter>
          <Card className="w-full bg-secondary p-4 text-sm">
            <CardTitle className="text-base mb-2">Credenciais de Demonstração:</CardTitle>
            <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
              <li><span className="font-semibold text-foreground">Usuário:</span> JAMES, <span className="font-semibold text-foreground">Senha:</span> James12345</li>
              <li><span className="font-semibold text-foreground">Usuário:</span> JEOVAN, <span className="font-semibold text-foreground">Senha:</span> Jeovan12345</li>
              <li><span className="font-semibold text-foreground">Usuário:</span> LUCIO, <span className="font-semibold text-foreground">Senha:</span> Lucio12345</li>
            </ul>
          </Card>
        </CardFooter>
      </Card>
    </div>
  );
}
