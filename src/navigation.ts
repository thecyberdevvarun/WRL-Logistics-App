import { PackageOpen, Truck, type LucideIcon } from 'lucide-react-native';

export type Screen = 'home' | 'unloading' | 'dispatch';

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
    description: 'Scan the FG label as each cabinet comes off the line.',
    icon: PackageOpen,
  },
  {
    screen: 'dispatch',
    step: '02',
    title: 'FG Dispatch',
    short: 'Dispatch',
    description: 'Load FG onto a vehicle, then complete the dispatch.',
    icon: Truck,
  },
];
