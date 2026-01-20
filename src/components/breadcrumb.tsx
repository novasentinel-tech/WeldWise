'use client';

import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { Fragment } from 'react';
import { ChevronRight } from 'lucide-react';

import { equipments } from '@/lib/data';
import { cn } from '@/lib/utils';

type BreadcrumbMap = {
  [key: string]: string;
};

const BREADCRUMB_NAME_MAP: BreadcrumbMap = {
  dashboard: 'Equipamentos',
  equipment: 'Equipamento',
  parts: 'Peças',
  joints: 'Juntas',
};

// Helper to get descriptive names from IDs
const getNameFromId = (segment: string, prevSegment: string, id: string): string => {
  if (prevSegment === 'equipment') {
    const equipment = equipments.find((e) => e.id === id);
    return equipment?.name || id;
  }
  if (prevSegment === 'parts') {
    for (const equip of equipments) {
      const part = equip.parts.find((p) => p.id === id);
      if (part) return part.name;
    }
    return id;
  }
  if (prevSegment === 'joints') {
    for (const equip of equipments) {
      for (const part of equip.parts) {
        const joint = part.joints.find((j) => j.id === id);
        if (joint) return joint.name;
      }
    }
  }
  return BREADCRUMB_NAME_MAP[id] || id;
};

export function Breadcrumbs() {
  const pathname = usePathname();
  const segments = pathname.split('/').filter(Boolean);

  if (segments.length <= 1) {
    return null; // Don't show on root dashboard
  }

  const breadcrumbs = segments.map((segment, index) => {
    const href = '/' + segments.slice(0, index + 1).join('/');
    const isLast = index === segments.length - 1;
    const prevSegment = segments[index - 1];

    let name = getNameFromId(segment, prevSegment, segment);
    
    // Capitalize first letter
    name = name.charAt(0).toUpperCase() + name.slice(1);

    return { href, name, isLast };
  });

  return (
    <nav aria-label="Breadcrumb" className="text-sm font-medium text-muted-foreground">
      <ol className="flex items-center space-x-2">
        {breadcrumbs.map((breadcrumb, index) => (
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
