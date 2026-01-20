'use client';

import { useMemo } from 'react';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collectionGroup, query } from 'firebase/firestore';
import type { Joint, JointStatus } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertTriangle, CheckCircle, Clock, Wrench, Unplug, HardHat } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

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

export default function OverviewPage() {
    const firestore = useFirestore();

    const jointsQuery = useMemoFirebase(() =>
        firestore ? query(collectionGroup(firestore, 'joints')) : null
    , [firestore]);

    const { data: joints, isLoading } = useCollection<Joint>(jointsQuery);

    const stats = useMemo(() => {
        if (!joints) {
            return {
                total: 0,
                APROVADO: 0,
                REJEITADO: 0,
                PENDENTE: 0,
                REPARADO: 0,
            };
        }

        const byStatus = joints.reduce((acc, joint) => {
            const status = joint.status || 'PENDENTE';
            if (!acc[status]) {
                acc[status] = 0;
            }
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

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold tracking-tight">Visão Geral</h1>
                <p className="text-muted-foreground">
                    Um resumo do status de todas as juntas de solda do sistema.
                </p>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
                <KpiCard title="Total de Juntas" value={stats.total} icon={HardHat} isLoading={isLoading} />
                <KpiCard title={statusConfig.APROVADO.text} value={stats.APROVADO} icon={statusConfig.APROVADO.icon} isLoading={isLoading} />
                <KpiCard title={statusConfig.REJEITADO.text} value={stats.REJEITADO} icon={statusConfig.REJEITADO.icon} isLoading={isLoading} />
                <KpiCard title={statusConfig.PENDENTE.text} value={stats.PENDENTE} icon={statusConfig.PENDENTE.icon} isLoading={isLoading} />
                <KpiCard title={statusConfig.REPARADO.text} value={stats.REPARADO} icon={statusConfig.REPARADO.icon} isLoading={isLoading} />
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Distribuição de Status das Juntas</CardTitle>
                    <CardDescription>Visualização da quantidade de juntas por cada status.</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="h-80 w-full">
                        {isLoading ? (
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
    )
}
