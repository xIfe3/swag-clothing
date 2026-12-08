import type { OrderAddress } from "@/shared/types/commerce";

export interface CustomerAddress extends OrderAddress {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  isDefault: boolean;
  createdAt: string;
}

export interface CustomerAddressInput extends OrderAddress {
  label: string;
  fullName: string;
  phone: string;
  isDefault: boolean;
}
