'use client';

import { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarMenuItem,
  SidebarMenu,
  SidebarMenuButton,
  SidebarProvider,
  SidebarFooter,
  useSidebar,
} from '@/components/ui/sidebar';

import { useAuthStore } from '@/store/auth.store';
import { Icons } from '@/components/icons';
import { FolderKanban, LogOut, Settings, Users, LayoutDashboard, PanelLeftClose, ArrowRightLeft } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

function DashboardLayoutContent({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const user = useAuthStore(s => s.user);
  const loading = useAuthStore(s => s.loading);
  const logout = useAuthStore(s => s.logout);
  const pathname = usePathname();
  const { toggleSidebar } = useSidebar();

  useEffect(() => {
    // Auth logic is now handled by AuthInitializer, this is a fallback
    if (!loading && !user) {
      router.replace('/login');
    }
  }, [user, loading, router]);


  if (loading || !user) {
    return (
      <div className="flex h-screen w-screen items-center justify-center">
        <div className="flex flex-col items-center gap-4">
            <Icons.logo />
            <Skeleton className="h-8 w-48" />
        </div>
      </div>
    );
  }
  
  const handleLogout = () => {
    logout(router);
  }

  const getInitials = (name?: string) => {
    if (!name) return '';
    return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
  }

  return (
    <>
      <Sidebar>
        <SidebarHeader>
          <div className="flex w-full items-center justify-between">
            <Link href="/dashboard" className="flex-grow">
              <Icons.logo />
            </Link>
            <Button variant="ghost" size="icon" onClick={toggleSidebar} className="h-8 w-8 group-data-[collapsible=icon]:hidden">
                <PanelLeftClose />
                <span className="sr-only">Fechar sidebar</span>
            </Button>
          </div>
        </SidebarHeader>
        <SidebarContent>
          <SidebarMenu>
            {user.role === 'Inspetor' ? (
              <>
                <SidebarMenuItem>
                  <SidebarMenuButton href="/dashboard/projects" isActive={pathname.startsWith('/dashboard/projects')} tooltip="Projetos">
                    <FolderKanban />
                    <span>Projetos</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton href="/dashboard/import-export" isActive={pathname.startsWith('/dashboard/import-export')} tooltip="Importar/Exportar">
                    <ArrowRightLeft />
                    <span>Importar/Exportar</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton href="/dashboard/users" isActive={pathname.startsWith('/dashboard/users')} tooltip="Usuários">
                    <Users />
                    <span>Usuários</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton href="#" tooltip="Configurações" className="cursor-not-allowed opacity-50">
                    <Settings />
                    <span>Configurações</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </>
            ) : (
              <>
                <SidebarMenuItem>
                  <SidebarMenuButton href="/dashboard" isActive={pathname === '/dashboard'} tooltip="Visão Geral">
                    <LayoutDashboard />
                    <span>Visão Geral</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton href="/dashboard/projects" isActive={pathname.startsWith('/dashboard/projects')} tooltip="Projetos">
                    <FolderKanban />
                    <span>Projetos</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton href="/dashboard/import-export" isActive={pathname.startsWith('/dashboard/import-export')} tooltip="Importar/Exportar">
                    <ArrowRightLeft />
                    <span>Importar/Exportar</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton href="/dashboard/users" isActive={pathname.startsWith('/dashboard/users')} tooltip="Usuários">
                    <Users />
                    <span>Usuários</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton href="#" tooltip="Configurações" className="cursor-not-allowed opacity-50">
                    <Settings />
                    <span>Configurações</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </>
            )}
          </SidebarMenu>
        </SidebarContent>
        <SidebarFooter>
           <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-12 w-full justify-start gap-2 px-2">
                <Avatar className="h-8 w-8">
                  <AvatarFallback>{user.fullName ? getInitials(user.fullName) : ''}</AvatarFallback>
                </Avatar>
                <div className="flex flex-col items-start truncate">
                  <span className="font-semibold">{user.fullName || 'Carregando...'}</span>
                  <span className="text-xs text-muted-foreground">{user.role || '...'}</span>
                </div>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent side="right" align="start">
              <DropdownMenuLabel>Minha Conta</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem disabled>Perfil</DropdownMenuItem>
              <DropdownMenuItem disabled>Faturamento</DropdownMenuItem>
              <DropdownMenuItem disabled>Configurações</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleLogout}>
                <LogOut className="mr-2 h-4 w-4" />
                <span>Sair</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </SidebarFooter>
      </Sidebar>
      <main className="flex-1 p-4 sm:p-6">{children}</main>
    </>
  );
}


export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <SidebarProvider>
      <DashboardLayoutContent>{children}</DashboardLayoutContent>
    </SidebarProvider>
  );
}
