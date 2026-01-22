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
import { Cog, CheckCircle, AlertTriangle, Wrench, Clock, ChevronsRight, RotateCw, ArrowLeft } from 'lucide-react';
import type { Part } from '@/lib/types';
import { AddPartDialog } from '@/components/add-part-dialog';
import { EditPartDialog } from '@/components/edit-part-dialog';
import { DeletePartDialog } from '@/components/delete-part-dialog';
import { usePartStore } from '@/store/part.store';
import { fetchParts } from '@/domains/parts/part.service';
import { useCallback, useEffect, useState } from 'react';
import { useEquipmentStore } from '@/store/equipment.store';
import { fetchEquipments } from '@/domains/equipments/equipment.service';
import { useJointStore } from '@/store/joint.store';
import { fetchJoints } from '@/domains/joints/joint.service';
import { useAuthStore } from '@/store/auth.store';


function PartCard({ part, projectId, equipmentId }: { part: Part, projectId: string, equipmentId: string }) {
  const joints = useJointStore(s => s.jointsByPart[part.id] || []);
  const setJoints = useJointStore(s => s.setJoints);
  const isLoaded = useJointStore(s => s.jointsByPart[part.id] !== undefined);
  const user = useAuthStore(s => s.user);
  
  const areJointsLoading = !isLoaded;

  useEffect(() => {
    if (!isLoaded) {
      fetchJoints(projectId, equipmentId, part.id).then(fetchedJoints => {
        setJoints(part.id, fetchedJoints);
      });
    }
  }, [isLoaded, projectId, equipmentId, part.id, setJoints]);

  const approvedCount = joints.filter(j => j.status === 'APROVADO').length;
  const pendingCount = joints.filter(j => j.status === 'PENDENTE').length;
  const repairedCount = joints.filter(j => j.status === 'REPARADO').length;
  const rejectedCount = joints.filter(j => j.status === 'REJEITADO').length;

  return (
      <Card>
        <div className="flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <Cog className="h-8 w-8 flex-shrink-0 text-muted-foreground" />
            <div>
              <h3 className="font-semibold">{part.name}</h3>
              <div className="text-sm text-muted-foreground">
                {areJointsLoading ? (
                    <Skeleton className="h-4 w-20" />
                ) : (
                    <span>{joints.length} juntas</span>
                )}
              </div>
            </div>
          </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <Badge variant={'secondary'} className="gap-2">
                <CheckCircle className="h-3.5 w-3.5"/>
                <div className="flex items-center gap-1">
                  {areJointsLoading ? <Skeleton className="h-4 w-5 inline-block" /> : approvedCount} 
                  <span>Aprov.</span>
                </div>
            </Badge>
              <Badge variant={'secondary'} className="gap-2">
                <Clock className="h-3.5 w-3.5"/>
                 <div className="flex items-center gap-1">
                  {areJointsLoading ? <Skeleton className="h-4 w-5 inline-block" /> : pendingCount} 
                  <span>Pend.</span>
                </div>
            </Badge>
              <Badge variant={'secondary'} className="gap-2">
                <Wrench className="h-3.5 w-3.5"/>
                 <div className="flex items-center gap-1">
                  {areJointsLoading ? <Skeleton className="h-4 w-5 inline-block" /> : repairedCount} 
                  <span>Rep.</span>
                </div>
            </Badge>
            <Badge variant={'secondary'} className="gap-2">
                <AlertTriangle className="h-3.5 w-3.5"/>
                 <div className="flex items-center gap-1">
                  {areJointsLoading ? <Skeleton className="h-4 w-5 inline-block" /> : rejectedCount} 
                  <span>Rej.</span>
                </div>
            </Badge>
          </div>
          <div className="w-full sm:w-auto flex flex-wrap items-center justify-end gap-2">
            <Button asChild size="sm">
              <Link href={`/dashboard/projects/${projectId}/equipments/${equipmentId}/parts/${part.id}`}>
                Ver Juntas
              </Link>
            </Button>
            <EditPartDialog part={part} />
            {user?.role === 'Admin' && <DeletePartDialog projectId={projectId} equipmentId={equipmentId} partId={part.id} partName={part.name} />}
          </div>
        </div>
      </Card>
    );
}

function PartsList({ projectId, equipmentId }: { projectId: string; equipmentId: string }) {
  const parts = usePartStore(s => s.partsByEquipment[equipmentId] || []);
  const isEquipmentLoaded = usePartStore(s => s.partsByEquipment[equipmentId] !== undefined);
  const setParts = usePartStore(s => s.setParts);

  const [error, setError] = useState<Error | null>(null);

  const loadParts = useCallback(async () => {
    if (isEquipmentLoaded) return;
    setError(null);
    try {
      const fetchedParts = await fetchParts(projectId, equipmentId);
      setParts(equipmentId, fetchedParts);
    } catch (err: any) {
      console.error(`Failed to fetch parts for equipment ${equipmentId}:`, err);
      setError(err);
    }
  }, [projectId, equipmentId, setParts, isEquipmentLoaded]);

  useEffect(() => {
    loadParts();
  }, [loadParts]);


  if (!isEquipmentLoaded) {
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
  
    if (error) {
        return (
            <Card className="text-center">
                <CardHeader>
                    <div className="mx-auto rounded-full bg-destructive/10 p-4">
                        <AlertTriangle className="h-12 w-12 text-destructive" />
                    </div>
                    <CardTitle className="mt-4">Erro ao carregar peças</CardTitle>
                    <CardDescription>{error.message}</CardDescription>
                </CardHeader>
            </Card>
        )
    }

  if (parts.length > 0) {
    return (
      <div className="space-y-4">
        {parts.map((part) => (
          <PartCard key={part.id} part={part} projectId={projectId} equipmentId={equipmentId} />
        ))}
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

  const equipment = useEquipmentStore(s => s.equipmentsByProject[projectId as string]?.find(e => e.id === equipmentId));
  const isProjectLoaded = useEquipmentStore(s => s.equipmentsByProject[projectId as string] !== undefined);
  const setEquipments = useEquipmentStore(s => s.setEquipments);
  
  const invalidateEquipment = usePartStore(s => s.invalidateEquipment);
  const [isRefreshing, setIsRefreshing] = useState(false);
  
  const handleRefresh = useCallback(() => {
    setIsRefreshing(true);
    invalidateEquipment(equipmentId);
    setTimeout(() => setIsRefreshing(false), 1000); 
  }, [equipmentId, invalidateEquipment]);

  useEffect(() => {
    if (!isProjectLoaded) {
      async function load() {
        const fetchedEquipments = await fetchEquipments(projectId as string);
        setEquipments(projectId as string, fetchedEquipments);
      }
      load();
    }
  }, [isProjectLoaded, projectId, setEquipments]);
  
  const isLoadingEquipment = !equipment && !isProjectLoaded;

  if (isLoadingEquipment) {
    return (
        <div className="space-y-6">
            <div className="flex items-center gap-4">
                 <Skeleton className="h-10 w-10" />
                <div>
                    <Skeleton className="h-8 w-64" />
                    <Skeleton className="mt-2 h-4 w-80" />
                </div>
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
        <div className="flex items-center gap-4">
            <Button variant="outline" size="icon" asChild>
                <Link href={`/dashboard/projects/${projectId}`}>
                    <ArrowLeft />
                    <span className="sr-only">Voltar para equipamentos</span>
                </Link>
            </Button>
            <div>
                <h1 className="text-2xl font-bold tracking-tight">Peças de {equipment.name}</h1>
                <p className="text-muted-foreground">
                    Selecione uma peça para ver as juntas de solda associadas.
                </p>
            </div>
        </div>
        <div className="flex items-center gap-2">
            <Button variant="outline" onClick={handleRefresh} disabled={isRefreshing}>
                <RotateCw className={`mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
                {isRefreshing ? 'Atualizando...' : 'Atualizar'}
            </Button>
            <AddPartDialog projectId={projectId} equipmentId={equipmentId}>
              <Button>+ Nova Peça</Button>
            </AddPartDialog>
        </div>
      </div>
      
      <PartsList projectId={projectId} equipmentId={equipmentId} />
    </div>
  );
}
