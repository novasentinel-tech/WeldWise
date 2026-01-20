'use client';

import { notFound } from 'next/navigation';
import { Skeleton } from '@/components/ui/skeleton';
import { AiRecommendationDialog } from '@/components/ai-recommendation-dialog';
import { Button } from '@/components/ui/button';
import { JointForm } from './_components/joint-form';
import { useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
import type { Joint } from '@/lib/types';


export default function JointDetailPage({
  params,
}: {
  params: { equipmentId: string; partId: string; jointId: string };
}) {
  const firestore = useFirestore();

  const jointDocRef = useMemoFirebase(() => 
    firestore 
      ? doc(firestore, 'equipments', params.equipmentId, 'parts', params.partId, 'joints', params.jointId) 
      : null
  , [firestore, params]);

  const { data: joint, isLoading } = useDoc<Joint>(jointDocRef);

  if (isLoading) {
    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                 <div>
                    <Skeleton className="h-8 w-72" />
                    <Skeleton className="mt-2 h-4 w-96" />
                </div>
                <div className="flex gap-2">
                    <Skeleton className="h-10 w-44" />
                    <Skeleton className="h-10 w-24" />
                </div>
            </div>
            <div className="space-y-8">
                <Skeleton className="h-24 w-full" />
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    <Skeleton className="h-72 w-full" />
                    <Skeleton className="h-72 w-full" />
                    <Skeleton className="h-72 w-full" />
                </div>
                 <Skeleton className="h-96 w-full" />
                 <Skeleton className="h-48 w-full" />
            </div>
        </div>
    )
  }

  if (!joint) {
    notFound();
  }

  return (
    <div className="space-y-6">
       <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Editar Junta: {joint.name}</h1>
          <p className="text-muted-foreground">
            Atualize as informações de soldagem e os resultados dos ensaios.
          </p>
        </div>
        <div className="flex flex-shrink-0 gap-2">
            <AiRecommendationDialog joint={joint} />
            <Button variant="destructive" disabled>Deletar</Button>
        </div>
      </div>
      
      <JointForm 
        joint={joint} 
        equipmentId={params.equipmentId}
        partId={params.partId}
       />

    </div>
  );
}


// A sub-component file for the form
const fs = require('fs');
const path = require('path');

const componentDir = path.join(process.cwd(), 'src/app/dashboard/equipment/[equipmentId]/parts/[partId]/joints/[jointId]/_components');
if (!fs.existsSync(componentDir)) {
    fs.mkdirSync(componentDir, { recursive: true });
}

fs.writeFileSync(path.join(componentDir, 'joint-form.tsx'), `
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

const NDT_STATUSES: NDTStatus[] = ['Aprovado', 'Reprovado', 'Pendente'];
const JOINT_STATUSES: JointStatus[] = ['APROVADO', 'REJEITADO', 'PENDENTE', 'REPARADO'];

const formSchema = z.object({
  name: z.string().min(1, 'Nome da junta é obrigatório'),
  
  rootCR: z.string().optional(),
  rootStamp: z.string().optional(),
  rootDate: z.date().optional(),
  rootEPS: z.string().optional(),

  fillingCR: z.string().optional(),
  fillingStamp: z.string().optional(),
  fillingDate: z.date().optional(),
  fillingEPS: z.string().optional(),

  finishingCR: z.string().optional(),
  finishingStamp: z.string().optional(),
  finishingDate: z.date().optional(),
  finishingEPS: z.string().optional(),
  
  vaStatus: z.enum([...NDT_STATUSES, '']),
  vaDate: z.date().optional(),
  evsStatus: z.enum([...NDT_STATUSES, '']),
  evsDate: z.date().optional(),
  lpStatus: z.enum([...NDT_STATUSES, '']),
  lpDate: z.date().optional(),
  rxStatus: z.enum([...NDT_STATUSES, '']),
  rxDate: z.date().optional(),
  usStatus: z.enum([...NDT_STATUSES, '']),
  usDate: z.date().optional(),

  status: z.enum([...JOINT_STATUSES, '']),
  observations: z.string().optional(),
});

type JointFormValues = z.infer<typeof formSchema>;

interface JointFormProps {
    joint: Joint;
    equipmentId: string;
    partId: string;
}

export function JointForm({ joint, equipmentId, partId }: JointFormProps) {
  const { toast } = useToast();
  const router = useRouter();
  const firestore = useFirestore();

  const parseDate = (date: string | Timestamp | undefined): Date | undefined => {
    if (!date) return undefined;
    if (date instanceof Timestamp) return date.toDate();
    if (typeof date === 'string') return new Date(date);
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
      vaStatus: joint.va.status || '',
      vaDate: parseDate(joint.va.date),
      evsStatus: joint.evs.status || '',
      evsDate: parseDate(joint.evs.date),
      lpStatus: joint.lp.status || '',
      lpDate: parseDate(joint.lp.date),
      rxStatus: joint.rx.status || '',
      rxDate: parseDate(joint.rx.date),
      usStatus: joint.us.status || '',
      usDate: parseDate(joint.us.date),
      status: joint.status || '',
      observations: joint.observations,
    },
  });

  function onSubmit(data: JointFormValues) {
    const jointDocRef = doc(firestore, 'equipments', equipmentId, 'parts', partId, 'joints', joint.id);

    const dateToString = (date: Date | undefined) => date ? format(date, 'yyyy-MM-dd') : '';

    const firestoreData = {
      ...joint, // Preserve existing fields not in the form
      name: data.name,
      rootCR: data.rootCR,
      rootStamp: data.rootStamp,
      rootDate: dateToString(data.rootDate),
      rootEPS: data.rootEPS,
      fillingCR: data.fillingCR,
      fillingStamp: data.fillingStamp,
      fillingDate: dateToString(data.fillingDate),
      fillingEPS: data.fillingEPS,
      finishingCR: data.finishingCR,
      finishingStamp: data.finishingStamp,
      finishingDate: dateToString(data.finishingDate),
      finishingEPS: data.finishingEPS,
      va: { status: data.vaStatus, date: dateToString(data.vaDate) },
      evs: { status: data.evsStatus, date: dateToString(data.evsDate) },
      lp: { status: data.lpStatus, date: dateToString(data.lpDate) },
      rx: { status: data.rxStatus, date: dateToString(data.rxDate) },
      us: { status: data.usStatus, date: dateToString(data.usDate) },
      status: data.status,
      observations: data.observations,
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
              <FormField name="rootCR" render={({ field }) => <FormItem><FormLabel>CR de Raiz</FormLabel><FormControl><Input {...field} /></FormControl></FormItem>} />
              <FormField name="rootStamp" render={({ field }) => <FormItem><FormLabel>Sinete de Raiz</FormLabel><FormControl><Input {...field} /></FormControl></FormItem>} />
              <FormField name="rootEPS" render={({ field }) => <FormItem><FormLabel>EPS de Raiz</FormLabel><FormControl><Input {...field} className="font-code" /></FormControl></FormItem>} />
              <FormField control={form.control} name="rootDate" render={({ field }) => <FormItem className="flex flex-col"><FormLabel>Data de Raiz</FormLabel><DatePickerField field={field} /><FormMessage /></FormItem>} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Fase 2: Soldagem de Enchimento</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <FormField name="fillingCR" render={({ field }) => <FormItem><FormLabel>CR de Enchimento</FormLabel><FormControl><Input {...field} /></FormControl></FormItem>} />
              <FormField name="fillingStamp" render={({ field }) => <FormItem><FormLabel>Sinete de Enchimento</FormLabel><FormControl><Input {...field} /></FormControl></FormItem>} />
              <FormField name="fillingEPS" render={({ field }) => <FormItem><FormLabel>EPS de Enchimento</FormLabel><FormControl><Input {...field} className="font-code" /></FormControl></FormItem>} />
              <FormField control={form.control} name="fillingDate" render={({ field }) => <FormItem className="flex flex-col"><FormLabel>Data de Enchimento</FormLabel><DatePickerField field={field} /><FormMessage /></FormItem>} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Fase 3: Soldagem de Acabamento</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <FormField name="finishingCR" render={({ field }) => <FormItem><FormLabel>CR de Acabamento</FormLabel><FormControl><Input {...field} /></FormControl></FormItem>} />
              <FormField name="finishingStamp" render={({ field }) => <FormItem><FormLabel>Sinete de Acabamento</FormLabel><FormControl><Input {...field} /></FormControl></FormItem>} />
              <FormField name="finishingEPS" render={({ field }) => <FormItem><FormLabel>EPS de Acabamento</FormLabel><FormControl><Input {...field} className="font-code" /></FormControl></FormItem>} />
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
                      name={\`\${ndt}Status\` as 'vaStatus' | 'evsStatus' | 'lpStatus' | 'rxStatus' | 'usStatus'}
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
                        name={\`\${ndt}Date\` as 'vaDate' | 'evsDate' | 'lpDate' | 'rxDate' | 'usDate'}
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
`);
