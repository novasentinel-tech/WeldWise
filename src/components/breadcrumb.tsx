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

   const breadcrumbItems = segments
    .map((segment, index) => {
      // This is a heuristic to check if a segment is likely a Firestore ID
      const isLikelyId = segment.length > 15 && /^[a-zA-Z0-9]+$/.test(segment);
      if (isLikelyId) {
        return null;
      }

      const name = BREADCRUMB_NAME_MAP[segment] || segment;
      const href = '/' + segments.slice(0, index + 1).join('/');
      
      return { href, name };
    })
    .filter((item): item is { href: string; name: string } => item !== null);

  return (
    <nav aria-label="Breadcrumb" className="hidden md:flex text-sm font-medium text-muted-foreground">
      <ol className="flex items-center space-x-2">
        {breadcrumbItems.map((breadcrumb, index) => {
          const isLast = index === breadcrumbItems.length - 1;
          return (
            <Fragment key={breadcrumb.href}>
              <li>
                <Link
                  href={breadcrumb.href}
                  className={cn(
                    'hover:text-primary',
                    isLast ? 'text-foreground font-semibold' : ''
                  )}
                  aria-current={isLast ? 'page' : undefined}
                >
                  {breadcrumb.name}
                </Link>
              </li>
              {!isLast && (
                <li>
                  <ChevronRight className="h-4 w-4" />
                </li>
              )}
            </Fragment>
          );
        })}
      </ol>
    </nav>
  );
}
