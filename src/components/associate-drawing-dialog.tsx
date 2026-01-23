'use client';

import { useState, useEffect, useCallback } from 'react';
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
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';
import type { Drawing, Project, Equipment, Part, Joint, DrawingAssociation } from '@/lib/types';
import { useEquipmentStore } from '@/store/equipment.store';
import { usePartStore } from '@/store/part.store';
import { useJointStore } from '@/store/joint.store';
import { fetchEquipments } from '@/domains/equipments/equipment.service';
import { fetchParts } from '@/domains/parts/part.service';
import { fetchJoints } from '@/domains/joints/joint.service';
import { useDrawingStore } from '@/store/drawing.store';
import { updateDrawing } from '@/domains/drawings/drawing.service';

const formSchema = z.object({
  associationType: z.enum(['equipment', 'part', 'joint'], { required_error: 'Selecione um tipo de associação.' }),
  equipmentId: z.string().optional(),
  partId: z.string().optional(),
  jointId: z.string().optional(),
}).refine(data => {
    if (data.associationType === 'equipment') return !!data.equipmentId;
    if (data.associationType === 'part') return !!data.partId;
    if (data.associationType === 'joint') return !!data.jointId;
    return false;
}, {
    message: 'Você deve selecionar um item para associar.',
    path: ['equipmentId'], // Or any other field to attach the error
});

type FormValues = z.infer<typeof formSchema>;

interface AssociateDrawingDialogProps {
    children: React.ReactNode;
    drawing: Drawing;
    project: Project;
}

export function AssociateDrawingDialog({ children, drawing, project }: AssociateDrawingDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const { toast } = useToast();
  const { invalidateProject, updateDrawing: updateDrawingInStore } = useDrawingStore();

  const [selectedEquipmentId, setSelectedEquipmentId] = useState<string | null>(drawing.association?.type === 'equipment' ? drawing.association.id : null);
  const [selectedPartId, setSelectedPartId] = useState<string | null>(drawing.association?.type === 'part' ? drawing.association.id : null);

  const equipments = useEquipmentStore(s => s.equipmentsByProject[project.id] || []);
  const parts = usePartStore(s => s.partsByEquipment[selectedEquipmentId || ''] || []);
  const joints = useJointStore(s => s.jointsByPart[selectedPartId || ''] || []);

  const { setEquipments } = useEquipmentStore();
  const { setParts } = usePartStore();
  const { setJoints } = useJointStore();

  const loadEquipments = useCallback(async () => {
    if (useEquipmentStore.getState().equipmentsByProject[project.id]) return;
    const data = await fetchEquipments(project.id);
    setEquipments(project.id, data);
  }, [project.id, setEquipments]);

  const loadParts = useCallback(async (equipmentId: string) => {
    if (!equipmentId || usePartStore.getState().partsByEquipment[equipmentId]) return;
    const data = await fetchParts(project.id, equipmentId);
    setParts(equipmentId, data);
  }, [project.id, setParts]);

  const loadJoints = useCallback(async (equipmentId: string, partId: string) => {
    if (!partId || !equipmentId || useJointStore.getState().jointsByPart[partId]) return;
    const data = await fetchJoints(project.id, equipmentId, partId);
    setJoints(partId, data);
  }, [project.id, setJoints]);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
        associationType: drawing.association?.type,
        equipmentId: drawing.association?.type === 'equipment' ? drawing.association.id : undefined,
        partId: drawing.association?.type === 'part' ? drawing.association.id : undefined,
        jointId: drawing.association?.type === 'joint' ? drawing.association.id : undefined,
    },
  });
  
  useEffect(() => {
    loadEquipments();
  }, [isOpen, loadEquipments]);

  const associationType = form.watch('associationType');
  const watchedEquipmentId = form.watch('equipmentId');
  const watchedPartId = form.watch('partId');

  useEffect(() => {
    if (watchedEquipmentId) {
      loadParts(watchedEquipmentId);
    }
  }, [watchedEquipmentId, loadParts]);

  useEffect(() => {
    if (watchedEquipmentId && watchedPartId) {
      loadJoints(watchedEquipmentId, watchedPartId);
    }
  }, [watchedEquipmentId, watchedPartId, loadJoints]);

  const onSubmit = async (data: FormValues) => {
    let association: DrawingAssociation | null = null;
    let selectedItem: Equipment | Part | Joint | undefined;

    if (data.associationType === 'equipment') {
      selectedItem = equipments.find(e => e.id === data.equipmentId);
    } else if (data.associationType === 'part') {
      selectedItem = parts.find(p => p.id === data.partId);
    } else if (data.associationType === 'joint') {
      selectedItem = joints.find(j => j.id === data.jointId);
    }

    if (selectedItem) {
        association = {
            type: data.associationType,
            id: selectedItem.id,
            name: selectedItem.name,
        }
    }

    try {
        await updateDrawing(project.id, drawing.id, { association });
        
        const updatedDrawing = { ...drawing, association };
        updateDrawingInStore(project.id, updatedDrawing);

        toast({
          title: 'Associação Atualizada!',
          description: `O desenho "${drawing.name}" foi associado com sucesso.`,
        });
        
        setIsOpen(false);
    } catch (error) {
        console.error("Failed to associate drawing:", error);
        toast({
            variant: 'destructive',
            title: 'Erro ao Associar',
            description: 'Não foi possível salvar a associação. Tente novamente.',
        });
    }
  };

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
    if (!open) {
      form.reset({
        associationType: drawing.association?.type,
        equipmentId: drawing.association?.type === 'equipment' ? drawing.association.id : undefined,
        partId: drawing.association?.type === 'part' ? drawing.association.id : undefined,
        jointId: drawing.association?.type === 'joint' ? drawing.association.id : undefined,
      });
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Associar Desenho: {drawing.name}</DialogTitle>
          <DialogDescription>
            Vincule este desenho a um equipamento, peça ou junta específica do projeto.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 pt-4">
            <FormField
              control={form.control}
              name="associationType"
              render={({ field }) => (
                <FormItem className="space-y-3">
                  <FormLabel>Associar com:</FormLabel>
                  <FormControl>
                    <RadioGroup
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                      className="flex flex-col space-y-1"
                    >
                      <FormItem className="flex items-center space-x-3 space-y-0">
                        <FormControl><RadioGroupItem value="equipment" /></FormControl>
                        <FormLabel className="font-normal">Equipamento</FormLabel>
                      </FormItem>
                      <FormItem className="flex items-center space-x-3 space-y-0">
                        <FormControl><RadioGroupItem value="part" /></FormControl>
                        <FormLabel className="font-normal">Peça</FormLabel>
                      </FormItem>
                      <FormItem className="flex items-center space-x-3 space-y-0">
                        <FormControl><RadioGroupItem value="joint" /></FormControl>
                        <FormLabel className="font-normal">Junta</FormLabel>
                      </FormItem>
                    </RadioGroup>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            {associationType && (
              <div className="space-y-4">
                <FormField
                  control={form.control}
                  name="equipmentId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Equipamento</FormLabel>
                       <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl><SelectTrigger><SelectValue placeholder="Selecione um equipamento..." /></SelectTrigger></FormControl>
                        <SelectContent>{equipments.map(e => <SelectItem key={e.id} value={e.id}>{e.name}</SelectItem>)}</SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                 {associationType !== 'equipment' && watchedEquipmentId && (
                     <FormField
                        control={form.control}
                        name="partId"
                        render={({ field }) => (
                            <FormItem>
                            <FormLabel>Peça</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value} disabled={!parts.length}>
                                <FormControl><SelectTrigger><SelectValue placeholder="Selecione uma peça..." /></SelectTrigger></FormControl>
                                <SelectContent>{parts.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
                            </Select>
                            <FormMessage />
                            </FormItem>
                        )}
                    />
                 )}
                 {associationType === 'joint' && watchedPartId && (
                     <FormField
                        control={form.control}
                        name="jointId"
                        render={({ field }) => (
                            <FormItem>
                            <FormLabel>Junta</FormLabel>
                             <Select onValueChange={field.onChange} defaultValue={field.value} disabled={!joints.length}>
                                <FormControl><SelectTrigger><SelectValue placeholder="Selecione uma junta..." /></SelectTrigger></FormControl>
                                <SelectContent>{joints.map(j => <SelectItem key={j.id} value={j.id}>{j.name}</SelectItem>)}</SelectContent>
                            </Select>
                            <FormMessage />
                            </FormItem>
                        )}
                    />
                 )}
              </div>
            )}

            <DialogFooter className='pt-4'>
              <Button type="button" variant="outline" onClick={() => setIsOpen(false)}>Cancelar</Button>
              <Button type="submit" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Salvar Associação
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
