import {
  Utensils,
  Droplets,
  Repeat,
  Snowflake,
  Clock,
  Scissors,
  Timer,
  Flame,
  Cloud,
  Thermometer,
  Wind,
  ChefHat,
  Scale,
  Wheat,
  Layers,
  Hand,
  Coffee,
  Soup,
  Cookie,
  Pizza,
  type LucideIcon,
} from 'lucide-react';

export interface IconOption {
  name: string;
  label: string;
  component: LucideIcon;
}

export const STEP_ICON_OPTIONS: IconOption[] = [
  { name: 'Utensils', label: 'Mischen / Besteck', component: Utensils },
  { name: 'Droplets', label: 'Wasser / Öl', component: Droplets },
  { name: 'Repeat', label: 'Falten / Wiederholen', component: Repeat },
  { name: 'Snowflake', label: 'Kühlen / Kalte Gare', component: Snowflake },
  { name: 'Clock', label: 'Ruhen / Warten', component: Clock },
  { name: 'Scissors', label: 'Abstechen / Schneiden', component: Scissors },
  { name: 'Timer', label: 'Timer / Stückgare', component: Timer },
  { name: 'Flame', label: 'Vorheizen / Hitze', component: Flame },
  { name: 'Cloud', label: 'Dampf / Schwaden', component: Cloud },
  { name: 'Thermometer', label: 'Temperatur / Backen', component: Thermometer },
  { name: 'Wind', label: 'Abkühlen / Lüften', component: Wind },
  { name: 'ChefHat', label: 'Zubereiten', component: ChefHat },
  { name: 'Scale', label: 'Abwiegen', component: Scale },
  { name: 'Wheat', label: 'Mehl / Teig', component: Wheat },
  { name: 'Layers', label: 'Schichten', component: Layers },
  { name: 'Hand', label: 'Von Hand kneten', component: Hand },
  { name: 'Soup', label: 'Topf / Köcheln', component: Soup },
  { name: 'Cookie', label: 'Formen / Gebäck', component: Cookie },
  { name: 'Pizza', label: 'Fladen / Pizza', component: Pizza },
  { name: 'Coffee', label: 'Aufgießen / Ziehen', component: Coffee },
];

const ICON_MAP: Record<string, LucideIcon> = STEP_ICON_OPTIONS.reduce(
  (acc, item) => {
    acc[item.name.toLowerCase()] = item.component;
    return acc;
  },
  {} as Record<string, LucideIcon>,
);

export function getStepIcon(name?: string): LucideIcon {
  if (!name) return Utensils;
  return ICON_MAP[name.trim().toLowerCase()] || Utensils;
}
