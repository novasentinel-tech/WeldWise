'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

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
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertCircle } from 'lucide-react';

const formSchema = z.object({
  email: z.string().email({
    message: 'Por favor, insira um e-mail válido.',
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
      email: '',
      password: '',
    },
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setError(null);
    const success = await login(values.email, values.password);
    if (!success) {
      setError('Credenciais inválidas. Verifique o e-mail e a senha e certifique-se de que os usuários de demonstração foram criados no Firebase Authentication.');
      form.reset({ email: values.email, password: ''});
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
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>E-mail</FormLabel>
                    <FormControl>
                      <Input placeholder="ex: james.rasouza@company.com" {...field} />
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
            <p className="mb-2 text-muted-foreground">Use um dos e-mails e senhas abaixo para fazer login.</p>
            <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
              <li><span className="font-semibold text-foreground">E-mail:</span> james.rasouza@company.com, <span className="font-semibold text-foreground">Senha:</span> James12345</li>
              <li><span className="font-semibold text-foreground">E-mail:</span> jeovan.g@company.com, <span className="font-semibold text-foreground">Senha:</span> Jeovan12345</li>
              <li><span className="font-semibold text-foreground">E-mail:</span> lucior@company.com, <span className="font-semibold text-foreground">Senha:</span> Lucio12345</li>
            </ul>
             <p className="mt-4 text-xs text-muted-foreground">
              **Aviso:** Para que o login funcione, você **deve** primeiro criar estes usuários no seu painel do Firebase Authentication (Authentication &gt; Users &gt; Add user).
            </p>
          </Card>
        </CardFooter>
      </Card>
    </div>
  );
}
