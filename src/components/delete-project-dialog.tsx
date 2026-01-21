'use client';

import { useState } from 'react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Trash2 } from 'lucide-react';
import { useProjectStore } from '@/store/project.store';
import { deleteProject } from '@/domains/projects/project.service';

interface DeleteProjectDialogProps {
  projectId: string;
  projectName: string;
}

export function DeleteProjectDialog({ projectId, projectName }: DeleteProjectDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const { toast } = useToast();
  const removeProjectFromStore = useProjectStore(s => s.removeProject);

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      // NOTE: This only deletes the project document, not its subcollections (equipments, parts, joints).
      // A Cloud Function would be needed for a full recursive delete.
      await deleteProject(projectId);
      removeProjectFromStore(projectId);

      toast({
        title: 'Projeto Deletado!',
        description: `O projeto "${projectName}" foi removido com sucesso.`,
      });
    } catch (error: any) {
      console.error("Error deleting project: ", error);
      toast({
        variant: 'destructive',
        title: 'Erro ao Deletar',
        description: error.message || 'Não foi possível remover o projeto. Tente novamente.',
      });
    } finally {
      setIsDeleting(false);
      setIsOpen(false);
    }
  };

  return (
    <AlertDialog open={isOpen} onOpenChange={setIsOpen}>
      <AlertDialogTrigger asChild>
        <Button variant="destructive" size="sm">
          <Trash2 className="mr-2 h-4 w-4" />
          Deletar
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Você tem certeza?</AlertDialogTitle>
          <AlertDialogDescription>
            Esta ação não pode ser desfeita. Isso irá deletar permanentemente o projeto{' '}
            <span className="font-semibold">{projectName}</span>. Os equipamentos, peças e juntas associados
            NÃO serão deletados automaticamente.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDeleting}>Cancelar</AlertDialogCancel>
          <AlertDialogAction onClick={handleDelete} disabled={isDeleting} className="bg-destructive hover:bg-destructive/90">
            {isDeleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Deletar Projeto
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
