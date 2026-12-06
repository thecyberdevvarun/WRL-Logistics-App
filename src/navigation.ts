import { FileUp, PackageOpen, Truck, type LucideIcon } from 'lucide-react-native';

/** Mirrors the web routes: "/", "/fg-unloading", "/truck-loading", "/export". */
export type Screen = 'home' | 'unloading' | 'loading' | 'export';

export interface Process {
  screen: Exclude<Screen, 'home'>;
  step: string;
  title: string;
  short: string;
  description: string;
  icon: LucideIcon;
}

export const PROCESSES: Process[] = [
  {
    screen: 'unloading',
    step: '01',
    title: 'FG Unloading',
    short: 'Unload',
    description: 'Log finished goods as they come off the line.',
    icon: PackageOpen,
  },
  {
    screen: 'loading',
    step: '02',
    title: 'Truck Loading',
    short: 'Load',
    description: 'Scan items onto a dispatch document as trucks load.',
    icon: Truck,
  },
  {
    screen: 'export',
    step: '03',
    title: 'Export Dispatch',
    short: 'Export',
    description: 'Finalize a document and push it to Dispatch Master.',
    icon: FileUp,
  },
];
