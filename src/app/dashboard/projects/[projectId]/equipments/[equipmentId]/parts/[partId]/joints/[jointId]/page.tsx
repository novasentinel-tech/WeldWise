'use client';

import { notFound, useParams } from 'next/navigation';
import Link from 'next/link';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { JointForm } from './_components/joint-form';
import { PanelLeftClose, PanelLeftOpen, Wand2, ArrowLeft, Trash2 } from 'lucide-react';
import { AiRecommendationDialog } from '@/components/ai-recommendation-dialog';
import { DeleteJointDialog } from '@/components/delete-joint-dialog';
import { useJointStore } from '@/store/joint.store';
import { useEffect } from 'react';
import { fetchJoints } from '@/domains/joints/joint.service';
import { useSidebar } from '@/components/ui/sidebar';
import { useAuthStore } from '@/store/auth.store';

export default function JointDetailPage() {
  const params = useParams<{ projectId: string, equipmentId: string; partId: string; jointId: string }>();
  const { projectId, equipmentId, partId, jointId } = params;
  const { state: sidebarState, toggleSidebar } = useSidebar();
  const user = useAuthStore(s => s.user);

  const joint = useJointStore(s => s.jointsByPart[partId as string]?.find(j => j.id === jointId));
  const setJoints = useJointStore(s => s.setJoints);
  const isPartLoaded = useJointStore(s => s.jointsByPart[partId as string] !== undefined);

  useEffect(() => {
    if (!isPartLoaded) {
      async function load() {
        const fetchedJoints = await fetchJoints(projectId as string, equipmentId as string, partId as string);
        setJoints(partId as string, fetchedJoints);
      }
      load();
    }
  }, [isPartLoaded, projectId, equipmentId, partId, setJoints]);


  const isLoading = !joint && !isPartLoaded;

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
                    <Skeleton className="h-10 w-10 hidden lg:block" />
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
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" asChild>
            <Link href={`/dashboard/projects/${projectId}/equipments/${equipmentId}/parts/${partId}`}>
              <ArrowLeft />
              <span className="sr-only">Voltar para juntas</span>
            </Link>
          </Button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Editar Junta: {joint.name}</h1>
            <p className="text-muted-foreground">
              Atualize as informações de soldagem e os resultados dos ensaios.
            </p>
          </div>
        </div>
        <div className="flex flex-shrink-0 flex-wrap items-center gap-2">
            <AiRecommendationDialog joint={joint}>
                <Button variant="outline">
                    <Wand2 className="mr-2 h-4 w-4" />
                    Recomendações da IA
                </Button>
            </AiRecommendationDialog>
            <Button variant="outline" size="icon" onClick={toggleSidebar} className="hidden lg:inline-flex">
              {sidebarState === 'expanded' ? <PanelLeftClose /> : <PanelLeftOpen />}
              <span className="sr-only">Toggle Sidebar</span>
            </Button>
            {user?.role === 'Admin' && (
              <DeleteJointDialog
                  projectId={projectId as string}
                  equipmentId={equipmentId as string}
                  partId={partId as string}
                  jointId={jointId as string}
                  jointName={joint.name}
              />
            )}
        </div>
      </div>
      
      <JointForm 
        joint={joint}
        projectId={projectId as string}
        equipmentId={equipmentId as string}
        partId={partId as string}
       />

    </div>
  );
}
