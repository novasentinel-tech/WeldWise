'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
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
import { useFirestore } from '@/firebase';
import { doc, deleteDoc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Trash2 } from 'lucide-react';
import { useJointStore } from '@/store/joint.store';

interface DeleteJointDialogProps {
  projectId: string;
  equipmentId: string;
  partId: string;
  jointId: string;
  jointName: string;
}

export function DeleteJointDialog({ projectId, equipmentId, partId, jointId, jointName }: DeleteJointDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const firestore = useFirestore();
  const router = useRouter();
  const { toast } = useToast();
  const removeJointFromStore = useJointStore(s => s.removeJoint);


  const handleDelete = async () => {
    if (!firestore) {
      toast({
        variant: 'destructive',
        title: 'Erro de Conexão',
        description: 'Não foi possível conectar ao banco de dados.',
      });
      return;
    }
    setIsDeleting(true);

    const jointDocRef = doc(firestore, 'projects', projectId, 'equipments', equipmentId, 'parts', partId, 'joints', jointId);
    
    try {
        await deleteDoc(jointDocRef);
        removeJointFromStore(partId, jointId);

        toast({
            title: 'Junta Deletada!',
            description: `A junta "${jointName}" foi removida com sucesso.`,
        });

        router.back();
    } catch (error) {
        console.error("Error deleting document: ", error);
        toast({
            variant: 'destructive',
            title: 'Erro ao Deletar',
            description: 'Não foi possível remover a junta. Tente novamente.',
        });
    } finally {
        setIsDeleting(false);
        setIsOpen(false);
    }
  };

  return (
    <AlertDialog open={isOpen} onOpenChange={setIsOpen}>
      <AlertDialogTrigger asChild>
        <Button variant="destructive">
            <Trash2 className="mr-2 h-4 w-4" />
            Deletar
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Você tem certeza?</AlertDialogTitle>
          <AlertDialogDescription>
            Esta ação não pode ser desfeita. Isso irá deletar permanentemente a junta{' '}
            <span className="font-semibold">{jointName}</span> e todos os seus dados associados.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDeleting}>Cancelar</AlertDialogCancel>
          <AlertDialogAction onClick={handleDelete} disabled={isDeleting} className="bg-destructive hover:bg-destructive/90">
            {isDeleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Deletar
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
