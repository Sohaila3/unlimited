import { Component, Input, Output, EventEmitter, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { Product } from '../../../core/models/catalog.models';
import { I18nService } from '../../../core/i18n/i18n.service';

export type ProductCardMode = 'public' | 'seller' | 'admin';

@Component({
    selector: 'app-product-card',
    standalone: true,
    imports: [CommonModule, RouterModule],
    templateUrl: './product-card.component.html',
    styleUrls: ['./product-card.component.css']
})
export class ProductCardComponent {
    private readonly i18n = inject(I18nService);
    protected readonly lang = computed(() => this.i18n.lang());

    @Input() product!: Product | any; // accepting any for flexibility with backend models
    @Input() mode: ProductCardMode = 'public';
    @Input() addingToCart = false;

    // runtime boolean helpers to avoid strict template type comparisons
    get isSeller(): boolean {
        return this.mode === 'seller';
    }

    get isAdmin(): boolean {
        return this.mode === 'admin';
    }

    get isPublic(): boolean {
        return this.mode === 'public';
    }

    @Output() addToCart = new EventEmitter<Product>();
    @Output() view = new EventEmitter<Product>();
    @Output() edit = new EventEmitter<Product>();
    @Output() delete = new EventEmitter<Product>();
    @Output() approve = new EventEmitter<Product>();
    @Output() reject = new EventEmitter<Product>();
    @Output() toggleStatus = new EventEmitter<Product>();

    get imageUrl(): string {
        const rawUrl = this.product.images?.[0]?.url || this.product.imageUrl || this.product.mainImage;

        if (!rawUrl) return 'assets/placeholder.png';

        // If already a full URL, use as-is
        if (rawUrl.startsWith('http://') || rawUrl.startsWith('https://') || rawUrl.startsWith('/uploads/')) {
            return rawUrl;
        }

        // If just a filename, build the full path (images are stored in /uploads/products/)
        return `/uploads/products/${rawUrl}`;
    }

    get title(): string {
        return this.product.title || this.product.name || 'Untitled';
    }

    get price(): number {
        return this.product.price || 0;
    }

    get status(): string {
        return this.product.approvalStatus || this.product.status || 'Active';
    }

    onAddToCart(event: Event) {
        event.stopPropagation();
        event.preventDefault();
        this.addToCart.emit(this.product);
    }

    onEdit(event: Event) {
        event.stopPropagation();
        event.preventDefault();
        this.edit.emit(this.product);
    }

    onDelete(event: Event) {
        event.stopPropagation();
        event.preventDefault();
        if (confirm(this.lang() === 'ar' ? 'هل أنت متأكد من حذف هذا المنتج؟' : 'Are you sure you want to delete this product?')) {
            this.delete.emit(this.product);
        }
    }

    onApprove(event: Event) {
        event.stopPropagation();
        event.preventDefault();
        this.approve.emit(this.product);
    }

    onReject(event: Event) {
        event.stopPropagation();
        event.preventDefault();
        this.reject.emit(this.product);
    }

    onToggleStatus(event: Event) {
        event.stopPropagation();
        event.preventDefault();
        this.toggleStatus.emit(this.product);
    }

    onImageError(ev: Event) {
        const img = ev.target as HTMLImageElement;
        if (img) img.src = 'assets/placeholder.png';
    }
}
