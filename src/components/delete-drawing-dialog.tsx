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
import { deleteDrawing } from '@/domains/drawings/drawing.service';
import { useDrawingStore } from '@/store/drawing.store';
import type { Drawing } from '@/lib/types';

interface DeleteDrawingDialogProps {
  drawing: Drawing;
}

export function DeleteDrawingDialog({ drawing }: DeleteDrawingDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const { toast } = useToast();
  const removeDrawingFromStore = useDrawingStore(s => s.removeDrawing);

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      // In a real app, you'd also delete the file from Firebase Storage
      await deleteDrawing(drawing.projectId, drawing.id);
      removeDrawingFromStore(drawing.projectId, drawing.id);

      toast({
        title: 'Desenho Deletado!',
        description: `O desenho "${drawing.name}" foi removido com sucesso.`,
      });
    } catch (error: any) {
      console.error("Error deleting drawing: ", error);
      toast({
        variant: 'destructive',
        title: 'Erro ao Deletar',
        description: error.message || 'Não foi possível remover o desenho. Tente novamente.',
      });
    } finally {
      setIsDeleting(false);
      setIsOpen(false);
    }
  };

  return (
    <AlertDialog open={isOpen} onOpenChange={setIsOpen}>
      <AlertDialogTrigger asChild>
        <Button variant="ghost" size="icon">
          <Trash2 className="h-4 w-4 text-destructive" />
          <span className="sr-only">Deletar Desenho</span>
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Você tem certeza?</AlertDialogTitle>
          <AlertDialogDescription>
            Esta ação não pode ser desfeita. Isso irá deletar permanentemente o desenho{' '}
            <span className="font-semibold">{drawing.name}</span>.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDeleting}>Cancelar</AlertDialogCancel>
          <AlertDialogAction onClick={handleDelete} disabled={isDeleting} className="bg-destructive hover:bg-destructive/90">
            {isDeleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Deletar Desenho
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
