'use client';

import Link from 'next/link';
import { notFound, useParams } from 'next/navigation';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Cog, CheckCircle, AlertTriangle, Wrench, Clock, ChevronsRight } from 'lucide-react';
import type { Equipment, Part } from '@/lib/types';
import { useFirestore, useDoc, useCollection, useMemoFirebase } from '@/firebase';
import { doc, collection, query } from 'firebase/firestore';
import { AddPartDialog } from '@/components/add-part-dialog';


function PartsList({ projectId, equipmentId }: { projectId: string; equipmentId: string }) {
  const firestore = useFirestore();
  const partsQuery = useMemoFirebase(() =>
    firestore ? query(collection(firestore, 'projects', projectId, 'equipments', equipmentId, 'parts')) : null
  , [firestore, projectId, equipmentId]);

  const { data: parts, isLoading: isLoadingParts } = useCollection<Part>(partsQuery);

  // Placeholder for stats. A real implementation would use denormalization or aggregated queries.
  const getPartStats = (part: Part) => {
    return {
      jointsCount: '?',
      APROVADO: '?',
      REJEITADO: '?',
      PENDENTE: '?',
      REPARADO: '?',
    };
  };

  if (isLoadingParts) {
    return (
      <div className="space-y-4">
        {[...Array(2)].map((_, i) => 
            <Card key={i} className="p-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-4">
                        <Skeleton className="h-8 w-8" />
                        <div>
                            <Skeleton className="h-6 w-40" />
                            <Skeleton className="mt-1 h-4 w-20" />
                        </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                        {[...Array(4)].map((_, j) => <Skeleton key={j} className="h-6 w-24 rounded-full" />)}
                    </div>
                      <Skeleton className="h-9 w-28" />
                </div>
            </Card>
        )}
      </div>
    );
  }

  if (parts && parts.length > 0) {
    return (
      <div className="space-y-4">
        {parts.map((part) => {
          const stats = getPartStats(part);
          return (
            <Card key={part.id}>
              <div className="flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-4">
                  <Cog className="h-8 w-8 flex-shrink-0 text-muted-foreground" />
                  <div>
                    <h3 className="font-semibold">{part.name}</h3>
                    <p className="text-sm text-muted-foreground">
                      {stats.jointsCount} juntas
                    </p>
                  </div>
                </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                  <Badge variant={'secondary'} className="gap-2">
                      <CheckCircle className="h-3.5 w-3.5"/>
                      <span>{stats.APROVADO} Aprov.</span>
                  </Badge>
                    <Badge variant={'secondary'} className="gap-2">
                      <Clock className="h-3.5 w-3.5"/>
                      <span>{stats.PENDENTE} Pend.</span>
                  </Badge>
                    <Badge variant={'secondary'} className="gap-2">
                      <Wrench className="h-3.5 w-3.5"/>
                      <span>{stats.REPARADO} Rep.</span>
                  </Badge>
                  <Badge variant={'secondary'} className="gap-2">
                      <AlertTriangle className="h-3.5 w-3.5"/>
                      <span>{stats.REJEITADO} Rej.</span>
                  </Badge>
                </div>
                <Button asChild>
                  <Link href={`/dashboard/projects/${projectId}/equipments/${equipmentId}/parts/${part.id}`}>
                    Ver Juntas <ChevronsRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
              </div>
            </Card>
          );
        })}
      </div>
    );
  }

  return (
      <Card className="flex flex-col items-center justify-center p-10 text-center">
        <CardHeader>
            <div className="mx-auto rounded-full bg-secondary p-4">
                <Cog className="h-12 w-12 text-muted-foreground" />
            </div>
            <CardTitle className="mt-4">Nenhuma peça encontrada</CardTitle>
            <CardDescription>Este equipamento ainda não possui peças cadastradas.</CardDescription>
        </CardHeader>
        <CardContent>
              <AddPartDialog projectId={projectId} equipmentId={equipmentId}>
                <Button>+ Adicionar Primeira Peça</Button>
              </AddPartDialog>
        </CardContent>
    </Card>
  );
}


export default function EquipmentPartsPage() {
  const params = useParams<{ projectId: string, equipmentId: string }>();
  const { projectId, equipmentId } = params;
  const firestore = useFirestore();

  const equipmentDocRef = useMemoFirebase(() =>
    (firestore && projectId && equipmentId) ? doc(firestore, 'projects', projectId, 'equipments', equipmentId) : null
  , [firestore, projectId, equipmentId]);

  const { data: equipment, isLoading: isLoadingEquipment } = useDoc<Equipment>(equipmentDocRef);

  if (isLoadingEquipment || !projectId || !equipmentId) {
    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                    <Skeleton className="h-8 w-64" />
                    <Skeleton className="mt-2 h-4 w-80" />
                </div>
                <Skeleton className="h-10 w-28" />
            </div>
            <div className="space-y-4">
                <Skeleton className="h-48 w-full" />
                <Skeleton className="h-48 w-full" />
            </div>
        </div>
    );
  }

  if (!equipment) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Peças de {equipment.name}</h1>
          <p className="text-muted-foreground">
            Selecione uma peça para ver as juntas de solda associadas.
          </p>
        </div>
        <AddPartDialog projectId={projectId} equipmentId={equipmentId}>
         <Button>+ Nova Peça</Button>
        </AddPartDialog>
      </div>
      
      <PartsList projectId={projectId} equipmentId={equipmentId} />
    </div>
  );
}
