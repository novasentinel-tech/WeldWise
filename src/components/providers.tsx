'use client';

import { Toaster } from "@/components/ui/toaster";
import { FirebaseClientProvider } from "@/firebase/client-provider";
import AuthInitializer from "@/components/auth-initializer";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <FirebaseClientProvider>
      <AuthInitializer />
      {children}
      <Toaster />
    </FirebaseClientProvider>
  );
}
