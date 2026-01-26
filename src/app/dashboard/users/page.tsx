'use client';

import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { RotateCw, Users, AlertTriangle, Edit } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { useUserStore } from '@/store/user.store';
import { fetchUsers } from '@/domains/users/user.service';
import { useCallback, useEffect, useState } from 'react';
import { DeleteUserDialog } from '@/components/delete-user-dialog';
import { useAuthStore } from '@/store/auth.store';
import { EditUserRoleDialog } from '@/components/edit-user-role-dialog';

function UsersList() {
    const users = useUserStore(s => s.users);
    const isLoaded = useUserStore(s => s.isLoaded);
    const setUsers = useUserStore(s => s.setUsers);
    const invalidate = useUserStore(s => s.invalidate);
    
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [error, setError] = useState<Error | null>(null);
    
    const loadUsers = useCallback(async (force = false) => {
        if (isLoaded && !force) return;
        if(force) setIsRefreshing(true);
        setError(null);
        
        try {
          const fetchedUsers = await fetchUsers();
          setUsers(fetchedUsers);
        } catch (err: any) {
          console.error("Failed to fetch users:", err);
          setError(err);
        } finally {
           if(force) setIsRefreshing(false);
        }
    }, [isLoaded, setUsers]);

    useEffect(() => {
        if (!isLoaded) {
            loadUsers();
        }
    }, [isLoaded, loadUsers]);

    const handleRefresh = () => {
        invalidate();
        loadUsers(true);
    };
    
    const currentUser = useAuthStore(s => s.user);

    if (!isLoaded && !error) {
        return (
            <div className="rounded-md border">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Nome</TableHead>
                            <TableHead>Email</TableHead>
                            <TableHead>Função</TableHead>
                            <TableHead className="text-right">Ações</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {[...Array(3)].map((_, i) => (
                            <TableRow key={i}>
                                <TableCell><Skeleton className="h-5 w-40" /></TableCell>
                                <TableCell><Skeleton className="h-5 w-48" /></TableCell>
                                <TableCell><Skeleton className="h-6 w-24 rounded-full" /></TableCell>
                                <TableCell className="flex justify-end gap-2">
                                  <Skeleton className="h-9 w-9" />
                                  <Skeleton className="h-9 w-9" />
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>
        )
    }

    if (error) {
        return (
            <Card className="text-center">
                <CardHeader>
                    <div className="mx-auto rounded-full bg-destructive/10 p-4">
                        <AlertTriangle className="h-12 w-12 text-destructive" />
                    </div>
                    <CardTitle className="mt-4">Erro ao carregar usuários</CardTitle>
                    <CardDescription>{error.message}</CardDescription>
                </CardHeader>
            </Card>
        );
    }
    
    return (
        <>
            <div className="flex justify-end mb-4">
                <Button variant="outline" onClick={handleRefresh} disabled={isRefreshing}>
                    <RotateCw className={`mr-2 h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                    {isRefreshing ? 'Atualizando...' : 'Atualizar'}
                </Button>
            </div>
            {users.length > 0 ? (
                <div className="rounded-md border">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Nome Completo</TableHead>
                                <TableHead>Email</TableHead>
                                <TableHead>Função</TableHead>
                                <TableHead className="text-right">Ações</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {users.map((user) => (
                                <TableRow key={user.id}>
                                    <TableCell className="font-medium">{user.fullName}</TableCell>
                                    <TableCell>{user.email}</TableCell>
                                    <TableCell><Badge variant="secondary">{user.role}</Badge></TableCell>
                                    <TableCell>
                                        <div className="flex justify-end gap-2">
                                            {currentUser?.id !== user.id && (
                                                <>
                                                    <EditUserRoleDialog user={user} />
                                                    <DeleteUserDialog userId={user.id} userName={user.fullName} />
                                                </>
                                            )}
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
            ) : (
                <Card className="flex flex-col items-center justify-center p-10 text-center">
                    <CardHeader>
                        <div className="mx-auto rounded-full bg-secondary p-4">
                            <Users className="h-12 w-12 text-muted-foreground" />
                        </div>
                        <CardTitle className="mt-4">Nenhum usuário encontrado</CardTitle>
                        <CardDescription>
                            Não há outros usuários registrados no sistema.
                        </CardDescription>
                    </CardHeader>
                </Card>
            )}
        </>
    )
}

export default function UsersPage() {
    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold tracking-tight">Gerenciamento de Usuários</h1>
                <p className="text-muted-foreground">
                    Visualize, edite as funções e remova inspetores e outros usuários do sistema.
                </p>
            </div>
            <UsersList />
        </div>
    )
}
