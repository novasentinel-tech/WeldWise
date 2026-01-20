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
  const { equipmentId, partId, jointId } = params;

  const jointDocRef = useMemoFirebase(() => 
    firestore 
      ? doc(firestore, 'equipments', equipmentId, 'parts', partId, 'joints', jointId) 
      : null
  , [firestore, equipmentId, partId, jointId]);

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
