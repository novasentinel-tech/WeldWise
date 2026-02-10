'use client';

import { useState, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { FileUp, FileDown, Loader2 } from 'lucide-react';
import { generateExcelTemplate, importDataFromExcel } from '@/app/actions/excel';
import { useToast } from '@/hooks/use-toast';
import { useProjectStore } from '@/store/project.store';
import { useEquipmentStore } from '@/store/equipment.store';
import { usePartStore } from '@/store/part.store';
import { useJointStore } from '@/store/joint.store';
import * as XLSX from 'xlsx';
import { Timestamp } from 'firebase/firestore';
import { fetchProjects } from '@/domains/projects/project.service';
import { fetchEquipments } from '@/domains/equipments/equipment.service';
import { fetchParts } from '@/domains/parts/part.service';
import { fetchJoints } from '@/domains/joints/joint.service';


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
    
    // Clean up after the click has been processed.
    // Use a timeout to avoid a race condition where React might interfere.
    setTimeout(() => {
        if (document.body.contains(link)) {
            document.body.removeChild(link);
        }
        // Revoke the object URL to free up memory.
        URL.revokeObjectURL(link.href);
    }, 100);
};


export default function ImportExportPage() {
  const [isExporting, setIsExporting] = useState(false);
  const [isDownloadingTemplate, setIsDownloadingTemplate] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const invalidateAllStores = () => {
    useProjectStore.getState().invalidate();
    useEquipmentStore.getState().clear();
    usePartStore.getState().clear();
    useJointStore.getState().clear();
  };

  const handleExport = async () => {
    setIsExporting(true);
    try {
      const projects = await fetchProjects();
      const projectsMap = new Map(projects.map(p => [p.id, p.name]));
  
      const allEquipments = (await Promise.all(projects.map(p => fetchEquipments(p.id)))).flat();
      const equipmentsMap = new Map(allEquipments.map(e => [e.id, { name: e.name, projectId: e.projectId }]));
      
      const allParts = (await Promise.all(allEquipments.map(e => fetchParts(e.projectId, e.id)))).flat();
      const partsMap = new Map(allParts.map(p => [p.id, { name: p.name, equipmentId: p.equipmentId }]));
  
      const allJoints = (await Promise.all(allParts.map(p => fetchJoints(p.projectId, p.equipmentId, p.id)))).flat();
      
      const toDateString = (timestamp: Timestamp | null | undefined) => {
          if (!timestamp) return '';
          try {
              const date = timestamp.toDate();
              const day = String(date.getDate()).padStart(2, '0');
              const month = String(date.getMonth() + 1).padStart(2, '0'); // Month is 0-indexed
              const year = date.getFullYear();
              return `${day}-${month}-${year}`;
          } catch (e) {
              return '';
          }
      };
      
      const flatData = allJoints.map(joint => {
          const part = partsMap.get(joint.partId);
          const equipment = part ? equipmentsMap.get(part.equipmentId) : undefined;
          const projectName = equipment ? projectsMap.get(equipment.projectId) : undefined;
  
          return {
              'Nome do Projeto': projectName || '',
              'Nome do Equipamento': equipment?.name || '',
              'Nome da Peça': part?.name || '',
              'Nome da Junta': joint.name,
              'Status Geral': joint.status,
              'Observações': joint.observations,
              'CR de Raiz': joint.rootCR,
              'Sinete de Raiz': joint.rootStamp,
              'EPS de Raiz': joint.rootEPS,
              'Data de Raiz (DD-MM-YYYY)': toDateString(joint.rootDate),
              'CR de Enchimento': joint.fillingCR,
              'Sinete de Enchimento': joint.fillingStamp,
              'EPS de Enchimento': joint.fillingEPS,
              'Data de Enchimento (DD-MM-YYYY)': toDateString(joint.fillingDate),
              'CR de Acabamento': joint.finishingCR,
              'Sinete de Acabamento': joint.finishingStamp,
              'EPS de Acabamento': joint.finishingEPS,
              'Data de Acabamento (DD-MM-YYYY)': toDateString(joint.finishingDate),
              'Status VA': joint.va?.status || '',
              'Data VA (DD-MM-YYYY)': toDateString(joint.va?.date),
              'Status EVS': joint.evs?.status || '',
              'Data EVS (DD-MM-YYYY)': toDateString(joint.evs?.date),
              'Status LP': joint.lp?.status || '',
              'Data LP (DD-MM-YYYY)': toDateString(joint.lp?.date),
              'Status PM': joint.pm?.status || '',
              'Data PM (DD-MM-YYYY)': toDateString(joint.pm?.date),
              'Status RX': joint.rx?.status || '',
              'Data RX (DD-MM-YYYY)': toDateString(joint.rx?.date),
              'Status US': joint.us?.status || '',
              'Data US (DD-MM-YYYY)': toDateString(joint.us?.date),
          };
      });
  
      const wb = XLSX.utils.book_new();
      if (flatData.length > 0) {
          const sheet = XLSX.utils.json_to_sheet(flatData);
          XLSX.utils.book_append_sheet(wb, sheet, 'Dados Exportados');
      } else {
        const headers = [
            'Nome do Projeto', 'Nome do Equipamento', 'Nome da Peça', 'Nome da Junta', 'Status Geral',
            'Observações', 'CR de Raiz', 'Sinete de Raiz', 'EPS de Raiz', 'Data de Raiz (DD-MM-YYYY)',
            'CR de Enchimento', 'Sinete de Enchimento', 'EPS de Enchimento', 'Data de Enchimento (DD-MM-YYYY)',
            'CR de Acabamento', 'Sinete de Acabamento', 'EPS de Acabamento', 'Data de Acabamento (DD-MM-YYYY)',
            'Status VA', 'Data VA (DD-MM-YYYY)', 'Status EVS', 'Data EVS (DD-MM-YYYY)',
            'Status LP', 'Data LP (DD-MM-YYYY)', 'Status PM', 'Data PM (DD-MM-YYYY)', 
            'Status RX', 'Data RX (DD-MM-YYYY)', 'Status US', 'Data US (DD-MM-YYYY)',
          ];
        const sheet = XLSX.utils.json_to_sheet([], { header: headers });
        XLSX.utils.book_append_sheet(wb, sheet, 'Dados Exportados');
      }
      
      const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
      const base64 = buffer.toString('base64');
      downloadFile(base64, 'WeldWise_Export.xlsx');
      
      toast({
        title: 'Exportação Concluída',
        description: 'Os dados foram exportados para um arquivo Excel com sucesso.',
      });
    } catch (error: any) {
      console.error('Export failed:', error);
      toast({
        variant: 'destructive',
        title: 'Falha na Exportação',
        description: error.message || 'Não foi possível exportar os dados. Verifique suas permissões e tente novamente mais tarde.',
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
      setIsImporting(true);
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = async () => {
        try {
          if (!reader.result) {
            throw new Error("Falha ao ler o arquivo.");
          }
          const base64 = (reader.result as string).split(',')[1];
          const result = await importDataFromExcel(base64);

          if (result.success) {
            toast({
              title: 'Importação Concluída',
              description: result.message,
            });
            // Invalidate stores to force a refetch on next navigation
            invalidateAllStores();
          } else {
            throw new Error(result.message);
          }
        } catch (error: any) {
          console.error('Import failed:', error);
          toast({
            variant: 'destructive',
            title: 'Falha na Importação',
            description: error.message || 'Não foi possível importar os dados. Verifique o formato do arquivo e tente novamente.',
          });
        } finally {
          setIsImporting(false);
          if (fileInputRef.current) {
            fileInputRef.current.value = ""; // Reset file input
          }
        }
      };
      reader.onerror = () => {
        setIsImporting(false);
        toast({
            variant: 'destructive',
            title: 'Falha na Leitura do Arquivo',
            description: 'Ocorreu um erro ao tentar ler o arquivo selecionado.',
          });
      };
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
              Baixe o modelo para garantir que sua planilha tenha o formato correto. Os dados existentes serão atualizados se os nomes corresponderem.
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
              Exporte todos os dados de projetos, equipamentos, peças e juntas para um único arquivo Excel.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              A exportação gerará um arquivo `.xlsx` com todas as informações cadastradas no sistema em uma única planilha.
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
