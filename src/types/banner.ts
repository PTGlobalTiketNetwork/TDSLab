export type ProductCategory = 
  | "General"
  | "Hotel"
  | "Accom"
  | "Accommodation" 
  | "Transport"
  | "Flight"
  | "NFT"
  | "Train"
  | "Car Rental"
  | "ToDos"
  | "Event"
  | "All";

export type BannerStatus = 
  | "draft"
  | "ready_for_approval"
  | "approved"
  | "published" 
  | "archived";

export interface BannerApproval {
  submittedById: string;
  submittedByName: string;
  submittedAt: string;
  reviewedById?: string;
  reviewedByName?: string;
  reviewedAt?: string;
  decision?: "approved" | "changes_requested";
  note?: string;
}

export type CampaignType = 
  | "daily_promo"
  | "big_campaign";

export type BannerCategory = 
  | "General"
  | "Promo Banner"
  | "Homepage Promo Banner"
  | "Hero Landing Page Header"
  | "Product Entry Point"
  | "DLP Assets"
  | "TTD Promo Asset";

export interface Banner {
  id: string;
  name: string;
  product: ProductCategory;
  category: BannerCategory;
  imageUrl: string;
  thumbnail: string;
  dimension: string;
  fileSize: string;
  status: BannerStatus;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  creatorName?: string;
  tags?: string[];
  campaign?: CampaignType;
  form_data?: any;
  version?: number;
  lastEditedById?: string;
  lastEditedByName?: string;
  isSyncing?: boolean;
  approval?: BannerApproval;
  /** Server-owned: the version an illustrator last reviewed, and the minor changes published since (To review > Changes) */
  reviewed_version?: number;
  unreviewed_changes?: { version: number; byId?: string; byName: string; at: string; changes: string[] }[];
  /** Created from a dev build: hidden from live lists and always excluded from Analytics. */
  is_test?: boolean;
}

export type ViewMode = "grid" | "list";

export type SortOption = 
  | "name_asc"
  | "name_desc"
  | "created_at_desc"
  | "created_at_asc"
  | "updated_at_desc"
  | "product_asc";

export interface FilterState {
  searchQuery: string;
  productFilter: ProductCategory | "All";
  sortBy: SortOption;
  viewMode: ViewMode;
}

export interface ToastMessage {
  id: string;
  type: "success" | "error" | "info";
  message: string;
  duration?: number;
}
