'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FileImage, Paperclip, Link2, AlertTriangle, RotateCw, Trash2, Library, UploadCloud, Eye } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { useProjectStore } from '@/store/project.store';
import { fetchProjects } from '@/domains/projects/project.service';
import { useDrawingStore } from '@/store/drawing.store';
import { fetchDrawings } from '@/domains/drawings/drawing.service';
import type { Drawing, Project } from '@/lib/types';
import { format } from 'date-fns';
import { UploadDrawingDialog } from '@/components/upload-drawing-dialog';
import { useAuthStore } from '@/store/auth.store';
import { DeleteDrawingDialog } from '@/components/delete-drawing-dialog';
import { AssociateDrawingDialog } from '@/components/associate-drawing-dialog';
import { ViewDrawingDialog } from '@/components/view-drawing-dialog';

function DrawingCard({ drawing, project }: { drawing: Drawing; project: Project }) {
  const user = useAuthStore(s => s.user);

  const formatBytes = (bytes?: number, decimals = 2) => {
    if (!bytes || bytes === 0) return null;
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
                <Paperclip className="h-8 w-8 text-muted-foreground" />
                <div>
                    <CardTitle className="text-lg">{drawing.name}</CardTitle>
                    <CardDescription>Arquivo: {drawing.fileName}</CardDescription>
                </div>
            </div>
             {user?.role === 'Admin' && <DeleteDrawingDialog drawing={drawing} />}
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                <p>Upload: {drawing.uploadedAt ? format(drawing.uploadedAt.toDate(), 'dd/MM/yyyy') : 'N/A'}</p>
                {drawing.fileSize ? <p>Tamanho: {formatBytes(drawing.fileSize)}</p> : null}
            </div>
            {drawing.association ? (
                <div className="flex items-center gap-2">
                    <Link2 className="h-4 w-4 text-primary" />
                    <span className="font-semibold">Associado a:</span>
                    <Badge variant="secondary" className="capitalize">{drawing.association.type}</Badge>
                    <span className="text-muted-foreground truncate">{drawing.association.name}</span>
                </div>
            ) : (
                 <div className="flex items-center gap-2 text-amber-600">
                    <AlertTriangle className="h-4 w-4" />
                    <span className="font-semibold">Não associado</span>
                </div>
            )}
             <div className="flex items-center gap-2 pt-2">
                <ViewDrawingDialog drawing={drawing}>
                    <Button variant="secondary" size="sm">
                        <Eye className="mr-2 h-4 w-4"/>
                        Ver Desenho
                    </Button>
                </ViewDrawingDialog>
                <AssociateDrawingDialog drawing={drawing} project={project}>
                    <Button variant="outline" size="sm">
                        {drawing.association ? 'Editar Associação' : 'Associar Desenho'}
                    </Button>
                </AssociateDrawingDialog>
             </div>
        </div>
      </CardContent>
    </Card>
  );
}

function DrawingsList({ project }: { project: Project }) {
  const { drawings, isLoaded, error } = useDrawingStore(state => ({
    drawings: state.drawingsByProject[project.id] || [],
    isLoaded: state.drawingsByProject[project.id] !== undefined,
    error: null, // You can add error handling to your store if needed
  }));
  const setDrawings = useDrawingStore(state => state.setDrawings);

  const loadDrawings = useCallback(async () => {
    if (isLoaded) return;
    try {
      const fetchedDrawings = await fetchDrawings(project.id);
      setDrawings(project.id, fetchedDrawings);
    } catch (err) {
      console.error(err);
      // Handle error display
    }
  }, [project.id, isLoaded, setDrawings]);

  useEffect(() => {
    loadDrawings();
  }, [loadDrawings]);

  if (!isLoaded) {
    return (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-48 w-full" />)}
        </div>
    )
  }

  if (error) {
     return (
        <Card className="text-center">
            <CardHeader>
                <div className="mx-auto rounded-full bg-destructive/10 p-4">
                    <AlertTriangle className="h-12 w-12 text-destructive" />
                </div>
                <CardTitle className="mt-4">Erro ao carregar desenhos</CardTitle>
                <CardDescription>{(error as Error).message}</CardDescription>
            </CardHeader>
        </Card>
    )
  }

  if (drawings.length === 0) {
    return (
       <Card className="flex flex-col items-center justify-center p-10 text-center">
        <CardHeader>
            <div className="mx-auto rounded-full bg-secondary p-4">
                <Library className="h-12 w-12 text-muted-foreground" />
            </div>
            <CardTitle className="mt-4">Nenhum desenho encontrado</CardTitle>
            <CardDescription>Este projeto ainda não possui desenhos.</CardDescription>
        </CardHeader>
        <CardContent>
            <UploadDrawingDialog project={project}>
                <Button>
                    <UploadCloud className="mr-2"/>
                    Fazer Upload do Primeiro Desenho
                </Button>
            </UploadDrawingDialog>
        </CardContent>
    </Card>
    )
  }
  
  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
      {drawings.map(d => <DrawingCard key={d.id} drawing={d} project={project} />)}
    </div>
  );
}


export default function DrawingsPage() {
  const { projects, isLoaded: areProjectsLoaded, setProjects } = useProjectStore();
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  
  const loadProjects = useCallback(async () => {
    if (areProjectsLoaded) return;
    try {
      const fetchedProjects = await fetchProjects();
      setProjects(fetchedProjects);
      if (fetchedProjects.length > 0 && !selectedProjectId) {
        setSelectedProjectId(fetchedProjects[0].id);
      }
    } catch (error) {
      console.error(error);
    }
  }, [areProjectsLoaded, setProjects, selectedProjectId]);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  const selectedProject = projects.find(p => p.id === selectedProjectId);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
            <h1 className="text-2xl font-bold tracking-tight">Gerenciamento de Desenhos</h1>
            <p className="text-muted-foreground">
            Faça upload, visualize e associe desenhos técnicos aos seus projetos.
            </p>
        </div>
        {selectedProject && (
            <UploadDrawingDialog project={selectedProject}>
                 <Button>
                    <UploadCloud className="mr-2"/>
                    Fazer Upload de Desenho
                </Button>
            </UploadDrawingDialog>
        )}
      </div>

       <Card>
        <CardHeader>
          <CardTitle>Selecionar Projeto</CardTitle>
          <CardDescription>Escolha um projeto para visualizar os desenhos associados.</CardDescription>
        </CardHeader>
        <CardContent>
          {!areProjectsLoaded ? (
            <Skeleton className="h-10 w-full" />
          ) : (
            <Select onValueChange={setSelectedProjectId} value={selectedProjectId || ''}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione um projeto..." />
              </SelectTrigger>
              <SelectContent>
                {projects.map(p => (
                  <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </CardContent>
      </Card>
      
      {selectedProject ? (
        <DrawingsList project={selectedProject} />
      ) : areProjectsLoaded && projects.length === 0 ? (
        <Card className="flex flex-col items-center justify-center p-10 text-center">
            <CardHeader>
                <div className="mx-auto rounded-full bg-secondary p-4">
                    <FileImage className="h-12 w-12 text-muted-foreground" />
                </div>
                <CardTitle className="mt-4">Nenhum projeto encontrado</CardTitle>
                <CardDescription>Você precisa criar um projeto antes de poder adicionar desenhos.</CardDescription>
            </CardHeader>
        </Card>
      ) : areProjectsLoaded ? (
        <Card className="flex flex-col items-center justify-center p-10 text-center">
            <CardHeader>
                <div className="mx-auto rounded-full bg-secondary p-4">
                    <FileImage className="h-12 w-12 text-muted-foreground" />
                </div>
                <CardTitle className="mt-4">Selecione um Projeto</CardTitle>
                <CardDescription>Escolha um projeto na lista acima para começar.</CardDescription>
            </CardHeader>
        </Card>
      ) : null}

    </div>
  );
}
