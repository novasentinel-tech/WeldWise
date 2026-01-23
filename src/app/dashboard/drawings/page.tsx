'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { FileImage } from 'lucide-react';

export default function DrawingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Desenhos</h1>
        <p className="text-muted-foreground">
          Gerencie os desenhos e esquemas técnicos dos projetos.
        </p>
      </div>

      <Card className="flex flex-col items-center justify-center p-10 text-center">
        <CardHeader>
            <div className="mx-auto rounded-full bg-secondary p-4">
                <FileImage className="h-12 w-12 text-muted-foreground" />
            </div>
            <CardTitle className="mt-4">Funcionalidade em Breve</CardTitle>
            <CardDescription>O gerenciamento de desenhos está em desenvolvimento.</CardDescription>
        </CardHeader>
        <CardContent>
            <p className="text-sm text-muted-foreground">Em breve, você poderá fazer upload e visualizar os desenhos técnicos aqui.</p>
        </CardContent>
    </Card>
    </div>
  );
}
