import Link from 'next/link';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { equipments } from '@/lib/data';
import { Factory, Cog, CheckCircle, AlertTriangle, Wrench, Clock, FileUp, FileDown } from 'lucide-react';

export default function DashboardPage() {
  const getEquipmentStats = (equipment: (typeof equipments)[0]) => {
    const partsCount = equipment.parts.length;
    const jointsCount = equipment.parts.reduce(
      (acc, part) => acc + part.joints.length,
      0
    );
    const approvedCount = equipment.parts.reduce(
      (acc, part) =>
        acc + part.joints.filter((j) => j.status === 'APROVADO').length,
      0
    );
    return { partsCount, jointsCount, approvedCount };
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Equipamentos</h1>
          <p className="text-muted-foreground">
            Gerencie e inspecione as juntas de solda dos equipamentos.
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
            <Button variant="outline" disabled>
                <FileUp className="mr-2" />
                Importar de Excel
            </Button>
            <Button variant="outline" disabled>
                <FileDown className="mr-2" />
                Exportar Dados
            </Button>
            <Button disabled>+ Novo Equipamento</Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {equipments.map((equipment) => {
          const { partsCount, jointsCount, approvedCount } =
            getEquipmentStats(equipment);
          return (
            <Card key={equipment.id}>
              <CardHeader>
                <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                        <Factory className="h-8 w-8 text-muted-foreground" />
                        <div>
                            <CardTitle>{equipment.name}</CardTitle>
                            <CardDescription>ID: {equipment.id}</CardDescription>
                        </div>
                    </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                 <div className="grid grid-cols-3 gap-4 text-center">
                    <div>
                        <p className="text-2xl font-bold">{partsCount}</p>
                        <p className="text-xs text-muted-foreground">Peças</p>
                    </div>
                     <div>
                        <p className="text-2xl font-bold">{jointsCount}</p>
                        <p className="text-xs text-muted-foreground">Juntas</p>
                    </div>
                     <div>
                        <p className="text-2xl font-bold">{approvedCount}</p>
                        <p className="text-xs text-muted-foreground">Aprovadas</p>
                    </div>
                 </div>
              </CardContent>
              <CardFooter className="flex justify-end gap-2">
                 <Button variant="outline" size="sm" asChild>
                    <Link href={`/dashboard/equipment/${equipment.id}`}>
                        Ver Peças
                    </Link>
                </Button>
                 <Button size="sm" disabled>
                    Editar
                </Button>
              </CardFooter>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
