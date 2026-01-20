'use client'; 

import Link from 'next/link';
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
  CardContent,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Factory, FileUp, FileDown, AlertTriangle } from 'lucide-react';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query } from 'firebase/firestore';
import type { Equipment } from '@/lib/types';
import { AddEquipmentDialog } from '@/components/add-equipment-dialog';

export default function DashboardPage() {
  const firestore = useFirestore();

  const equipmentsQuery = useMemoFirebase(() => 
    firestore ? query(collection(firestore, 'equipments')) : null
  , [firestore]);

  const { data: equipments, isLoading, error } = useCollection<Equipment>(equipmentsQuery);
  
  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <Skeleton className="h-8 w-48" />
            <Skeleton className="mt-2 h-4 w-72" />
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Skeleton className="h-10 w-40" />
            <Skeleton className="h-10 w-36" />
            <Skeleton className="h-10 w-44" />
          </div>
        </div>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[...Array(3)].map((_, i) => (
             <Card key={i}>
                <CardHeader>
                    <div className="flex items-center gap-3">
                        <Skeleton className="h-8 w-8" />
                        <div>
                            <Skeleton className="h-6 w-32" />
                            <Skeleton className="mt-1 h-4 w-24" />
                        </div>
                    </div>
                </CardHeader>
                <CardContent><Skeleton className="h-10 w-full" /></CardContent>
                <CardFooter className="flex justify-end gap-2">
                    <Skeleton className="h-9 w-24" />
                    <Skeleton className="h-9 w-20" />
                </CardFooter>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
        <Card className="flex flex-col items-center justify-center p-10 text-center">
            <CardHeader>
                <div className="mx-auto rounded-full bg-destructive/10 p-4">
                    <AlertTriangle className="h-12 w-12 text-destructive" />
                </div>
                <CardTitle className="mt-4">Erro ao carregar dados</CardTitle>
                <CardDescription>{error.message}</CardDescription>
            </CardHeader>
        </Card>
    )
  }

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
            <AddEquipmentDialog>
              <Button>+ Novo Equipamento</Button>
            </AddEquipmentDialog>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {equipments && equipments.length > 0 ? (
            equipments.map((equipment) => {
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
                <CardContent>
                    <p className="text-sm text-muted-foreground">
                        Visualize as peças e juntas de solda para este equipamento.
                    </p>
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
            })
        ) : (
             <Card className="md:col-span-2 lg:col-span-3 flex flex-col items-center justify-center p-10 text-center">
                <CardHeader>
                    <div className="mx-auto rounded-full bg-secondary p-4">
                        <Factory className="h-12 w-12 text-muted-foreground" />
                    </div>
                    <CardTitle className="mt-4">Nenhum equipamento encontrado</CardTitle>
                    <CardDescription>
                       Comece adicionando seu primeiro equipamento para gerenciar as inspeções.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <AddEquipmentDialog>
                      <Button>+ Adicionar Primeiro Equipamento</Button>
                    </AddEquipmentDialog>
                </CardContent>
            </Card>
        )}
      </div>
    </div>
  );
}
