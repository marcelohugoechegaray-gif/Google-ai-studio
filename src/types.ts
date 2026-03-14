export interface Shortage {
  id: string;
  name: string;
  quantity: number;
  created_at: string;
}

export interface Supplier {
  id: string;
  name: string;
  phone?: string;
  website?: string;
  instagram?: string;
  contact_person?: string;
  created_at: string;
}

export interface SupplierItem {
  id: string;
  supplier_id: string;
  name: string;
  price: number;
  unit?: string;
  created_at: string;
}

export interface Recommendation {
  shortageId: string;
  shortageName: string;
  requestedQuantity: number;
  matchedItem: SupplierItem;
  supplierName: string;
  totalPrice: number;
  selected: boolean;
}

export interface DraftItem {
  name: string;
  quantity?: number;
  price?: number;
  unit?: string;
}

export type View = 'shortages' | 'prices' | 'suppliers' | 'optimization' | 'orders';
