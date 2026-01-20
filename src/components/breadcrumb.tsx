'use client';

import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { Fragment } from 'react';
import { ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

// Simplified breadcrumb name map
const BREADCRUMB_NAME_MAP: Record<string, string> = {
  dashboard: 'Projetos',
  projects: 'Projeto',
  equipments: 'Equipamento',
  parts: 'Peça',
  joints: 'Junta',
};


export function Breadcrumbs() {
  const pathname = usePathname();
  const segments = pathname.split('/').filter(Boolean);

  if (segments.length <= 1) {
    return null; // Don't show on root dashboard
  }

   const breadcrumbItems = segments.map((segment, index) => {
    const href = '/' + segments.slice(0, index + 1).join('/');
    const isLast = index === segments.length - 1;
    let name = segment;

    if (BREADCRUMB_NAME_MAP[segment]) {
      name = BREADCRUMB_NAME_MAP[segment];
    }
    
    return { href, name, isLast };
  });

  return (
    <nav aria-label="Breadcrumb" className="hidden md:flex text-sm font-medium text-muted-foreground">
      <ol className="flex items-center space-x-2">
        {breadcrumbItems.map((breadcrumb, index) => (
          <Fragment key={breadcrumb.href}>
            <li>
              <Link
                href={breadcrumb.href}
                className={cn(
                  'hover:text-primary',
                  breadcrumb.isLast ? 'text-foreground font-semibold' : ''
                )}
                aria-current={breadcrumb.isLast ? 'page' : undefined}
              >
                {breadcrumb.name}
              </Link>
            </li>
            {!breadcrumb.isLast && (
              <li>
                <ChevronRight className="h-4 w-4" />
              </li>
            )}
          </Fragment>
        ))}
      </ol>
    </nav>
  );
}

    