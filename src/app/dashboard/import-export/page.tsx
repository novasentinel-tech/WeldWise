'use client';

import { useState, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { FileUp, FileDown, Loader2 } from 'lucide-react';
import { exportDataToExcel, generateExcelTemplate } from '@/app/actions/excel';
import { useToast } from '@/hooks/use-toast';

// Helper to trigger file download on the client
const downloadFile = (base64: string, fileName: string) => {
    const byteCharacters = atob(base64);
    const byteNumbers = new Array(byteCharacters.length);
    for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
    }
    const byteArray = new Uint8Array(byteNumbers);
    const blob = new Blob([byteArray], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });

    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
};


export default function ImportExportPage() {
  const [isExporting, setIsExporting] = useState(false);
  const [isDownloadingTemplate, setIsDownloadingTemplate] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleExport = async () => {
    setIsExporting(true);
    try {
      const base64 = await exportDataToExcel();
      downloadFile(base64, 'WeldWise_Export.xlsx');
      toast({
        title: 'Exportação Concluída',
        description: 'Os dados foram exportados para um arquivo Excel com sucesso.',
      });
    } catch (error) {
      console.error('Export failed:', error);
      toast({
        variant: 'destructive',
        title: 'Falha na Exportação',
        description: 'Não foi possível exportar os dados. Tente novamente mais tarde.',
      });
    } finally {
      setIsExporting(false);
    }
  };
  
  const handleDownloadTemplate = async () => {
    setIsDownloadingTemplate(true);
    try {
        const base64 = await generateExcelTemplate();
        downloadFile(base64, 'WeldWise_Template.xlsx');
    } catch (error) {
         console.error('Template download failed:', error);
          toast({
            variant: 'destructive',
            title: 'Falha no Download',
            description: 'Não foi possível baixar o modelo. Tente novamente mais tarde.',
          });
    } finally {
        setIsDownloadingTemplate(false);
    }
  }
  
  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileSelected = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // For now, we just show a toast.
      // In the future, we would read the file and send it to a server action.
      setIsImporting(true); // show loader
      setTimeout(() => {
        toast({
          title: 'Importação em Breve!',
          description: `O arquivo "${file.name}" foi selecionado. A funcionalidade de importar dados será implementada em breve.`,
        });
        setIsImporting(false);
        // Reset file input
        if(fileInputRef.current) fileInputRef.current.value = "";
      }, 1000);
    }
  };


  return (
    <div className="space-y-6">
       <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileSelected}
        className="hidden"
        accept=".xlsx, .xls"
      />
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
              <Button onClick={handleImportClick} disabled={isImporting}>
                {isImporting ? <Loader2 className="animate-spin" /> : 'Fazer Upload'}
              </Button>
              <Button variant="outline" onClick={handleDownloadTemplate} disabled={isDownloadingTemplate}>
                {isDownloadingTemplate ? <Loader2 className="animate-spin" /> : 'Baixar Modelo'}
              </Button>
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
                <Button onClick={handleExport} disabled={isExporting}>
                    {isExporting ? <Loader2 className="animate-spin" /> : 'Exportar Tudo'}
                </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
