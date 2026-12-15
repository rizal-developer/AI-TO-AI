/// <reference types="vite/client" />

declare module 'lucide-react' {
  import type { ComponentType, SVGProps } from 'react';
  export interface LucideProps extends SVGProps<SVGSVGElement> {
    size?: string | number;
    strokeWidth?: string | number;
  }
  export const Activity: ComponentType<LucideProps>;
  export const ArrowRight: ComponentType<LucideProps>;
  export const BellRing: ComponentType<LucideProps>;
  export const Box: ComponentType<LucideProps>;
  export const CheckCircle2: ComponentType<LucideProps>;
  export const ChevronDown: ComponentType<LucideProps>;
  export const ChevronLeft: ComponentType<LucideProps>;
  export const ChevronRight: ComponentType<LucideProps>;
  export const Circle: ComponentType<LucideProps>;
  export const Compass: ComponentType<LucideProps>;
  export const Map: ComponentType<LucideProps>;
  export const Moon: ComponentType<LucideProps>;
  export const Pause: ComponentType<LucideProps>;
  export const Play: ComponentType<LucideProps>;
  export const RotateCcw: ComponentType<LucideProps>;
  export const RotateCw: ComponentType<LucideProps>;
  export const SkipForward: ComponentType<LucideProps>;
  export const Sparkles: ComponentType<LucideProps>;
  export const Sun: ComponentType<LucideProps>;
  export const X: ComponentType<LucideProps>;
  export const ZoomIn: ComponentType<LucideProps>;
  export const ZoomOut: ComponentType<LucideProps>;
}
