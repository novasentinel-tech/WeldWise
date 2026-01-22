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
import { collection, addDoc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';
import { usePartStore } from '@/store/part.store';

const formSchema = z.object({
  name: z.string().min(1, 'O nome da peça é obrigatório.'),
});

type FormValues = z.infer<typeof formSchema>;

interface AddPartDialogProps {
    children: React.ReactNode;
    projectId: string;
    equipmentId: string;
}

export function AddPartDialog({ children, projectId, equipmentId }: AddPartDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const firestore = useFirestore();
  const { toast } = useToast();
  const invalidateEquipment = usePartStore(s => s.invalidateEquipment);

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

    try {
        const partsCol = collection(firestore, 'projects', projectId, 'equipments', equipmentId, 'parts');
        await addDoc(partsCol, { 
          name: data.name, 
          projectId,
          equipmentId 
        });

        toast({
          title: 'Peça Adicionada!',
          description: `A peça "${data.name}" foi criada com sucesso.`,
        });

        invalidateEquipment(equipmentId);

        setIsOpen(false);
        form.reset();
    } catch (error) {
        console.error("Failed to add part:", error);
        toast({
            variant: 'destructive',
            title: 'Erro ao Adicionar',
            description: 'Não foi possível adicionar a peça. Tente novamente.',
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
          <DialogTitle>Adicionar Nova Peça</DialogTitle>
          <DialogDescription>
            Insira o nome da nova peça para este equipamento.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nome da Peça</FormLabel>
                  <FormControl>
                    <Input placeholder="Ex: Flange FL-01" {...field} />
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
                Salvar Peça
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
