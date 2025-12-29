import { Component, inject, OnInit, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CatalogService } from '../../core/catalog/catalog.service';
import { I18nService } from '../../core/i18n/i18n.service';

import { ProductCardComponent } from '../../shared/components/product-card/product-card.component';

@Component({
  standalone: true,
  imports: [CommonModule, ProductCardComponent],
  templateUrl: './category.page.html',
  styleUrls: ['./category.page.css']
})
export class CategoryPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly catalog = inject(CatalogService);
  readonly i18n = inject(I18nService);
  lang = computed(() => this.i18n.lang());

  loading = signal(false);
  products = signal<any[]>([]);
  categoryName = signal<string | null>(null);

  filters = signal({
    CategoryId: null as number | null,
    pageNumber: 1,
    pageSize: 1000
  });

  ngOnInit() {
    const idStr = this.route.snapshot.paramMap.get('categoryId');
    if (!idStr) return;
    const id = +idStr;
    this.filters.update(f => ({ ...f, CategoryId: id }));

    // fetch category metadata
    this.catalog.getCategoryById(id).subscribe({
      next: (c: any) => {
        if (c) this.categoryName.set(this.lang() === 'ar' ? (c.nameAr || c.nameEn) : (c.nameEn || c.nameAr));
      },
      error: () => { }
    });

    this.loadProducts();
  }

  loadProducts() {
    this.loading.set(true);
    const f = this.filters();
    const params: any = { pageNumber: f.pageNumber, pageSize: f.pageSize };
    if (f.CategoryId) params.CategoryId = f.CategoryId;

    this.catalog.getPublicProducts(params).subscribe({
      next: (res: any) => {
        const items = Array.isArray(res) ? res : (res.items || res.data || []);
        this.products.set(items);
        this.loading.set(false);
      },
      error: () => {
        this.products.set([]);
        this.loading.set(false);
      }
    });
  }
}
