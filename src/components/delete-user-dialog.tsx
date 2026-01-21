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
import { useUserStore } from '@/store/user.store';
import { deleteUser as deleteUserService } from '@/domains/users/user.service';

interface DeleteUserDialogProps {
  userId: string;
  userName: string;
}

export function DeleteUserDialog({ userId, userName }: DeleteUserDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const { toast } = useToast();
  const removeUserFromStore = useUserStore(s => s.removeUser);


  const handleDelete = async () => {
    setIsDeleting(true);
    try {
        await deleteUserService(userId);
        removeUserFromStore(userId);

        toast({
            title: 'Usuário Deletado!',
            description: `O usuário "${userName}" foi removido com sucesso.`,
        });

    } catch (error) {
        console.error("Error deleting user: ", error);
        toast({
            variant: 'destructive',
            title: 'Erro ao Deletar',
            description: 'Não foi possível remover o usuário. Tente novamente.',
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
            <span className="sr-only">Deletar Usuário</span>
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Você tem certeza?</AlertDialogTitle>
          <AlertDialogDescription>
            Esta ação não pode ser desfeita. Isso irá deletar permanentemente o usuário{' '}
            <span className="font-semibold">{userName}</span> e todos os seus dados.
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
