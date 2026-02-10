'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useFirestore } from '@/firebase';
import { collection, doc, setDoc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';
import { useJointStore } from '@/store/joint.store';
import type { Joint } from '@/lib/types';

const formSchema = z.object({
  name: z.string().min(1, 'O nome da junta é obrigatório.'),
});

type FormValues = z.infer<typeof formSchema>;

interface AddJointDialogProps {
    children: React.ReactNode;
    projectId: string;
    equipmentId: string;
    partId: string;
}

export function AddJointDialog({ children, projectId, equipmentId, partId }: AddJointDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const firestore = useFirestore();
  const { toast } = useToast();
  const addJointToStore = useJointStore(s => s.addJoint);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
    },
  });

  const onSubmit = async (data: FormValues) => {
    if (!firestore) {
      toast({
        variant: 'destructive',
        title: 'Erro de Conexão',
        description: 'Não foi possível conectar ao banco de dados.',
      });
      return;
    }

    const newJointRef = doc(collection(firestore, 'projects', projectId, 'equipments', equipmentId, 'parts', partId, 'joints'));
    
    const newJoint: Joint = {
      id: newJointRef.id,
      name: data.name,
      projectId,
      equipmentId,
      partId,
      rootCR: '',
      fillingCR: '',
      finishingCR: '',
      rootStamp: '',
      fillingStamp: '',
      finishingStamp: '',
      rootDate: null,
      fillingDate: null,
      finishingDate: null,
      rootEPS: '',
      fillingEPS: '',
      finishingEPS: '',
      va: { status: 'Pendente', date: null },
      evs: { status: 'Pendente', date: null },
      lp: { status: 'Pendente', date: null },
      pm: { status: 'Pendente', date: null },
      rx: { status: 'Pendente', date: null },
      us: { status: 'Pendente', date: null },
      status: 'PENDENTE',
      observations: '',
    };
    
    try {
        // Optimistically update the UI
        addJointToStore(partId, newJoint);
        
        // Await the database operation
        await setDoc(newJointRef, newJoint);

        toast({
          title: 'Junta Adicionada!',
          description: `A junta "${data.name}" foi criada com sucesso.`,
        });

        setIsOpen(false);
        form.reset();
    } catch (error) {
        console.error("Failed to add joint:", error);
        // Revert optimistic update on failure
        useJointStore.getState().removeJoint(partId, newJoint.id);
        toast({
            variant: 'destructive',
            title: 'Erro ao Adicionar',
            description: 'Não foi possível adicionar a junta. Tente novamente.',
        });
    }
  };

  const handleOpenChange = (open: boolean) => {
      setIsOpen(open);
      if (!open) {
          form.reset();
      }
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Adicionar Nova Junta</DialogTitle>
          <DialogDescription>
            Insira o nome da nova junta para esta peça.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nome da Junta</FormLabel>
                  <FormControl>
                    <Input placeholder="Ex: Junta-001" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter className='pt-4'>
              <Button type="button" variant="outline" onClick={() => setIsOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Salvar Junta
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
