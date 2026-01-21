'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Skeleton } from '@/components/ui/skeleton';
import { Icons } from '@/components/icons';

export default function DashboardRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/dashboard/projects');
  }, [router]);

  return (
    <div className="flex h-full min-h-[400px] w-full items-center justify-center">
        <div className="flex flex-col items-center gap-4">
            <Icons.logo />
            <p className="text-sm text-muted-foreground">Redirecionando para projetos...</p>
        </div>
      </div>
  );
}
