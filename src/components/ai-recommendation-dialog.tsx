'use client';

import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Wand2, Loader2, ServerCrash } from 'lucide-react';
import { inspectionActionRecommendations } from '@/ai/flows/inspection-action-recommendations';
import type { Joint } from '@/lib/types';
import { Alert, AlertDescription, AlertTitle } from './ui/alert';
import { Timestamp } from 'firebase/firestore';

type AIResult = {
  summary: string;
  recommendations: string;
  suggestedExperts: string;
};

interface AiRecommendationDialogProps {
    joint: Joint;
    children: React.ReactNode;
}

export function AiRecommendationDialog({ joint, children }: AiRecommendationDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [result, setResult] = useState<AIResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const formatDate = (date: Timestamp | null | undefined) => {
    if (!date) return 'N/A';
    if (date instanceof Timestamp) {
        return date.toDate().toLocaleDateString();
    }
    return 'Data inválida';
  }

  const formatInspectionData = (j: Joint): string => {
    let data = `Joint: ${j.name}\n`;
    data += `Overall Status: ${j.status}\n`;
    data += `Observations: ${j.observations}\n\n`;
    data += `NDT Results:\n`;
    data += `- VA: ${j.va?.status || 'N/A'} on ${formatDate(j.va?.date)}\n`;
    data += `- EVS: ${j.evs?.status || 'N/A'} on ${formatDate(j.evs?.date)}\n`;
    data += `- LP: ${j.lp?.status || 'N/A'} on ${formatDate(j.lp?.date)}\n`;
    data += `- PM: ${j.pm?.status || 'N/A'} on ${formatDate(j.pm?.date)}\n`;
    data += `- RX: ${j.rx?.status || 'N/A'} on ${formatDate(j.rx?.date)}\n`;
    data += `- US: ${j.us?.status || 'N/A'} on ${formatDate(j.us?.date)}\n\n`;
    data += `Welding Process:\n`;
    data += `- Root: by ${j.rootStamp} on ${formatDate(j.rootDate)} (EPS: ${j.rootEPS})\n`;
    data += `- Filling: by ${j.fillingStamp} on ${formatDate(j.fillingDate)} (EPS: ${j.fillingEPS})\n`;
    data += `- Finishing: by ${j.finishingStamp} on ${formatDate(j.finishingDate)} (EPS: ${j.finishingEPS})\n`;
    return data;
  };

  const handleGenerate = async () => {
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const inspectionData = formatInspectionData(joint);
      const aiResult = await inspectionActionRecommendations({ inspectionData });
      setResult(aiResult);
    } catch (e) {
      console.error(e);
      setError('Falha ao gerar recomendação. Tente novamente mais tarde.');
    } finally {
      setLoading(false);
    }
  };
  
  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
    if(!open) {
        setResult(null);
        setError(null);
        setLoading(false);
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        {children}
      </DialogTrigger>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Análise e Recomendações da IA</DialogTitle>
          <DialogDescription>
            Análise gerada por IA com base nos dados de inspeção da junta {joint.name}.
          </DialogDescription>
        </DialogHeader>
        <div className="py-4 space-y-6">
          {!result && !loading && !error && (
            <div className="text-center p-8 border-2 border-dashed rounded-lg">
              <Wand2 className="mx-auto h-12 w-12 text-muted-foreground" />
              <h3 className="mt-4 text-lg font-medium">Gerar análise de IA</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Clique no botão abaixo para obter um resumo, recomendações e especialistas sugeridos.
              </p>
              <Button className="mt-6" onClick={handleGenerate}>
                Gerar Análise
              </Button>
            </div>
          )}
          {loading && (
            <div className="flex flex-col items-center justify-center p-8">
              <Loader2 className="h-12 w-12 animate-spin text-primary" />
              <p className="mt-4 text-muted-foreground">Analisando dados... Por favor, aguarde.</p>
            </div>
          )}
          {error && (
            <Alert variant="destructive">
              <ServerCrash className="h-4 w-4" />
              <AlertTitle>Ocorreu um Erro</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          {result && (
            <div className="space-y-4 text-sm">
                <div>
                    <h4 className="font-semibold text-base mb-2">📄 Resumo da Análise</h4>
                    <p className="text-muted-foreground bg-secondary p-3 rounded-md">{result.summary}</p>
                </div>
                 <div>
                    <h4 className="font-semibold text-base mb-2">💡 Recomendações</h4>
                    <p className="text-muted-foreground bg-secondary p-3 rounded-md">{result.recommendations}</p>
                </div>
                 <div>
                    <h4 className="font-semibold text-base mb-2">🧑‍🔧 Especialistas Sugeridos</h4>
                    <p className="text-muted-foreground bg-secondary p-3 rounded-md">{result.suggestedExperts}</p>
                </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
