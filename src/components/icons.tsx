import type { SVGProps } from 'react';
import { Zap } from 'lucide-react';

export const Icons = {
  logo: (props: SVGProps<SVGSVGElement>) => (
    <div className="flex items-center gap-2" {...props}>
      <Zap className="h-6 w-6 text-primary" />
      <span className="text-lg font-bold group-data-[collapsible=icon]:hidden">WeldWise</span>
    </div>
  ),
};
