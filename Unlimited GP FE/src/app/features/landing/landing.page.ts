import { Component, inject, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { CatalogService } from '../../core/catalog/catalog.service';
import { HomeService } from '../../core/home/home.service';
import { CartService } from '../../core/cart/cart.service';
import { Category } from '../../core/models/catalog.models';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, map, of } from 'rxjs';
import { I18nService } from '../../core/i18n/i18n.service';
import { TPipe } from '../../core/i18n/t.pipe';

import { ProductCardComponent } from '../../shared/components/product-card/product-card.component';

@Component({
  selector: 'app-landing-page',
  standalone: true,
  imports: [CommonModule, TPipe, RouterLink, ProductCardComponent],
  templateUrl: './landing.page.html',
  styleUrls: ['./landing.page.css']
})
export class LandingPage {
  private catalogService = inject(CatalogService);
  private homeService = inject(HomeService);
  private cartService = inject(CartService);
  readonly i18n = inject(I18nService);
  lang = computed(() => this.i18n.lang());

  categories = toSignal(this.catalogService.getCategories().pipe(
    catchError(() => of([]))
  ), { initialValue: [] as Category[] });

  // only show a small set of products on home (not all)
  products = toSignal(this.homeService.getHome(1, 8).pipe(
    map((res: any) => {
      if (Array.isArray(res)) return res;
      // Handle potential paginated response structures
      if (res && Array.isArray(res.items)) return res.items;
      if (res && Array.isArray(res.data)) return res.data;
      if (res && Array.isArray(res.products)) return res.products;
      if (res && Array.isArray(res.featuredProducts)) return res.featuredProducts;
      return [];
    }),
    catchError(() => of([]))
  ), { initialValue: [] as any[] });

  addingIds = signal<number[]>([]);

  addToCart(product: any) {
    const id = product.productId || product.id;
    if (!id) return alert(this.lang() === 'ar' ? 'معرف المنتج غير متوفر' : 'Product id missing');

    // mark as adding
    this.addingIds.update(arr => [...arr, id]);
    this.cartService.addToCart(id, 1).subscribe({
      next: () => {
        alert(this.lang() === 'ar' ? 'تم إضافة المنتج إلى السلة' : 'Added to cart');
        this.addingIds.update(arr => arr.filter(x => x !== id));
      },
      error: (err) => {
        console.error('addToCart failed', err);
        this.addingIds.update(arr => arr.filter(x => x !== id));
        alert(this.lang() === 'ar' ? 'فشل إضافة المنتج للسلة' : 'Failed to add to cart');
      }
    });
  }
}
