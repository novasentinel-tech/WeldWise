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
import { Unplug, CheckCircle, AlertTriangle, Wrench, Clock, Edit, RotateCw, ArrowLeft, FileClock } from 'lucide-react';
import type { Joint, JointStatus } from '@/lib/types';
import { AddJointDialog } from '@/components/add-joint-dialog';
import { useJointStore } from '@/store/joint.store';
import { fetchJoints } from '@/domains/joints/joint.service';
import { useCallback, useEffect, useState } from 'react';
import { usePartStore } from '@/store/part.store';
import { fetchParts } from '@/domains/parts/part.service';


function StatusBadge({ status }: { status: JointStatus }) {
  const statusConfig = {
    APROVADO: {
      variant: 'default',
      icon: CheckCircle,
      text: 'Aprovado',
      className: 'bg-green-600 hover:bg-green-700 text-white',
    },
    REJEITADO: {
      variant: 'destructive',
      icon: AlertTriangle,
      text: 'Rejeitado',
    },
    PENDENTE: {
      variant: 'secondary',
      icon: Clock,
      text: 'Pendente',
    },
    REPARADO: {
      variant: 'outline',
      icon: Wrench,
      text: 'Reparado',
      className: 'border-yellow-500/80 text-yellow-600 bg-yellow-500/10 hover:bg-yellow-500/20',
    },
    'EM ANDAMENTO': {
      variant: 'outline',
      icon: FileClock,
      text: 'Em Andamento',
      className: 'border-blue-500/80 text-blue-600 bg-blue-500/10 hover:bg-blue-500/20',
    },
  } as const;

  const config = status && statusConfig[status] ? statusConfig[status] : statusConfig['PENDENTE'];

  return (
    <Badge variant={config.variant} className={`gap-2 ${config.className || ''}`}>
      <config.icon className="h-3.5 w-3.5" />
      <span>{config.text}</span>
    </Badge>
  );
}

function JointsList({ projectId, equipmentId, partId }: { projectId: string; equipmentId: string; partId: string; }) {
  const joints = useJointStore(s => s.jointsByPart[partId] || []);
  const isPartLoaded = useJointStore(s => s.jointsByPart[partId] !== undefined);
  const setJoints = useJointStore(s => s.setJoints);
  const invalidatePart = useJointStore(s => s.invalidatePart);

  const isLoading = !isPartLoaded;
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const loadJoints = useCallback(async (isManualRefresh = false) => {
    if(isManualRefresh) {
      setIsRefreshing(true);
      invalidatePart(partId);
    };
    setError(null);
    
    try {
      const fetchedJoints = await fetchJoints(projectId, equipmentId, partId);
      setJoints(partId, fetchedJoints);
    } catch (err: any) {
      console.error(`Failed to fetch joints for part ${partId}:`, err);
      setError(err);
    } finally {
       if(isManualRefresh) setIsRefreshing(false);
    }
  }, [projectId, equipmentId, partId, setJoints, invalidatePart]);

  useEffect(() => {
    if (!isPartLoaded) {
      loadJoints();
    }
  }, [partId, isPartLoaded, loadJoints]);

  if (isLoading) {
     return (
      <div className="space-y-4">
        {[...Array(3)].map((_, i) =>
            <Card key={i} className="p-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div className="flex items-center gap-4">
                        <Skeleton className="h-6 w-6" />
                        <div>
                            <Skeleton className="h-6 w-24" />
                            <Skeleton className="mt-1 h-4 w-48" />
                        </div>
                    </div>
                      <div className="flex items-center gap-4">
                        <Skeleton className="h-6 w-28 rounded-full" />
                        <Skeleton className="h-9 w-24" />
                    </div>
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
          <CardTitle className="mt-4">Erro ao carregar juntas</CardTitle>
          <CardDescription>{error.message}</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  if (joints.length > 0) {
    return (
      <div className="space-y-4">
        {joints.map((joint) => (
          <Card key={joint.id}>
            <div className="flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-4">
                <Unplug className="h-6 w-6 flex-shrink-0 text-muted-foreground" />
                <div>
                  <h3 className="font-semibold">{joint.name}</h3>
                  <p className="text-sm text-muted-foreground truncate max-w-xs">
                    {joint.observations || "Nenhuma observação."}
                  </p>
                </div>
              </div>
              <div className="flex w-full sm:w-auto flex-shrink-0 items-center justify-between sm:justify-end gap-4">
                <StatusBadge status={joint.status} />
                <Button variant="outline" size="sm" asChild>
                  <Link href={`/dashboard/projects/${projectId}/equipments/${equipmentId}/parts/${partId}/joints/${joint.id}`}>
                    <Edit className="mr-2 h-4 w-4" />
                    Editar
                  </Link>
                </Button>
              </div>
            </div>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <Card className="flex flex-col items-center justify-center p-10 text-center">
      <CardHeader>
          <div className="mx-auto rounded-full bg-secondary p-4">
              <Unplug className="h-12 w-12 text-muted-foreground" />
          </div>
          <CardTitle className="mt-4">Nenhuma junta encontrada</CardTitle>
          <CardDescription>Esta peça ainda não possui juntas cadastradas.</CardDescription>
      </CardHeader>
      <CardContent>
          <AddJointDialog projectId={projectId} equipmentId={equipmentId} partId={partId}>
            <Button>+ Adicionar Primeira Junta</Button>
          </AddJointDialog>
      </CardContent>
    </Card>
  );
}


export default function PartJointsPage() {
  const params = useParams<{ projectId: string, equipmentId: string; partId: string }>();
  const { projectId, equipmentId, partId } = params;

  const part = usePartStore(s => s.partsByEquipment[equipmentId as string]?.find(p => p.id === partId));
  const isEquipmentLoaded = usePartStore(s => s.partsByEquipment[equipmentId as string] !== undefined);
  const setParts = usePartStore(s => s.setParts);
  
  useEffect(() => {
    if (!isEquipmentLoaded) {
      async function load() {
        const fetchedParts = await fetchParts(projectId as string, equipmentId as string);
        setParts(equipmentId as string, fetchedParts);
      }
      load();
    }
  }, [isEquipmentLoaded, projectId, equipmentId, setParts]);

  const invalidatePart = useJointStore(s => s.invalidatePart);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = () => {
    setIsRefreshing(true);
    invalidatePart(partId);
    setTimeout(() => setIsRefreshing(false), 1000);
  };

  const isLoadingPart = !part && !isEquipmentLoaded;
  
  if (isLoadingPart || !projectId || !equipmentId || !partId) {
     return (
        <div className="space-y-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                    <Skeleton className="h-8 w-64" />
                    <Skeleton className="mt-2 h-4 w-80" />
                </div>
                <div className="flex items-center gap-2">
                  <Skeleton className="h-10 w-28" />
                  <Skeleton className="h-10 w-28" />
                </div>
            </div>
            <div className="space-y-4">
              <Skeleton className="h-40 w-full" />
              <Skeleton className="h-40 w-full" />
            </div>
        </div>
    );
  }

  if (!part) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-4">
            <Button variant="outline" size="icon" asChild>
                <Link href={`/dashboard/projects/${projectId}/equipments/${equipmentId}`}>
                    <ArrowLeft />
                    <span className="sr-only">Voltar para peças</span>
                </Link>
            </Button>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">Juntas de {part.name}</h1>
              <p className="text-muted-foreground">
                Visualize e edite os detalhes de cada junta de solda.
              </p>
            </div>
        </div>
        <div className="flex items-center gap-2">
            <Button variant="outline" onClick={handleRefresh} disabled={isRefreshing}>
                <RotateCw className={`mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
                {isRefreshing ? 'Atualizando...' : 'Atualizar'}
            </Button>
            <AddJointDialog projectId={projectId} equipmentId={equipmentId} partId={partId}>
                <Button>+ Nova Junta</Button>
            </AddJointDialog>
        </div>
      </div>
      
       <JointsList projectId={projectId} equipmentId={equipmentId} partId={partId} />
    </div>
  );
}
