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
import { useEquipmentStore } from '@/store/equipment.store';
import { deleteEquipment } from '@/domains/equipments/equipment.service';

interface DeleteEquipmentDialogProps {
  projectId: string;
  equipmentId: string;
  equipmentName: string;
}

export function DeleteEquipmentDialog({ projectId, equipmentId, equipmentName }: DeleteEquipmentDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const { toast } = useToast();
  const removeEquipmentFromStore = useEquipmentStore(s => s.removeEquipment);

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await deleteEquipment(projectId, equipmentId);
      removeEquipmentFromStore(projectId, equipmentId);

      toast({
        title: 'Equipamento Deletado!',
        description: `O equipamento "${equipmentName}" foi removido com sucesso.`,
      });
    } catch (error: any) {
      console.error("Error deleting equipment: ", error);
      toast({
        variant: 'destructive',
        title: 'Erro ao Deletar',
        description: error.message || 'Não foi possível remover o equipamento. Tente novamente.',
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
            Esta ação não pode ser desfeita. Isso irá deletar permanentemente o equipamento{' '}
            <span className="font-semibold">{equipmentName}</span>. As peças e juntas associadas
            NÃO serão deletadas automaticamente.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDeleting}>Cancelar</AlertDialogCancel>
          <AlertDialogAction onClick={handleDelete} disabled={isDeleting} className="bg-destructive hover:bg-destructive/90">
            {isDeleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Deletar Equipamento
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
