'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import { useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import Autoplay from 'embla-carousel-autoplay';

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
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Icons } from '@/components/icons';
import { useAuthStore } from '@/store/auth.store';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertCircle, Loader2 } from 'lucide-react';
import { Carousel, CarouselContent, CarouselItem } from '@/components/ui/carousel';
import imageData from '@/app/lib/placeholder-images.json';

const formSchema = z.object({
  email: z.string().email({
    message: 'Por favor, insira um e-mail válido.',
  }),
  password: z.string().min(1, {
    message: 'Senha é obrigatória.',
  }),
});

export default function LoginPage() {
  const login = useAuthStore(s => s.login);
  const loading = useAuthStore(s => s.loading);
  const user = useAuthStore(s => s.user);
  const isInitialized = useAuthStore(s => s.isInitialized);
  const error = useAuthStore(s => s.error);
  const setError = useAuthStore(s => s.setError);

  const router = useRouter();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });
  
  useEffect(() => {
    // When component mounts, clear any previous error from the store.
    setError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);


  useEffect(() => {
    // Redirect if user is already logged in and auth state is initialized
    if (user && isInitialized) {
      router.replace('/dashboard');
    }
  }, [user, isInitialized, router]);


  async function onSubmit(values: z.infer<typeof formSchema>) {
    try {
      await login(values.email, values.password);
      // On success, the onAuthStateChanged listener will trigger a redirect.
    } catch (e) {
      // The store has already set the error state, so the UI will update.
      // We just need to catch the re-thrown error to prevent an unhandled promise rejection warning.
    }
  }

  const plugin = useRef(
    Autoplay({ delay: 5000, stopOnInteraction: true })
  )

  return (
    <>
      <Carousel
        plugins={[plugin.current]}
        className="fixed inset-0 -z-10 h-full w-full"
        onMouseEnter={plugin.current.stop}
        onMouseLeave={plugin.current.reset}
      >
        <CarouselContent>
          {imageData.map((image, index) => (
            <CarouselItem key={image.id}>
              <div className="relative h-screen">
                <Image
                  src={image.src}
                  alt={image.alt}
                  fill
                  className="object-cover"
                  data-ai-hint={image.hint}
                  priority={index === 0}
                />
              </div>
            </CarouselItem>
          ))}
        </CarouselContent>
      </Carousel>
      
      <div className="flex min-h-screen items-center justify-center p-4">
        <Card className="w-full max-w-md border-border/50 bg-card/80 backdrop-blur-sm">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4">
              <Icons.logo />
            </div>
            <CardTitle className="text-2xl">Sistema de Registro de Juntas de Solda</CardTitle>
            <CardDescription>Faça login com seu e-mail e senha para acessar o painel</CardDescription>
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
                        <Input placeholder="ex: seu.email@company.com" {...field} disabled={loading} />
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
                        <div className="flex items-center justify-between">
                            <FormLabel>Senha</FormLabel>
                            <Button asChild variant="link" className="h-auto p-0 text-xs text-muted-foreground hover:text-primary">
                                <Link href="/forgot-password">
                                    Esqueci minha senha
                                </Link>
                            </Button>
                        </div>
                      <FormControl>
                        <Input type="password" placeholder="********" {...field} disabled={loading} />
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
                   <Link href="/register">
                    <Button type="button" variant="outline" disabled={loading}>
                      Criar Conta
                    </Button>
                  </Link>
                  <Button type="submit" disabled={loading}>
                    {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    {loading ? 'Entrando...' : 'Login'}
                  </Button>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
