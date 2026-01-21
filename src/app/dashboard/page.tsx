'use client';

import { useMemo, useState, useEffect } from 'react';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { useAuth } from '@/context/auth-provider';
import { collection, query } from 'firebase/firestore';
import type { Project } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { HardHat, FolderKanban } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

export default function OverviewPage() {
    const { loading: isAuthLoading } = useAuth();
    const firestore = useFirestore();
    const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);

    const projectsQuery = useMemoFirebase(() => 
        firestore ? query(collection(firestore, 'projects')) : null
    , [firestore]);
    
    const { data: projects, isLoading: isLoadingProjects } = useCollection<Project>(projectsQuery);

    useEffect(() => {
        if (projects && projects.length > 0 && !selectedProjectId) {
            setSelectedProjectId(projects[0].id);
        }
    }, [projects, selectedProjectId]);

    const isLoading = isAuthLoading || isLoadingProjects;
    
    const selectedProject = useMemo(() => {
        if (!selectedProjectId || !projects) return null;
        return projects.find(p => p.id === selectedProjectId);
    }, [selectedProjectId, projects]);

    if (isLoading) {
        return (
             <div className="space-y-6">
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                    <div>
                        <Skeleton className="h-8 w-64" />
                        <Skeleton className="mt-2 h-4 w-80" />
                    </div>
                    <Skeleton className="h-10 w-full md:w-64" />
                </div>
                 <Skeleton className="h-28 w-full" />
                 <Skeleton className="h-48 w-full" />
            </div>
        )
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Visão Geral dos Projetos</h1>
                    <p className="text-muted-foreground">
                        Selecione um projeto para ver seus detalhes.
                    </p>
                </div>
                {projects && projects.length > 0 ? (
                    <Select onValueChange={setSelectedProjectId} value={selectedProjectId ?? undefined}>
                        <SelectTrigger className="w-full md:w-64">
                            <SelectValue placeholder="Selecione um projeto..." />
                        </SelectTrigger>
                        <SelectContent>
                            {projects.map((project) => (
                                <SelectItem key={project.id} value={project.id}>
                                    {project.name}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                ) : null}
            </div>

            {!projects || projects.length === 0 ? (
                <Card className="flex flex-col items-center justify-center p-10 text-center">
                    <CardHeader>
                        <div className="mx-auto rounded-full bg-secondary p-4">
                            <FolderKanban className="h-12 w-12 text-muted-foreground" />
                        </div>
                        <CardTitle className="mt-4">Nenhum projeto encontrado</CardTitle>
                        <CardDescription>Adicione um projeto para começar a gerenciar seus equipamentos.</CardDescription>
                    </CardHeader>
                </Card>
            ) : (
                <Card>
                    <CardHeader>
                        <CardTitle>Projeto: {selectedProject?.name}</CardTitle>
                        <CardDescription>
                            Informações básicas do projeto selecionado. Visualize os equipamentos e peças para mais detalhes.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                         <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                             <Card>
                                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                    <CardTitle className="text-sm font-medium">Total de Projetos</CardTitle>
                                    <FolderKanban className="h-4 w-4 text-muted-foreground" />
                                </CardHeader>
                                <CardContent>
                                    <div className="text-2xl font-bold">{projects.length}</div>
                                </CardContent>
                            </Card>
                         </div>
                    </CardContent>
                </Card>
            )}
        </div>
    )
}
