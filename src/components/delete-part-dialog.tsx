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
import { usePartStore } from '@/store/part.store';
import { deletePart } from '@/domains/parts/part.service';

interface DeletePartDialogProps {
  projectId: string;
  equipmentId: string;
  partId: string;
  partName: string;
}

export function DeletePartDialog({ projectId, equipmentId, partId, partName }: DeletePartDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const { toast } = useToast();
  const removePartFromStore = usePartStore(s => s.removePart);

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await deletePart(projectId, equipmentId, partId);
      removePartFromStore(equipmentId, partId);

      toast({
        title: 'Peça Deletada!',
        description: `A peça "${partName}" foi removida com sucesso.`,
      });
    } catch (error: any) {
      console.error("Error deleting part: ", error);
      toast({
        variant: 'destructive',
        title: 'Erro ao Deletar',
        description: error.message || 'Não foi possível remover a peça. Tente novamente.',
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
            Esta ação não pode ser desfeita. Isso irá deletar permanentemente a peça{' '}
            <span className="font-semibold">{partName}</span>. As juntas associadas
            NÃO serão deletadas automaticamente.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDeleting}>Cancelar</AlertDialogCancel>
          <AlertDialogAction onClick={handleDelete} disabled={isDeleting} className="bg-destructive hover:bg-destructive/90">
            {isDeleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Deletar Peça
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
