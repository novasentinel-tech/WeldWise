'use client'; 

import Link from 'next/link';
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
import { FolderKanban, FileUp, FileDown, AlertTriangle, RotateCw } from 'lucide-react';
import { useFirestore } from '@/firebase';
import { collection, query, getDocs } from 'firebase/firestore';
import type { Project } from '@/lib/types';
import { AddProjectDialog } from '@/components/add-project-dialog';
import { useState, useEffect, useCallback } from 'react';

export default function DashboardPage() {
  const firestore = useFirestore();
  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const fetchProjects = useCallback(async (isManualRefresh = false) => {
    if (!firestore) {
      setError(new Error("Firestore is not available."));
      if (!isManualRefresh) setIsLoading(false);
      else setIsRefreshing(false);
      return;
    }
    
    if (isManualRefresh) {
        setIsRefreshing(true);
    } else {
        setIsLoading(true);
    }
    setError(null);
    
    try {
      const projectsQuery = query(collection(firestore, 'projects'));
      const querySnapshot = await getDocs(projectsQuery);
      const fetchedProjects: Project[] = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      } as Project));
      setProjects(fetchedProjects);
    } catch (err: any) {
      console.error("Failed to fetch projects:", err);
      setError(err);
    } finally {
      if (isManualRefresh) {
        setIsRefreshing(false);
      } else {
        setIsLoading(false);
      }
    }
  }, [firestore]);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);
  
  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <Skeleton className="h-8 w-48" />
            <Skeleton className="mt-2 h-4 w-72" />
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Skeleton className="h-10 w-28" />
            <Skeleton className="h-10 w-40" />
            <Skeleton className="h-10 w-36" />
            <Skeleton className="h-10 w-44" />
          </div>
        </div>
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
                    <Skeleton className="h-9 w-24" />
                    <Skeleton className="h-9 w-20" />
                </CardFooter>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Projetos</h1>
          <p className="text-muted-foreground">
            Gerencie os projetos e seus equipamentos.
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
            <Button variant="outline" onClick={() => fetchProjects(true)} disabled={isRefreshing}>
                <RotateCw className={`mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
                {isRefreshing ? 'Atualizando...' : 'Atualizar'}
            </Button>
            <Button variant="outline" disabled>
                <FileUp className="mr-2" />
                Importar de Excel
            </Button>
            <Button variant="outline" disabled>
                <FileDown className="mr-2" />
                Exportar Dados
            </Button>
            <AddProjectDialog>
              <Button>+ Novo Projeto</Button>
            </AddProjectDialog>
        </div>
      </div>

       {error && (
        <Card className="flex flex-col items-center justify-center p-10 text-center">
            <CardHeader>
                <div className="mx-auto rounded-full bg-destructive/10 p-4">
                    <AlertTriangle className="h-12 w-12 text-destructive" />
                </div>
                <CardTitle className="mt-4">Erro ao carregar dados</CardTitle>
                <CardDescription>{error.message}</CardDescription>
            </CardHeader>
        </Card>
       )}

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {!error && projects.length > 0 ? (
            projects.map((project) => {
            return (
                <Card key={project.id}>
                <CardHeader>
                    <div className="flex items-start justify-between">
                        <div className="flex items-center gap-3">
                            <FolderKanban className="h-8 w-8 text-muted-foreground" />
                            <div>
                                <CardTitle>{project.name}</CardTitle>
                                <CardDescription>ID: {project.id}</CardDescription>
                            </div>
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <p className="text-sm text-muted-foreground">
                        Visualize os equipamentos e peças para este projeto.
                    </p>
                </CardContent>
                <CardFooter className="flex justify-end gap-2">
                    <Button variant="outline" size="sm" asChild>
                        <Link href={`/dashboard/projects/${project.id}`}>
                            Ver Equipamentos
                        </Link>
                    </Button>
                    <Button size="sm" disabled>
                        Editar
                    </Button>
                </CardFooter>
                </Card>
            );
            })
        ) : !error ? (
             <Card className="md:col-span-2 lg:col-span-3 flex flex-col items-center justify-center p-10 text-center">
                <CardHeader>
                    <div className="mx-auto rounded-full bg-secondary p-4">
                        <FolderKanban className="h-12 w-12 text-muted-foreground" />
                    </div>
                    <CardTitle className="mt-4">Nenhum projeto encontrado</CardTitle>
                    <CardDescription>
                       Comece adicionando seu primeiro projeto para gerenciar os equipamentos.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <AddProjectDialog>
                      <Button>+ Adicionar Primeiro Projeto</Button>
                    </AddProjectDialog>
                </CardContent>
            </Card>
        ) : null}
      </div>
    </div>
  );
}
