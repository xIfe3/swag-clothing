import type { Kobo } from "@/shared/types/money";

export type GarmentSize = "XS" | "S" | "M" | "L" | "XL" | "XXL";

export type DropStatus = "upcoming" | "live" | "archived";

export interface Drop {
  number: number;
  name: string;
  slug: string;
  status: DropStatus;
  description: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  sku: string;
  dropNumber: number;
  dropName: string;
  category: string;
  priceKobo: Kobo;
  description: string;
  fit: string;
  material: string;
  imageUrls: readonly string[];
  stockBySize: Partial<Record<GarmentSize, number>>;
  showInHomeOrbit: boolean;
  showInHomeArrivals: boolean;
}
