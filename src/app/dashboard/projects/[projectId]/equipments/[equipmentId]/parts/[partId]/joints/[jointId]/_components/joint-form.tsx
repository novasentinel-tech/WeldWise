'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import { format } from 'date-fns';
import { CalendarIcon } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import type { Joint, NDTStatus, JointStatus } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { useFirestore, setDocumentNonBlocking } from '@/firebase';
import { doc, Timestamp } from 'firebase/firestore';
import React, { useRef, useState } from 'react';

const NDT_STATUSES: NDTStatus[] = ['Aprovado', 'Reprovado', 'Pendente'];
const JOINT_STATUSES: JointStatus[] = ['APROVADO', 'REJEITADO', 'PENDENTE', 'REPARADO'];

const formSchema = z.object({
  name: z.string().min(1, 'Nome da junta é obrigatório'),
  
  rootCR: z.string().optional(),
  rootStamp: z.string().optional(),
  rootDate: z.date().optional().nullable(),
  rootEPS: z.string().optional(),

  fillingCR: z.string().optional(),
  fillingStamp: z.string().optional(),
  fillingDate: z.date().optional().nullable(),
  fillingEPS: z.string().optional(),

  finishingCR: z.string().optional(),
  finishingStamp: z.string().optional(),
  finishingDate: z.date().optional().nullable(),
  finishingEPS: z.string().optional(),
  
  vaStatus: z.enum([...NDT_STATUSES, '']),
  vaDate: z.date().optional().nullable(),
  evsStatus: z.enum([...NDT_STATUSES, '']),
  evsDate: z.date().optional().nullable(),
  lpStatus: z.enum([...NDT_STATUSES, '']),
  lpDate: z.date().optional().nullable(),
  rxStatus: z.enum([...NDT_STATUSES, '']),
  rxDate: z.date().optional().nullable(),
  usStatus: z.enum([...NDT_STATUSES, '']),
  usDate: z.date().optional().nullable(),

  status: z.enum([...JOINT_STATUSES, '']),
  observations: z.string().optional(),
});

type JointFormValues = z.infer<typeof formSchema>;

interface JointFormProps {
    joint: Joint;
    projectId: string;
    equipmentId: string;
    partId: string;
}

export function JointForm({ joint, projectId, equipmentId, partId }: JointFormProps) {
  const { toast } = useToast();
  const router = useRouter();
  const firestore = useFirestore();

  const [clipboard, setClipboard] = useState<{ value: any; sourceField: keyof JointFormValues } | null>(null);
  const holdTimerRef = useRef<NodeJS.Timeout | null>(null);

  const parseDate = (date: Timestamp | null | undefined): Date | undefined => {
    if (!date) return undefined;
    if (date instanceof Timestamp) return date.toDate();
    return undefined;
  };
  
  const form = useForm<JointFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: joint.name,
      rootCR: joint.rootCR,
      rootStamp: joint.rootStamp,
      rootDate: parseDate(joint.rootDate),
      rootEPS: joint.rootEPS,
      fillingCR: joint.fillingCR,
      fillingStamp: joint.fillingStamp,
      fillingDate: parseDate(joint.fillingDate),
      fillingEPS: joint.fillingEPS,
      finishingCR: joint.finishingCR,
      finishingStamp: joint.finishingStamp,
      finishingDate: parseDate(joint.finishingDate),
      finishingEPS: joint.finishingEPS,
      vaStatus: joint.va?.status || '',
      vaDate: parseDate(joint.va?.date),
      evsStatus: joint.evs?.status || '',
      evsDate: parseDate(joint.evs?.date),
      lpStatus: joint.lp?.status || '',
      lpDate: parseDate(joint.lp?.date),
      rxStatus: joint.rx?.status || '',
      rxDate: parseDate(joint.rx?.date),
      usStatus: joint.us?.status || '',
      usDate: parseDate(joint.us?.date),
      status: joint.status || '',
      observations: joint.observations,
    },
  });

  const handlePointerDown = (fieldName: keyof JointFormValues) => {
    // If a copy timer is already running, clear it.
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }

    // If we're in paste mode, a down-press on another field should not start a new copy timer.
    // It should wait for the pointer-up to trigger the paste.
    if (clipboard && clipboard.sourceField !== fieldName) {
      return;
    }

    // Start a new timer to copy the value.
    holdTimerRef.current = setTimeout(() => {
      const value = form.getValues(fieldName);
      // Only copy if there's a non-empty string value.
      if (typeof value === 'string' && value.trim()) {
        setClipboard({ value, sourceField: fieldName });
        toast({
          title: 'Valor Copiado!',
          description: `Clique em outro campo para colar "${value}".`,
        });
      }
      holdTimerRef.current = null; // Timer has fired, so nullify it.
    }, 1000); // 1 second hold delay.
  };

  const handlePointerUp = (fieldName: keyof JointFormValues) => {
    // Check if the timer is still running. If so, it was a short click.
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;

      // If a value is in the clipboard, this click is either a paste or a cancel.
      if (clipboard) {
        if (clipboard.sourceField === fieldName) {
          // A quick click on the *source* field cancels the copy mode.
          setClipboard(null);
          toast({ title: 'Cópia cancelada.' });
        } else {
          // A quick click on a *different* field pastes the value.
          form.setValue(fieldName, clipboard.value, { shouldValidate: true });
          setClipboard(null); // Clear clipboard after pasting.
        }
      }
      // If clipboard is null, a short click just focuses the input as normal.
    }
    // If holdTimerRef.current is null here, it means a long press just finished. Do nothing on pointer up.
  };

  const handlePointerLeave = () => {
    // If the pointer leaves the input while holding, cancel the copy timer.
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  };


  const CopyableField = ({ fieldName, label }: { fieldName: keyof JointFormValues, label: string }) => (
    <FormItem>
      <FormLabel>{label}</FormLabel>
      <FormField
        control={form.control}
        name={fieldName}
        render={({ field }) => (
          <FormControl>
            <Input
              {...field}
              value={field.value ?? ''}
              onPointerDown={() => handlePointerDown(fieldName)}
              onPointerUp={() => handlePointerUp(fieldName)}
              onPointerLeave={handlePointerLeave}
              className={cn(
                'cursor-pointer transition-all duration-150',
                clipboard?.sourceField === fieldName
                  ? 'bg-blue-100 dark:bg-blue-900/50 ring-2 ring-blue-500'
                  : clipboard
                  ? 'hover:bg-blue-100/70 dark:hover:bg-blue-900/30'
                  : 'hover:bg-secondary'
              )}
            />
          </FormControl>
        )}
      />
      <FormMessage />
    </FormItem>
  );

  function onSubmit(data: JointFormValues) {
    if (!firestore) {
        toast({ variant: "destructive", title: "Erro de conexão", description: "Não foi possível conectar ao banco de dados."});
        return;
    }
    const jointDocRef = doc(firestore, 'projects', projectId, 'equipments', equipmentId, 'parts', partId, 'joints', joint.id);

    const toTimestampOrNull = (date: Date | undefined | null): Timestamp | null => {
        return date ? Timestamp.fromDate(date) : null;
    }

    const firestoreData = {
      ...joint, 
      name: data.name,
      rootCR: data.rootCR ?? "",
      rootStamp: data.rootStamp ?? "",
      rootDate: toTimestampOrNull(data.rootDate),
      rootEPS: data.rootEPS ?? "",
      fillingCR: data.fillingCR ?? "",
      fillingStamp: data.fillingStamp ?? "",
      fillingDate: toTimestampOrNull(data.fillingDate),
      fillingEPS: data.fillingEPS ?? "",
      finishingCR: data.finishingCR ?? "",
      finishingStamp: data.finishingStamp ?? "",
      finishingDate: toTimestampOrNull(data.finishingDate),
      finishingEPS: data.finishingEPS ?? "",
      va: { status: data.vaStatus, date: toTimestampOrNull(data.vaDate) },
      evs: { status: data.evsStatus, date: toTimestampOrNull(data.evsDate) },
      lp: { status: data.lpStatus, date: toTimestampOrNull(data.lpDate) },
      rx: { status: data.rxStatus, date: toTimestampOrNull(data.rxDate) },
      us: { status: data.usStatus, date: toTimestampOrNull(data.usDate) },
      status: data.status,
      observations: data.observations ?? "",
    };
    
    setDocumentNonBlocking(jointDocRef, firestoreData, { merge: true });

    toast({
      title: 'Salvo com sucesso!',
      description: 'As informações da junta foram atualizadas no Firestore.',
    });
    router.back();
  }

  const DatePickerField = ({ field }: { field: any }) => (
    <Popover>
      <PopoverTrigger asChild>
        <FormControl>
          <Button
            variant={"outline"}
            className={cn(
              "w-full pl-3 text-left font-normal",
              !field.value && "text-muted-foreground"
            )}
          >
            {field.value ? (
              format(field.value, "dd/MM/yyyy")
            ) : (
              <span>Selecione uma data</span>
            )}
            <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
          </Button>
        </FormControl>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          selected={field.value}
          onSelect={field.onChange}
          initialFocus
        />
      </PopoverContent>
    </Popover>
  );

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
        <Card>
          <CardHeader>
            <CardTitle>Informações Básicas</CardTitle>
          </CardHeader>
          <CardContent>
             <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Junta Nº</FormLabel>
                    <FormControl>
                      <Input placeholder="Ex: JUNTA-001" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
          </CardContent>
        </Card>
        
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          <Card>
            <CardHeader><CardTitle>Fase 1: Soldagem de Raiz</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <CopyableField fieldName="rootCR" label="CR de Raiz" />
              <CopyableField fieldName="rootStamp" label="Sinete de Raiz" />
              <CopyableField fieldName="rootEPS" label="EPS de Raiz" />
              <FormField control={form.control} name="rootDate" render={({ field }) => <FormItem className="flex flex-col"><FormLabel>Data de Raiz</FormLabel><DatePickerField field={field} /><FormMessage /></FormItem>} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Fase 2: Soldagem de Enchimento</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <CopyableField fieldName="fillingCR" label="CR de Enchimento" />
              <CopyableField fieldName="fillingStamp" label="Sinete de Enchimento" />
              <CopyableField fieldName="fillingEPS" label="EPS de Enchimento" />
              <FormField control={form.control} name="fillingDate" render={({ field }) => <FormItem className="flex flex-col"><FormLabel>Data de Enchimento</FormLabel><DatePickerField field={field} /><FormMessage /></FormItem>} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Fase 3: Soldagem de Acabamento</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <CopyableField fieldName="finishingCR" label="CR de Acabamento" />
              <CopyableField fieldName="finishingStamp" label="Sinete de Acabamento" />
              <CopyableField fieldName="finishingEPS" label="EPS de Acabamento" />
              <FormField control={form.control} name="finishingDate" render={({ field }) => <FormItem className="flex flex-col"><FormLabel>Data de Acabamento</FormLabel><DatePickerField field={field} /><FormMessage /></FormItem>} />
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader><CardTitle>Ensaios Não-Destrutivos (END)</CardTitle></CardHeader>
          <CardContent className="space-y-6">
            {(['va', 'evs', 'lp', 'rx', 'us'] as const).map((ndt, index) => {
              const labels: Record<string, string> = { va: 'Visual de Ajuste', evs: 'Ensaio Visual de Solda', lp: 'Líquidos Penetrantes', rx: 'Raio-X', us: 'Ultrassom' };
              return (
                <div key={ndt}>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <FormField
                      control={form.control}
                      name={`${ndt}Status` as 'vaStatus' | 'evsStatus' | 'lpStatus' | 'rxStatus' | 'usStatus'}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{labels[ndt]}: Status</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                            <SelectContent>{NDT_STATUSES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                          </Select>
                        </FormItem>
                      )}
                    />
                     <FormField
                        control={form.control}
                        name={`${ndt}Date` as 'vaDate' | 'evsDate' | 'lpDate' | 'rxDate' | 'usDate'}
                        render={({ field }) => (
                          <FormItem className="flex flex-col">
                            <FormLabel>Data</FormLabel>
                            <DatePickerField field={field} />
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                  </div>
                  {index < 4 && <Separator className="mt-6" />}
                </div>
              );
            })}
          </CardContent>
        </Card>

        <Card>
            <CardHeader><CardTitle>Consolidação</CardTitle></CardHeader>
            <CardContent className="space-y-4">
                 <FormField
                    control={form.control}
                    name="status"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Status Geral</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                          <SelectContent>{JOINT_STATUSES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                        </Select>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="observations"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Observações</FormLabel>
                        <FormControl><Textarea placeholder="Notas importantes do inspetor..." {...field} /></FormControl>
                      </FormItem>
                    )}
                  />
            </CardContent>
            <CardFooter className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => router.back()}>Cancelar</Button>
                <Button type="submit">Salvar Alterações</Button>
            </CardFooter>
        </Card>
      </form>
    </Form>
  );
}
