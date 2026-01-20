import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { equipments } from '@/lib/data';
import { Cog, CheckCircle, AlertTriangle, Wrench, Clock, ChevronsRight } from 'lucide-react';
import type { JointStatus } from '@/lib/types';

export default function EquipmentPartsPage({
  params,
}: {
  params: { equipmentId: string };
}) {
  const equipment = equipments.find((e) => e.id === params.equipmentId);

  if (!equipment) {
    notFound();
  }

  const getPartStats = (part: (typeof equipment.parts)[0]) => {
    const stats: Record<JointStatus, number> = {
      APROVADO: 0,
      REJEITADO: 0,
      PENDENTE: 0,
      REPARADO: 0,
    };
    part.joints.forEach((joint) => {
      stats[joint.status]++;
    });
    return {
      jointsCount: part.joints.length,
      ...stats,
    };
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Peças de {equipment.name}</h1>
          <p className="text-muted-foreground">
            Selecione uma peça para ver as juntas de solda associadas.
          </p>
        </div>
         <Button disabled>+ Nova Peça</Button>
      </div>
      
      {equipment.parts.length > 0 ? (
        <div className="space-y-4">
          {equipment.parts.map((part) => {
            const stats = getPartStats(part);
            return (
              <Card key={part.id}>
                <div className="flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-4">
                    <Cog className="h-8 w-8 flex-shrink-0 text-muted-foreground" />
                    <div>
                      <h3 className="font-semibold">{part.name}</h3>
                      <p className="text-sm text-muted-foreground">
                        {stats.jointsCount} juntas
                      </p>
                    </div>
                  </div>
                   <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                    <Badge variant={stats.APROVADO > 0 ? 'default' : 'secondary'} className="gap-2">
                        <CheckCircle className="h-3.5 w-3.5"/>
                        <span>{stats.APROVADO} Aprov.</span>
                    </Badge>
                     <Badge variant={stats.PENDENTE > 0 ? 'secondary' : 'outline'} className="gap-2">
                        <Clock className="h-3.5 w-3.5"/>
                        <span>{stats.PENDENTE} Pend.</span>
                    </Badge>
                     <Badge variant={stats.REPARADO > 0 ? 'outline' : 'secondary'} className="gap-2 border-yellow-500/50 text-yellow-600">
                        <Wrench className="h-3.5 w-3.5"/>
                        <span>{stats.REPARADO} Rep.</span>
                    </Badge>
                    <Badge variant={stats.REJEITADO > 0 ? 'destructive' : 'secondary'} className="gap-2">
                        <AlertTriangle className="h-3.5 w-3.5"/>
                        <span>{stats.REJEITADO} Rej.</span>
                    </Badge>
                  </div>
                  <Button asChild>
                    <Link href={`/dashboard/equipment/${equipment.id}/parts/${part.id}`}>
                      Ver Juntas <ChevronsRight className="ml-2 h-4 w-4" />
                    </Link>
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
         <Card className="flex flex-col items-center justify-center p-10 text-center">
            <CardHeader>
                <div className="mx-auto rounded-full bg-secondary p-4">
                    <Cog className="h-12 w-12 text-muted-foreground" />
                </div>
                <CardTitle className="mt-4">Nenhuma peça encontrada</CardTitle>
                <CardDescription>Este equipamento ainda não possui peças cadastradas.</CardDescription>
            </CardHeader>
            <CardContent>
                 <Button disabled>+ Adicionar Primeira Peça</Button>
            </CardContent>
        </Card>
      )}

    </div>
  );
}
