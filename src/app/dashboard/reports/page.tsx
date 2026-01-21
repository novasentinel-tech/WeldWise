'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { FileText } from 'lucide-react';

export default function ReportsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Gerar Relatórios</h1>
        <p className="text-muted-foreground">
          Selecione e configure os relatórios que deseja gerar.
        </p>
      </div>

      <Card className="flex flex-col items-center justify-center p-10 text-center">
        <CardHeader>
            <div className="mx-auto rounded-full bg-secondary p-4">
                <FileText className="h-12 w-12 text-muted-foreground" />
            </div>
            <CardTitle className="mt-4">Funcionalidade em Breve</CardTitle>
            <CardDescription>A geração de relatórios personalizados está sendo desenvolvida.</CardDescription>
        </CardHeader>
        <CardContent>
            <p className="text-sm text-muted-foreground">Em breve, você poderá exportar PDFs e planilhas detalhadas a partir daqui.</p>
        </CardContent>
    </Card>
    </div>
  );
}
