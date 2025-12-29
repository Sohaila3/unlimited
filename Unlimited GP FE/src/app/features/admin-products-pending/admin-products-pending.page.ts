import { Component, inject, signal, computed } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { AdminService } from '../../core/admin/admin.service';
import { I18nService } from '../../core/i18n/i18n.service';

import { ProductCardComponent } from '../../shared/components/product-card/product-card.component';

@Component({
  standalone: true,
  imports: [CommonModule, RouterLink, ProductCardComponent],
  templateUrl: './admin-products-pending.page.html',
  styleUrls: ['./admin-products-pending.page.css']
})
export class AdminProductsPendingPage {
  private admin = inject(AdminService);
  readonly i18n = inject(I18nService);
  lang = computed(() => this.i18n.lang());
  protected readonly loading = signal(true);
  protected readonly products = signal<any[]>([]);

  constructor() {
    this.loadPending();
  }

  loadPending() {
    this.loading.set(true);
    this.admin.getProducts({ ApprovalStatus: 'Pending', pageSize: 200 }).subscribe({
      next: (res: any) => {
        const items = Array.isArray(res) ? res : (res.items || res.data || []);
        this.products.set(items || []);
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Failed to load pending products', err);
        this.products.set([]);
        this.loading.set(false);
      }
    });
  }

  approve(product: any) {
    const id = product.productId || product.id;
    if (!id) return;
    this.admin.approveProduct(id).subscribe({
      next: () => {
        this.products.set(this.products().filter(p => (p.productId || p.id) !== id));
      },
      error: (err) => {
        console.error('approve failed', err);
        alert(this.lang() === 'ar' ? 'فشل الموافقة على المنتج.' : 'Failed to approve product.');
      }
    });
  }

  reject(product: any) {
    const id = product.productId || product.id;
    if (!id) return;
    const msg = prompt(this.lang() === 'ar' ? 'سبب الرفض (اختياري)' : 'Rejection reason (optional)');
    this.admin.rejectProduct(id, msg || '').subscribe({
      next: () => {
        this.products.set(this.products().filter(p => (p.productId || p.id) !== id));
      },
      error: (err) => {
        console.error('reject failed', err);
        alert(this.lang() === 'ar' ? 'فشل رفض المنتج.' : 'Failed to reject product.');
      }
    });
  }
}
