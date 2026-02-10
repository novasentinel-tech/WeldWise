'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, type Control, type UseFormSetValue } from 'react-hook-form';
import * as z from 'zod';
import { format } from 'date-fns';
import { CalendarIcon, Copy, ClipboardPaste, Loader2 } from 'lucide-react';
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
import { useFirestore } from '@/firebase';
import { doc, Timestamp, setDoc } from 'firebase/firestore';
import React, { useState } from 'react';
import { useJointStore } from '@/store/joint.store';

const NDT_STATUSES: NDTStatus[] = ['Aprovado', 'Reprovado', 'Pendente', 'N/A'];
const JOINT_STATUSES: JointStatus[] = ['APROVADO', 'REJEITADO', 'PENDENTE', 'REPARADO', 'EM ANDAMENTO'];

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
  pmStatus: z.enum([...NDT_STATUSES, '']),
  pmDate: z.date().optional().nullable(),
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

const DatePickerField = ({ field, onSelect }: { field: any, onSelect?: (date: Date | undefined) => void }) => (
  <Popover>
    <PopoverTrigger asChild>
      <FormControl>
        <Button
          variant={"outline"}
          className={cn(
            "w-full pl-3 text-left font-normal justify-start",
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
        onSelect={onSelect || field.onChange}
        initialFocus
      />
    </PopoverContent>
  </Popover>
);

type FieldWithCopyPasteProps = {
  control: Control<JointFormValues>;
  setValue: UseFormSetValue<JointFormValues>;
  clipboard: string | Date | null;
  setClipboard: (value: string | Date | null) => void;
  toast: (props: any) => void;
  fieldName: keyof JointFormValues;
  label: string;
};

const FieldWithCopyPaste = ({
  control,
  setValue,
  clipboard,
  setClipboard,
  toast,
  fieldName,
  label,
}: FieldWithCopyPasteProps) => (
  <FormField
    control={control}
    name={fieldName}
    render={({ field }) => (
      <FormItem>
        <FormLabel>{label}</FormLabel>
        <div className="flex items-center gap-2">
          <FormControl>
            <Input {...field} value={field.value ?? ''} />
          </FormControl>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="h-9 w-9 flex-shrink-0"
            onClick={() => {
              const value = field.value;
              if (typeof value === 'string' && value.trim()) {
                setClipboard(value);
                toast({ title: 'Copiado!', description: `"${value}" pronto para colar.` });
              } else {
                toast({ variant: 'destructive', title: 'Campo Vazio', description: 'Não há nada para copiar.' });
              }
            }}
          >
            <Copy className="h-4 w-4" />
            <span className="sr-only">Copiar {label}</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="h-9 w-9 flex-shrink-0"
            disabled={clipboard === null || typeof clipboard !== 'string'}
            onClick={() => {
              if (typeof clipboard === 'string') {
                setValue(fieldName, clipboard, { shouldValidate: true });
              }
            }}
          >
            <ClipboardPaste className="h-4 w-4" />
            <span className="sr-only">Colar em {label}</span>
          </Button>
        </div>
        <FormMessage />
      </FormItem>
    )}
  />
);


export function JointForm({ joint, projectId, equipmentId, partId }: JointFormProps) {
  const { toast } = useToast();
  const router = useRouter();
  const firestore = useFirestore();
  const [isSaving, setIsSaving] = useState(false);
  const [clipboard, setClipboard] = useState<string | Date | null>(null);
  const invalidatePart = useJointStore(s => s.invalidatePart);

  const parseDate = (date: Timestamp | null | undefined): Date | undefined => {
    if (!date) return undefined;
    if (date instanceof Timestamp) return date.toDate();
    return undefined;
  };
  
  const form = useForm<JointFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: joint.name,
      rootCR: joint.rootCR ?? '',
      rootStamp: joint.rootStamp ?? '',
      rootDate: parseDate(joint.rootDate),
      rootEPS: joint.rootEPS ?? '',
      fillingCR: joint.fillingCR ?? '',
      fillingStamp: joint.fillingStamp ?? '',
      fillingDate: parseDate(joint.fillingDate),
      fillingEPS: joint.fillingEPS ?? '',
      finishingCR: joint.finishingCR ?? '',
      finishingStamp: joint.finishingStamp ?? '',
      finishingDate: parseDate(joint.finishingDate),
      finishingEPS: joint.finishingEPS ?? '',
      vaStatus: joint.va?.status || '',
      vaDate: parseDate(joint.va?.date),
      evsStatus: joint.evs?.status || '',
      evsDate: parseDate(joint.evs?.date),
      lpStatus: joint.lp?.status || '',
      lpDate: parseDate(joint.lp?.date),
      pmStatus: joint.pm?.status || '',
      pmDate: parseDate(joint.pm?.date),
      rxStatus: joint.rx?.status || '',
      rxDate: parseDate(joint.rx?.date),
      usStatus: joint.us?.status || '',
      usDate: parseDate(joint.us?.date),
      status: joint.status || '',
      observations: joint.observations ?? '',
    },
  });

  const createDateSelectHandler = (
    field: any,
    statusFieldName: keyof JointFormValues
  ) => (date: Date | undefined) => {
    field.onChange(date);
    if (date) {
      const currentStatus = form.getValues(statusFieldName);
      if (currentStatus === 'Pendente' || currentStatus === '') {
        form.setValue(statusFieldName, 'Aprovado', { shouldValidate: true, shouldDirty: true });
      }
    }
  };


  async function onSubmit(data: JointFormValues) {
    if (!firestore) {
        toast({ variant: "destructive", title: "Erro de conexão", description: "Não foi possível conectar ao banco de dados."});
        return;
    }
    setIsSaving(true);
    
    const updatedData = { ...data };

    const ndtFields: {date: keyof JointFormValues, status: keyof JointFormValues}[] = [
      { date: 'vaDate', status: 'vaStatus' },
      { date: 'evsDate', status: 'evsStatus' },
      { date: 'lpDate', status: 'lpStatus' },
      { date: 'pmDate', status: 'pmStatus' },
      { date: 'rxDate', status: 'rxStatus' },
      { date: 'usDate', status: 'usStatus' },
    ];
    
    ndtFields.forEach(({ date, status }) => {
        if (updatedData[date] && (updatedData[status] === 'Pendente' || updatedData[status] === '')) {
            (updatedData[status] as any) = 'Aprovado';
        }
    });

    const toTimestampOrNull = (date: Date | undefined | null): Timestamp | null => {
        return date ? Timestamp.fromDate(date) : null;
    }

    const firestoreData = {
        projectId: joint.projectId,
        equipmentId: joint.equipmentId,
        partId: joint.partId,
        name: updatedData.name,
        rootCR: updatedData.rootCR ?? "",
        rootStamp: updatedData.rootStamp ?? "",
        rootDate: toTimestampOrNull(updatedData.rootDate),
        rootEPS: updatedData.rootEPS ?? "",
        fillingCR: updatedData.fillingCR ?? "",
        fillingStamp: updatedData.fillingStamp ?? "",
        fillingDate: toTimestampOrNull(updatedData.fillingDate),
        fillingEPS: updatedData.fillingEPS ?? "",
        finishingCR: updatedData.finishingCR ?? "",
        finishingStamp: updatedData.finishingStamp ?? "",
        finishingDate: toTimestampOrNull(updatedData.finishingDate),
        finishingEPS: updatedData.finishingEPS ?? "",
        va: { status: updatedData.vaStatus || 'Pendente', date: toTimestampOrNull(updatedData.vaDate) },
        evs: { status: updatedData.evsStatus || 'Pendente', date: toTimestampOrNull(updatedData.evsDate) },
        lp: { status: updatedData.lpStatus || 'Pendente', date: toTimestampOrNull(updatedData.lpDate) },
        pm: { status: updatedData.pmStatus || 'Pendente', date: toTimestampOrNull(updatedData.pmDate) },
        rx: { status: updatedData.rxStatus || 'Pendente', date: toTimestampOrNull(updatedData.rxDate) },
        us: { status: updatedData.usStatus || 'Pendente', date: toTimestampOrNull(updatedData.usDate) },
        status: updatedData.status || 'PENDENTE',
        observations: updatedData.observations ?? "",
    };
    
    try {
        const jointDocRef = doc(firestore, 'projects', projectId, 'equipments', equipmentId, 'parts', partId, 'joints', joint.id);
        await setDoc(jointDocRef, firestoreData);

        toast({
          title: 'Salvo com sucesso!',
          description: 'As informações da junta foram atualizadas.',
        });
        
        invalidatePart(partId);
        
        router.back();
    } catch (error) {
        console.error("Failed to save joint:", error);
        toast({
            variant: "destructive",
            title: "Erro ao Salvar",
            description: "Não foi possível salvar as alterações. Tente novamente.",
        });
    } finally {
        setIsSaving(false);
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
        <Card>
          <CardHeader>
            <CardTitle>Informações Básicas</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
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
            <Separator />
            <div>
              <h3 className="mb-4 text-base font-medium">Inspeção Visual de Ajuste (VA)</h3>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="vaStatus"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Status</FormLabel>
                      <div className="flex items-center gap-2">
                        <div className="flex-grow">
                          <Select onValueChange={field.onChange} value={field.value ?? ''}>
                            <FormControl><SelectTrigger><SelectValue placeholder="Selecione um status" /></SelectTrigger></FormControl>
                            <SelectContent>{NDT_STATUSES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                          </Select>
                        </div>
                        <Button type="button" variant="outline" size="icon" className="h-9 w-9 flex-shrink-0" onClick={() => {
                          const value = field.value;
                          if (typeof value === 'string' && value.trim()) {
                            setClipboard(value);
                            toast({ title: 'Copiado!', description: `Status "${value}" pronto para colar.` });
                          } else {
                            toast({ variant: 'destructive', title: 'Campo Vazio', description: 'Não há nada para copiar.' });
                          }
                        }}><Copy className="h-4 w-4" /></Button>
                        <Button type="button" variant="outline" size="icon" className="h-9 w-9 flex-shrink-0"
                          disabled={clipboard === null || typeof clipboard !== 'string' || !NDT_STATUSES.includes(clipboard as NDTStatus)}
                          onClick={() => {
                            if (typeof clipboard === 'string') {
                              form.setValue(field.name, clipboard, { shouldValidate: true });
                            }
                          }}><ClipboardPaste className="h-4 w-4" /></Button>
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="vaDate"
                  render={({ field }) => (
                    <FormItem className="flex flex-col">
                      <FormLabel>Data</FormLabel>
                      <div className="flex items-center gap-2">
                        <div className="flex-grow">
                           <DatePickerField
                            field={field}
                            onSelect={createDateSelectHandler(field, 'vaStatus')}
                          />
                        </div>
                        <Button type="button" variant="outline" size="icon" className="h-9 w-9 flex-shrink-0" onClick={() => {
                          const value = field.value;
                          if (value instanceof Date) {
                            setClipboard(value);
                            toast({ title: 'Copiado!', description: `Data "${format(value, "dd/MM/yyyy")}" pronta para colar.` });
                          } else {
                            toast({ variant: 'destructive', title: 'Campo Vazio', description: 'Não há nada para copiar.' });
                          }
                        }}><Copy className="h-4 w-4" /></Button>
                        <Button type="button" variant="outline" size="icon" className="h-9 w-9 flex-shrink-0"
                          disabled={clipboard === null || !(clipboard instanceof Date)}
                          onClick={() => {
                            if (clipboard instanceof Date) {
                              form.setValue(field.name, clipboard, { shouldValidate: true });
                            }
                          }}><ClipboardPaste className="h-4 w-4" /></Button>
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>
          </CardContent>
        </Card>
        
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          <Card>
            <CardHeader><CardTitle>Fase 1: Soldagem de Raiz</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <FieldWithCopyPaste control={form.control} setValue={form.setValue} clipboard={clipboard} setClipboard={setClipboard} toast={toast} fieldName="rootCR" label="CR de Raiz" />
              <FieldWithCopyPaste control={form.control} setValue={form.setValue} clipboard={clipboard} setClipboard={setClipboard} toast={toast} fieldName="rootStamp" label="Sinete de Raiz" />
              <FieldWithCopyPaste control={form.control} setValue={form.setValue} clipboard={clipboard} setClipboard={setClipboard} toast={toast} fieldName="rootEPS" label="EPS de Raiz" />
              <FormField control={form.control} name="rootDate" render={({ field }) => <FormItem className="flex flex-col"><FormLabel>Data de Raiz</FormLabel><DatePickerField field={field} /><FormMessage /></FormItem>} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Fase 2: Soldagem de Enchimento</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <FieldWithCopyPaste control={form.control} setValue={form.setValue} clipboard={clipboard} setClipboard={setClipboard} toast={toast} fieldName="fillingCR" label="CR de Enchimento" />
              <FieldWithCopyPaste control={form.control} setValue={form.setValue} clipboard={clipboard} setClipboard={setClipboard} toast={toast} fieldName="fillingStamp" label="Sinete de Enchimento" />
              <FieldWithCopyPaste control={form.control} setValue={form.setValue} clipboard={clipboard} setClipboard={setClipboard} toast={toast} fieldName="fillingEPS" label="EPS de Enchimento" />
              <FormField control={form.control} name="fillingDate" render={({ field }) => <FormItem className="flex flex-col"><FormLabel>Data de Enchimento</FormLabel><DatePickerField field={field} /><FormMessage /></FormItem>} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Fase 3: Soldagem de Acabamento</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <FieldWithCopyPaste control={form.control} setValue={form.setValue} clipboard={clipboard} setClipboard={setClipboard} toast={toast} fieldName="finishingCR" label="CR de Acabamento" />
              <FieldWithCopyPaste control={form.control} setValue={form.setValue} clipboard={clipboard} setClipboard={setClipboard} toast={toast} fieldName="finishingStamp" label="Sinete de Acabamento" />
              <FieldWithCopyPaste control={form.control} setValue={form.setValue} clipboard={clipboard} setClipboard={setClipboard} toast={toast} fieldName="finishingEPS" label="EPS de Acabamento" />
              <FormField control={form.control} name="finishingDate" render={({ field }) => <FormItem className="flex flex-col"><FormLabel>Data de Acabamento</FormLabel><DatePickerField field={field} /><FormMessage /></FormItem>} />
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader><CardTitle>Ensaios Não-Destrutivos (END)</CardTitle></CardHeader>
          <CardContent className="space-y-6">
            {(['evs', 'lp', 'pm', 'rx', 'us'] as const).map((ndt, index) => {
              const labels: Record<string, string> = { va: 'Visual de Ajuste', evs: 'Ensaio Visual de Solda', lp: 'Líquidos Penetrantes', pm: 'Partícula Magnética', rx: 'Raio-X', us: 'Ultrassom' };
              return (
                <div key={ndt}>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <FormField
                      control={form.control}
                      name={`${ndt}Status` as 'vaStatus' | 'evsStatus' | 'lpStatus' | 'pmStatus' | 'rxStatus' | 'usStatus'}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{labels[ndt]}: Status</FormLabel>
                            <div className="flex items-center gap-2">
                                <div className="flex-grow">
                                    <Select onValueChange={field.onChange} value={field.value ?? ''}>
                                        <FormControl><SelectTrigger><SelectValue placeholder="Selecione um status" /></SelectTrigger></FormControl>
                                        <SelectContent>{NDT_STATUSES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                                    </Select>
                                </div>
                                <Button type="button" variant="outline" size="icon" className="h-9 w-9 flex-shrink-0" onClick={() => {
                                    const value = field.value;
                                    if (typeof value === 'string' && value.trim()) {
                                        setClipboard(value);
                                        toast({ title: 'Copiado!', description: `Status "${value}" pronto para colar.` });
                                    } else {
                                        toast({ variant: 'destructive', title: 'Campo Vazio', description: 'Não há nada para copiar.' });
                                    }
                                }}><Copy className="h-4 w-4" /></Button>
                                <Button type="button" variant="outline" size="icon" className="h-9 w-9 flex-shrink-0"
                                    disabled={clipboard === null || typeof clipboard !== 'string' || !NDT_STATUSES.includes(clipboard as NDTStatus)}
                                    onClick={() => {
                                        if (typeof clipboard === 'string') {
                                            form.setValue(field.name, clipboard, { shouldValidate: true });
                                        }
                                    }}><ClipboardPaste className="h-4 w-4" /></Button>
                            </div>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                     <FormField
                        control={form.control}
                        name={`${ndt}Date` as 'vaDate' | 'evsDate' | 'lpDate' | 'pmDate' | 'rxDate' | 'usDate'}
                        render={({ field }) => (
                            <FormItem className="flex flex-col">
                                <FormLabel>Data</FormLabel>
                                <div className="flex items-center gap-2">
                                    <div className="flex-grow">
                                        <DatePickerField
                                            field={field}
                                            onSelect={createDateSelectHandler(field, `${ndt}Status` as keyof JointFormValues)}
                                        />
                                    </div>
                                    <Button type="button" variant="outline" size="icon" className="h-9 w-9 flex-shrink-0" onClick={() => {
                                        const value = field.value;
                                        if (value instanceof Date) {
                                            setClipboard(value);
                                            toast({ title: 'Copiado!', description: `Data "${format(value, "dd/MM/yyyy")}" pronta para colar.` });
                                        } else {
                                            toast({ variant: 'destructive', title: 'Campo Vazio', description: 'Não há nada para copiar.' });
                                        }
                                    }}><Copy className="h-4 w-4" /></Button>
                                    <Button type="button" variant="outline" size="icon" className="h-9 w-9 flex-shrink-0"
                                        disabled={clipboard === null || !(clipboard instanceof Date)}
                                        onClick={() => {
                                            if (clipboard instanceof Date) {
                                                form.setValue(field.name, clipboard, { shouldValidate: true });
                                            }
                                        }}><ClipboardPaste className="h-4 w-4" /></Button>
                                </div>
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
                        <Select onValueChange={field.onChange} value={field.value ?? ''}>
                          <FormControl><SelectTrigger><SelectValue placeholder="Selecione um status" /></SelectTrigger></FormControl>
                          <SelectContent>{JOINT_STATUSES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="observations"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Observações</FormLabel>
                        <FormControl><Textarea placeholder="Notas importantes do inspetor..." {...field} value={field.value ?? ''} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
            </CardContent>
            <CardFooter className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => router.back()}>Cancelar</Button>
                <Button type="submit" disabled={isSaving}>
                  {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Salvar Alterações
                </Button>
            </CardFooter>
        </Card>
      </form>
    </Form>
  );
}
