'use client';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { FileUp, FileDown } from 'lucide-react';

export default function ImportExportPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Importar / Exportar Dados</h1>
        <p className="text-muted-foreground">
          Gerencie dados em massa utilizando planilhas do Excel.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileUp className="h-5 w-5" />
              Importar de Excel
            </CardTitle>
            <CardDescription>
              Faça o upload de uma planilha do Excel para adicionar ou atualizar projetos, equipamentos, peças e juntas em massa.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              Certifique-se de que sua planilha siga o modelo padrão. Você pode baixar o modelo para garantir a compatibilidade.
            </p>
            <div className="flex gap-2">
              <Button disabled>Fazer Upload</Button>
              <Button variant="outline" disabled>Baixar Modelo</Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileDown className="h-5 w-5" />
              Exportar para Excel
            </CardTitle>
            <CardDescription>
              Exporte os dados de seus projetos para um arquivo Excel. Você pode exportar todos os dados ou filtrar por um projeto específico.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              A exportação gerará um arquivo `.xlsx` com todas as informações cadastradas no sistema.
            </p>
             <div className="flex gap-2">
                <Button disabled>Exportar Tudo</Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
