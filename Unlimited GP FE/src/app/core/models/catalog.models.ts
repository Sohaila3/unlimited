export interface Category {
  id: number;
  nameAr: string;
  nameEn: string;
  imageUrl?: string;
}

export interface SubCategory {
  id: number;
  categoryId: string;
  nameAr: string;
  nameEn: string;
}

export interface ProductImage {
  id?: number;
  url: string;
  altText?: string;
  isPrimary: boolean;
  sortOrder: number;
}

export interface Product {
  id: number;
  productId?: number;
  title: string;
  price: number;
  imageUrl?: string;
  images?: ProductImage[];
  description?: string;
  categoryId?: number;
  subCategoryId?: number;
  shopId?: number;
  createdAt?: string;
  approvalStatus?: 'Pending' | 'Approved' | 'Rejected';
  status?: 'Active' | 'InActive';
}

