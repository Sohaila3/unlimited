import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { OrderService, Order, OrderQueryCriteria, OrderStatus } from '../../../core/order/order.service';
import { I18nService } from '../../../core/i18n/i18n.service';
import { TPipe } from '../../../core/i18n/t.pipe';

@Component({
    standalone: true,
    selector: 'app-buyer-orders',
    templateUrl: './buyer-orders.page.html',
    styleUrls: ['./buyer-orders.page.css'],
    imports: [CommonModule, FormsModule, CurrencyPipe, DatePipe]
})
export class BuyerOrdersPage implements OnInit {
    private readonly orderService = inject(OrderService);
    readonly i18n = inject(I18nService);
    readonly lang = computed(() => this.i18n.lang());

    orders = signal<Order[]>([]);
    loading = signal(false);
    error = signal<string | null>(null);

    // Tabs: 'pending' (BuyerPending), 'active' (InProgress, ReadyForDelivery), 'history' (Delivered, Cancelled, Refunded)
    activeTab = signal<'pending' | 'active' | 'history'>('pending');

    // Cancel Modal
    showCancelModal = signal(false);
    selectedOrder = signal<Order | null>(null);
    cancelReason = signal('');
    cancelling = signal(false);

    // Delivery Modal
    showDeliveryModal = signal(false);
    confirming = signal(false);

    ngOnInit() {
        this.loadOrders();
    }

    setTab(tab: 'pending' | 'active' | 'history') {
        this.activeTab.set(tab);
        this.loadOrders();
    }

    loadOrders() {
        this.loading.set(true);
        this.error.set(null);

        const criteria: OrderQueryCriteria = {};
        const tab = this.activeTab();

        // Map tabs to statuses
        // if tab is pending -> BuyerPending (user needs to confirm execution)
        // if tab is active -> InProgress, CompletedBySeller, SellerPending (waiting for seller proposal)
        // if tab is history -> Delivered, Cancelled

        // BUT the user specifically wants to see "BuyerPending" to confirm execution.
        // And "InProgress" to see progress.
        // "ReadyForDelivery" (CompletedBySeller) to confirm delivery.

        // Let's just fetch ALL and filter client side or fetch by specific status if API supports multiple?
        // API supports single status. We might need multiple calls or just fetch all without status filter and sort client side.
        // Since we don't have "all" status filter, we'll try fetching without status.

        this.orderService.getOrdersForBuyer(criteria, 1, 50).subscribe({
            next: (res) => {
                const all = res.items || [];
                // Filter based on tab
                const filtered = all.filter(o => {
                    const s = o.status;
                    if (tab === 'pending') return s === 'BuyerPending';
                    if (tab === 'active') return ['SellerPending', 'InProgress', 'CompletedBySeller'].includes(s);
                    if (tab === 'history') return ['Delivered', 'Cancelled', 'Refunded'].includes(s);
                    return true;
                });

                // Sort by date desc
                filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

                this.orders.set(filtered);
                this.loading.set(false);
            },
            error: (err) => {
                console.error(err);
                this.error.set(this.lang() === 'ar' ? 'فشل تحميل الطلبات' : 'Failed to load orders');
                this.loading.set(false);
            }
        });
    }

    // Action: Confirm Execution Proposal
    confirmExecution(order: Order, accept: boolean) {
        if (!confirm(this.lang() === 'ar'
            ? (accept ? 'هل أنت موافق على المدة المقترحة؟' : 'هل أنت متأكد من رفض الاقتراح؟')
            : (accept ? 'Do you accept the proposed timeline?' : 'Are you sure you want to reject the proposal?'))) {
            return;
        }

        this.orderService.confirmExecution(order.orderId, accept).subscribe({
            next: () => {
                alert(this.lang() === 'ar' ? 'تم تحديث حالة الطلب' : 'Order status updated');
                this.loadOrders();
            },
            error: () => alert(this.lang() === 'ar' ? 'حدث خطأ' : 'An error occurred')
        });
    }

    // Action: Confirm Delivery
    openConfirmDelivery(order: Order) {
        if (order.status !== 'CompletedBySeller') return;
        if (confirm(this.lang() === 'ar' ? 'هل استلمت الطلب بحالة جيدة؟' : 'Did you receive the order in good condition?')) {
            this.orderService.confirmDelivery(order.orderId).subscribe({
                next: () => {
                    alert(this.lang() === 'ar' ? 'تم تأكيد الاستلام!' : 'Delivery confirmed!');
                    this.loadOrders();
                },
                error: () => alert(this.lang() === 'ar' ? 'فشل تأكيد الاستلام' : 'Failed to confirm delivery')
            });
        }
    }

    // Action: Cancel Order
    openCancelModal(order: Order) {
        this.selectedOrder.set(order);
        this.cancelReason.set('');
        this.showCancelModal.set(true);
    }

    closeCancelModal() {
        this.showCancelModal.set(false);
        this.selectedOrder.set(null);
    }

    submitCancel() {
        const order = this.selectedOrder();
        const reason = this.cancelReason();
        if (!order || !reason) {
            alert(this.lang() === 'ar' ? 'يرجى كتابة سبب الإلغاء' : 'Please provide a cancellation reason');
            return;
        }

        this.cancelling.set(true);
        this.orderService.cancelOrder(order.orderId, reason).subscribe({
            next: () => {
                this.cancelling.set(false);
                this.closeCancelModal();
                alert(this.lang() === 'ar' ? 'تم إلغاء الطلب' : 'Order cancelled');
                this.loadOrders();
            },
            error: () => {
                this.cancelling.set(false);
                alert(this.lang() === 'ar' ? 'فشل إلغاء الطلب' : 'Failed to cancel order');
            }
        });
    }

    getStatusLabel(status: OrderStatus): string {
        const labels: Record<string, { ar: string, en: string }> = {
            'SellerPending': { ar: 'بانتظار البائع', en: 'Waiting for Seller' },
            'BuyerPending': { ar: 'بانتظار موافقتك', en: 'Action Required' },
            'InProgress': { ar: 'قيد التنفيذ', en: 'In Progress' },
            'CompletedBySeller': { ar: 'جاهز للتسليم', en: 'Ready for Delivery' },
            'Delivered': { ar: 'تم التسليم', en: 'Delivered' },
            'Cancelled': { ar: 'ملغي', en: 'Cancelled' },
            'Refunded': { ar: 'مسترجع', en: 'Refunded' }
        };
        return this.lang() === 'ar' ? (labels[status]?.ar || status) : (labels[status]?.en || status);
    }
}
