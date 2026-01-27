'use client'; 

import Link from 'next/link';
import { useParams, notFound } from 'next/navigation';
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
  CardContent,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Factory, AlertTriangle, RotateCw, ArrowLeft, ClipboardCheck, Loader2 } from 'lucide-react';
import type { Equipment } from '@/lib/types';
import { AddEquipmentDialog } from '@/components/add-equipment-dialog';
import { EditEquipmentDialog } from '@/components/edit-equipment-dialog';
import { DeleteEquipmentDialog } from '@/components/delete-equipment-dialog';
import { useEquipmentStore } from '@/store/equipment.store';
import { fetchEquipments, bulkUpdateJointsStatus } from '@/domains/equipments/equipment.service';
import { useCallback, useEffect, useState } from 'react';
import { useProjectStore } from '@/store/project.store';
import { fetchProjects } from '@/domains/projects/project.service';
import { useAuthStore } from '@/store/auth.store';
import { useToast } from '@/hooks/use-toast';
import { usePartStore } from '@/store/part.store';
import { useJointStore } from '@/store/joint.store';


function BulkUpdateButton({ projectId, equipmentId }: { projectId: string; equipmentId: string }) {
    const [isUpdating, setIsUpdating] = useState(false);
    const { toast } = useToast();
    const invalidateParts = usePartStore(s => s.invalidateEquipment);
    const clearJoints = useJointStore(s => s.clear);

    const handleUpdate = async () => {
        setIsUpdating(true);
        try {
            const { updatedCount } = await bulkUpdateJointsStatus(projectId, equipmentId);
            
            invalidateParts(equipmentId);
            clearJoints();

            toast({
                title: "Atualização Concluída",
                description: `${updatedCount} juntas foram verificadas e atualizadas com sucesso.`,
            });
        } catch (error: any) {
            console.error("Bulk update failed:", error);
            toast({
                variant: 'destructive',
                title: 'Falha na Atualização',
                description: error.message || "Ocorreu um erro ao atualizar as juntas."
            });
        } finally {
            setIsUpdating(false);
        }
    }

    return (
        <Button variant="secondary" size="sm" onClick={handleUpdate} disabled={isUpdating}>
            {isUpdating ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
                <ClipboardCheck className="mr-2 h-4 w-4" />
            )}
            {isUpdating ? 'Verificando...' : 'Verificar Juntas'}
        </Button>
    )
}

function EquipmentsList({ projectId }: { projectId: string }) {
    const equipments = useEquipmentStore(state => state.equipmentsByProject[projectId] || []);
    const isProjectLoaded = useEquipmentStore(state => state.equipmentsByProject[projectId] !== undefined);
    const setEquipments = useEquipmentStore(state => state.setEquipments);
    const user = useAuthStore(state => state.user);
    
    const [error, setError] = useState<Error | null>(null);

    const loadEquipments = useCallback(async (isManualRefresh = false) => {
        if (isProjectLoaded && !isManualRefresh) return;
        setError(null);
        try {
            const fetchedEquipments = await fetchEquipments(projectId);
            setEquipments(projectId, fetchedEquipments);
        } catch (err: any) {
            console.error(`Failed to fetch equipments for project ${projectId}:`, err);
            setError(err);
        }
    }, [projectId, setEquipments, isProjectLoaded]);

    useEffect(() => {
        if (!isProjectLoaded) {
            loadEquipments();
        }
    }, [isProjectLoaded, loadEquipments]);

    if (!isProjectLoaded) {
        return (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {[...Array(3)].map((_, i) => (
                    <Card key={i}>
                        <CardHeader>
                            <div className="flex items-center gap-3">
                                <Skeleton className="h-8 w-8" />
                                <div>
                                    <Skeleton className="h-6 w-32" />
                                    <Skeleton className="mt-1 h-4 w-24" />
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent><Skeleton className="h-10 w-full" /></CardContent>
                        <CardFooter className="flex justify-end gap-2">
                            <Skeleton className="h-9 w-32" />
                            <Skeleton className="h-9 w-24" />
                            <Skeleton className="h-9 w-20" />
                        </CardFooter>
                    </Card>
                ))}
            </div>
        );
    }

    if (error) {
        return (
            <Card className="md:col-span-2 lg:col-span-3 text-center">
                <CardHeader>
                    <div className="mx-auto rounded-full bg-destructive/10 p-4">
                        <AlertTriangle className="h-12 w-12 text-destructive" />
                    </div>
                    <CardTitle className="mt-4">Erro ao carregar equipamentos</CardTitle>
                    <CardDescription>{error.message}</CardDescription>
                </CardHeader>
            </Card>
        )
    }

    return (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {equipments.length > 0 ? (
                equipments.map((equipment) => (
                    <Card key={equipment.id}>
                        <CardHeader>
                            <div className="flex items-start justify-between">
                                <div className="flex items-center gap-3">
                                    <Factory className="h-8 w-8 text-muted-foreground" />
                                    <div>
                                        <CardTitle>{equipment.name}</CardTitle>
                                        <CardDescription>ID: {equipment.id}</CardDescription>
                                    </div>
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent>
                            <p className="text-sm text-muted-foreground">
                                Visualize as peças e juntas de solda para este equipamento.
                            </p>
                        </CardContent>
                        <CardFooter className="flex flex-wrap justify-end gap-2">
                            <BulkUpdateButton projectId={projectId} equipmentId={equipment.id} />
                            <Button variant="outline" size="sm" asChild>
                                <Link href={`/dashboard/projects/${projectId}/equipments/${equipment.id}`}>
                                    Ver Peças
                                </Link>
                            </Button>
                            <EditEquipmentDialog equipment={equipment} />
                            {user?.role === 'Admin' && <DeleteEquipmentDialog projectId={projectId} equipmentId={equipment.id} equipmentName={equipment.name} />}
                        </CardFooter>
                    </Card>
                ))
            ) : (
                <Card className="md:col-span-2 lg:col-span-3 flex flex-col items-center justify-center p-10 text-center">
                    <CardHeader>
                        <div className="mx-auto rounded-full bg-secondary p-4">
                            <Factory className="h-12 w-12 text-muted-foreground" />
                        </div>
                        <CardTitle className="mt-4">Nenhum equipamento encontrado</CardTitle>
                        <CardDescription>
                           Comece adicionando o primeiro equipamento a este projeto.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <AddEquipmentDialog projectId={projectId}>
                          <Button>+ Adicionar Primeiro Equipamento</Button>
                        </AddEquipmentDialog>
                    </CardContent>
                </Card>
            )}
        </div>
    );
}


export default function ProjectDetailsPage() {
  const params = useParams<{ projectId: string }>();
  const projectId = params.projectId;
  
  const project = useProjectStore(s => s.projects.find(p => p.id === projectId));
  const areProjectsLoaded = useProjectStore(s => s.isLoaded);
  const setProjects = useProjectStore(s => s.setProjects);

  const invalidateProjectEquipments = useEquipmentStore(s => s.invalidateProject);
  const [isRefreshing, setIsRefreshing] = useState(false);
  
  useEffect(() => {
    // If user deep-links and projects are not loaded, load them
    if (!areProjectsLoaded) {
      async function loadProjects() {
        const fetchedProjects = await fetchProjects();
        setProjects(fetchedProjects);
      }
      loadProjects();
    }
  }, [areProjectsLoaded, setProjects]);


  const handleRefresh = useCallback(() => {
    setIsRefreshing(true);
    invalidateProjectEquipments(projectId);
    // The useEffect in EquipmentsList will handle the reloading
    setTimeout(() => setIsRefreshing(false), 1000); // Visual feedback
  },[projectId, invalidateProjectEquipments]);

  const isLoadingProject = !project && !areProjectsLoaded;

  if (isLoadingProject) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Skeleton className="h-10 w-10" />
          <div>
            <Skeleton className="h-8 w-48" />
            <Skeleton className="mt-2 h-4 w-72" />
          </div>
        </div>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-52 w-full" />)}
        </div>
      </div>
    );
  }

  if (!project) {
    notFound();
  }
  
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" asChild>
            <Link href="/dashboard/projects">
              <ArrowLeft />
              <span className="sr-only">Voltar para projetos</span>
            </Link>
          </Button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Equipamentos de {project.name}</h1>
            <p className="text-muted-foreground">
              Gerencie e inspecione as juntas de solda dos equipamentos.
            </p>
          </div>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
            <Button variant="outline" onClick={handleRefresh} disabled={isRefreshing}>
                <RotateCw className={`mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
                {isRefreshing ? 'Atualizando...' : 'Atualizar'}
            </Button>
            <AddEquipmentDialog projectId={projectId}>
              <Button>+ Novo Equipamento</Button>
            </AddEquipmentDialog>
        </div>
      </div>

      <EquipmentsList projectId={projectId} />
    </div>
  );
}
