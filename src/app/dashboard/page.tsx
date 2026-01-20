'use client';

import { useMemo, useState, useEffect } from 'react';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { useAuth } from '@/hooks/use-auth';
import { collection, collectionGroup, query, where } from 'firebase/firestore';
import type { Joint, Project } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertTriangle, CheckCircle, Clock, Wrench, Unplug, HardHat, FolderKanban, ShieldAlert } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';


function KpiCard({ title, value, icon: Icon, isLoading }: { title: string, value: number, icon: React.ElementType, isLoading: boolean }) {
    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{title}</CardTitle>
                <Icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
                {isLoading ? (
                    <Skeleton className="h-8 w-20" />
                ) : (
                    <div className="text-2xl font-bold">{value}</div>
                )}
            </CardContent>
        </Card>
    );
}

const statusConfig: Record<string, { text: string; icon: React.ElementType, color: string }> = {
    APROVADO: { text: 'Aprovadas', icon: CheckCircle, color: "hsl(var(--chart-2))" },
    REJEITADO: { text: 'Rejeitadas', icon: AlertTriangle, color: "hsl(var(--destructive))" },
    PENDENTE: { text: 'Pendentes', icon: Clock, color: "hsl(var(--chart-4))" },
    REPARADO: { text: 'Reparadas', icon: Wrench, color: "hsl(var(--chart-3))" },
    '': { text: 'Sem Status', icon: Unplug, color: "hsl(var(--muted-foreground))" }
};

function DashboardContent({ projectId }: { projectId: string | null }) {
  const firestore = useFirestore();

  const jointsQuery = useMemoFirebase(() => {
    if (!firestore || !projectId) return null;
    // This collection group query requires a specific Firestore index and security rules.
    return query(collectionGroup(firestore, 'joints'), where('projectId', '==', projectId));
  }, [firestore, projectId]);

  const { data: joints, isLoading } = useCollection<Joint>(jointsQuery);

  const stats = useMemo(() => {
    if (!joints) {
        return { total: 0, APROVADO: 0, REJEITADO: 0, PENDENTE: 0, REPARADO: 0 };
    }

    const byStatus = joints.reduce((acc, joint) => {
        const status = joint.status || 'PENDENTE';
        if (!acc[status]) acc[status] = 0;
        acc[status]++;
        return acc;
    }, {} as Record<string, number>);

    return {
        total: joints.length,
        APROVADO: byStatus['APROVADO'] || 0,
        REJEITADO: byStatus['REJEITADO'] || 0,
        PENDENTE: byStatus['PENDENTE'] || 0,
        REPARADO: byStatus['REPARADO'] || 0,
    };
  }, [joints]);

  const chartData = useMemo(() => [
    { name: 'Aprovadas', value: stats.APROVADO, fill: statusConfig.APROVADO.color },
    { name: 'Rejeitadas', value: stats.REJEITADO, fill: statusConfig.REJEITADO.color },
    { name: 'Pendentes', value: stats.PENDENTE, fill: statusConfig.PENDENTE.color },
    { name: 'Reparadas', value: stats.REPARADO, fill: statusConfig.REPARADO.color },
  ], [stats]);
  
  const showSkeletons = isLoading || !projectId;

  return (
    <div className="space-y-6">
       <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
            <KpiCard title="Total de Juntas" value={stats.total} icon={HardHat} isLoading={showSkeletons} />
            <KpiCard title={statusConfig.APROVADO.text} value={stats.APROVADO} icon={statusConfig.APROVADO.icon} isLoading={showSkeletons} />
            <KpiCard title={statusConfig.REJEITADO.text} value={stats.REJEITADO} icon={statusConfig.REJEITADO.icon} isLoading={showSkeletons} />
            <KpiCard title={statusConfig.PENDENTE.text} value={stats.PENDENTE} icon={statusConfig.PENDENTE.icon} isLoading={showSkeletons} />
            <KpiCard title={statusConfig.REPARADO.text} value={stats.REPARADO} icon={statusConfig.REPARADO.icon} isLoading={showSkeletons} />
        </div>

        <Card>
            <CardHeader>
                <CardTitle>Distribuição de Status das Juntas</CardTitle>
                <CardDescription>Visualização da quantidade de juntas por cada status no projeto selecionado.</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="h-80 w-full">
                    {showSkeletons ? (
                        <Skeleton className="h-full w-full" />
                    ) : (
                       <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={chartData} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                <XAxis dataKey="name" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                                <YAxis stroke="#888888" fontSize={12} tickLine={false} axisLine={false} allowDecimals={false} />
                                <Tooltip
                                    cursor={{ fill: 'hsl(var(--muted))' }}
                                    contentStyle={{
                                        backgroundColor: 'hsl(var(--background))',
                                        borderColor: 'hsl(var(--border))',
                                        borderRadius: 'var(--radius)',
                                    }}
                                />
                                <Bar dataKey="value" radius={[4, 4, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    )}
                </div>
            </CardContent>
        </Card>
    </div>
  );
}

export default function OverviewPage() {
    const { user, loading: isAuthLoading } = useAuth();
    const firestore = useFirestore();
    const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);

    const projectsQuery = useMemoFirebase(() => 
        firestore ? query(collection(firestore, 'projects')) : null
    , [firestore]);
    
    const { data: projects, isLoading: isLoadingProjects } = useCollection<Project>(projectsQuery);

    useEffect(() => {
        if (projects && projects.length > 0 && !selectedProjectId) {
            setSelectedProjectId(projects[0].id);
        }
    }, [projects, selectedProjectId]);

    const isLoading = isAuthLoading || isLoadingProjects;
    
    if (isLoading) {
        return (
             <div className="space-y-6">
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                    <div>
                        <Skeleton className="h-8 w-64" />
                        <Skeleton className="mt-2 h-4 w-80" />
                    </div>
                    <Skeleton className="h-10 w-full md:w-64" />
                </div>
                 <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
                    {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-28 w-full" />)}
                 </div>
                 <Skeleton className="h-96 w-full" />
            </div>
        )
    }

    // For non-admin users, show a restricted access message.
    if (user?.role !== 'Admin') {
        return (
            <Card className="flex flex-col items-center justify-center p-10 text-center">
                <CardHeader>
                    <div className="mx-auto rounded-full bg-destructive/10 p-4">
                        <ShieldAlert className="h-12 w-12 text-destructive" />
                    </div>
                    <CardTitle className="mt-4">Acesso Restrito</CardTitle>
                    <CardDescription>
                        Esta página de Visão Geral só pode ser acessada por Administradores.
                    </CardDescription>
                </CardHeader>
            </Card>
        )
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Visão Geral do Projeto</h1>
                    <p className="text-muted-foreground">
                        Selecione um projeto para ver um resumo do status de suas juntas de solda.
                    </p>
                </div>
                {projects && projects.length > 0 ? (
                    <Select onValueChange={setSelectedProjectId} value={selectedProjectId ?? undefined}>
                        <SelectTrigger className="w-full md:w-64">
                            <SelectValue placeholder="Selecione um projeto..." />
                        </SelectTrigger>
                        <SelectContent>
                            {projects.map((project) => (
                                <SelectItem key={project.id} value={project.id}>
                                    {project.name}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                ) : null}
            </div>

            {!projects || projects.length === 0 ? (
                <Card className="flex flex-col items-center justify-center p-10 text-center">
                    <CardHeader>
                        <div className="mx-auto rounded-full bg-secondary p-4">
                            <FolderKanban className="h-12 w-12 text-muted-foreground" />
                        </div>
                        <CardTitle className="mt-4">Nenhum projeto encontrado</CardTitle>
                        <CardDescription>Adicione um projeto para começar a ver as estatísticas.</CardDescription>
                    </CardHeader>
                </Card>
            ) : (
                <DashboardContent projectId={selectedProjectId} />
            )}
        </div>
    )
}
