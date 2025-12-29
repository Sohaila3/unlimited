import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal, computed } from '@angular/core';
import { Observable, tap, switchMap, map } from 'rxjs';
import { API_BASE_URL } from '../api/api.tokens';

export interface CartItem {
  id?: number;
  cartItemId?: number;
  productId: number;
  productName?: string;
  productNameAr?: string;
  imageUrl?: string;
  price?: number;
  quantity: number;
  subtotal?: number;
}

export interface Cart {
  items: CartItem[];
  totalItems?: number;
  totalPrice?: number;
}

export interface AddToCartRequest {
  productId: number;
  quantity: number;
}

export interface UpdateCartItemRequest {
  productId: number;
  quantity: number;
}

@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl = inject(API_BASE_URL);

  // Signal to track cart items count for badge
  private readonly _cartCount = signal<number>(0);
  readonly cartCount = computed(() => this._cartCount());

  getCart(): Observable<Cart> {
    return this.http.get<Cart>(`${this.apiBaseUrl}/api/cart`).pipe(
      tap((cart) => {
        this._cartCount.set(cart.totalItems ?? cart.items?.length ?? 0);
      })
    );
  }

  addToCart(productId: number, quantity: number = 1): Observable<any> {
    // Workaround: Check if item exists to avoid backend 500 (DbUpdateException)
    return this.getCart().pipe(
      switchMap(cart => {
        const existing = cart.items?.find(x => x.productId === productId || (x as any).id === productId);
        if (existing) {
          console.log('Product exists in cart, updating quantity instead of adding.');
          return this.updateItemQuantity(productId, existing.quantity + quantity);
        } else {
          const body: AddToCartRequest = { productId, quantity };
          console.log('Sending AddToCart request:', body);
          return this.http.post<any>(`${this.apiBaseUrl}/api/cart/add`, body);
        }
      }),
      tap(() => {
        // Refresh count to ensure accuracy
        this.refreshCartCount();
      })
    );
  }

  updateItemQuantity(productId: number, quantity: number): Observable<any> {
    const body: UpdateCartItemRequest = { productId, quantity };
    return this.http.put<any>(`${this.apiBaseUrl}/api/cart/update`, body);
  }

  removeItem(productId: number): Observable<any> {
    return this.http.delete<any>(`${this.apiBaseUrl}/api/cart/${productId}`);
  }

  clearCart(): Observable<any> {
    return this.http.delete<any>(`${this.apiBaseUrl}/api/cart`).pipe(
      tap(() => {
        this._cartCount.set(0);
      })
    );
  }

  // Refresh cart count from server
  refreshCartCount(): void {
    this.getCart().subscribe({
      next: (cart) => this._cartCount.set(cart.totalItems ?? cart.items?.length ?? 0),
      error: () => this._cartCount.set(0)
    });
  }
}

