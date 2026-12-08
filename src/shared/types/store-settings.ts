export interface StoreSettings {
  profile: {
    name: string;
    logoUrl: string;
    brandStory: string;
    supportEmail: string;
    whatsappNumber: string;
  };
  deliveryFees: {
    lagosNgn: number;
    otherNgn: number;
    approved: boolean;
  };
  policies: {
    shippingReturns: string;
    privacy: string;
    terms: string;
    approved: boolean;
  };
}

export interface PublicStoreSettings {
  profile: StoreSettings["profile"];
  deliveryFees: StoreSettings["deliveryFees"];
  checkoutEnabled: boolean;
}
