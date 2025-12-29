import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../api/api.tokens';

export type OrderStatus =
    | 'SellerPending'
    | 'BuyerPending'
    | 'InProgress'
    | 'CompletedBySeller'
    | 'Delivered'
    | 'Cancelled'
    | 'Refunded';

export interface OrderItem {
    productId: number;
    productName?: string;
    price: number;
    quantity: number;
    subtotal: number;
}

export interface Order {
    orderId: number;
    orderNumber?: string;
    status: OrderStatus;
    items: OrderItem[];
    grandTotal: number;
    createdAt: string;
    updatedAt?: string;
    buyerUserId?: number;
    sellerUserId?: number;
    shopId?: number;
    executionDays?: number;
    cancellationReason?: string;
}

export interface OrderQueryCriteria {
    SellerUserId?: number;
    BuyerUserId?: number;
    ShopId?: number;
    Status?: OrderStatus;
    FromDate?: string;
    ToDate?: string;
    MinTotal?: number;
    MaxTotal?: number;
    OrderNumber?: string;
    SortBy?: 'CreatedAt' | 'GrandTotal' | 'Status';
    SortDirection?: 'Asc' | 'Desc';
}

export interface PaginatedOrders {
    items: Order[];
    totalCount: number;
    pageNumber: number;
    pageSize: number;
    totalPages: number;
}

@Injectable({ providedIn: 'root' })
export class OrderService {
    private readonly http = inject(HttpClient);
    private readonly apiBaseUrl = inject(API_BASE_URL);

    // Checkout: creates an order from a cart item
    checkout(cartItemId: number): Observable<Order> {
        return this.http.post<Order>(
            `${this.apiBaseUrl}/api/Order/Checkout/checkout?cartItemId=${cartItemId}`,
            {}
        );
    }

    // Get single order by ID
    getOrder(orderId: number): Observable<Order> {
        return this.http.get<Order>(`${this.apiBaseUrl}/api/Order/GetOrder/${orderId}`);
    }

    // Get orders for buyer (logged-in user as buyer)
    getOrdersForBuyer(
        criteria: OrderQueryCriteria = {},
        pageNumber: number = 1,
        pageSize: number = 20
    ): Observable<PaginatedOrders> {
        let params = new HttpParams()
            .set('pageNumber', pageNumber.toString())
            .set('pageSize', pageSize.toString());

        Object.entries(criteria).forEach(([key, value]) => {
            if (value !== undefined && value !== null) {
                params = params.set(key, String(value));
            }
        });

        return this.http.get<PaginatedOrders>(
            `${this.apiBaseUrl}/api/Order/GetOrdersForBuyer/buyer`,
            { params }
        );
    }

    // Get orders for seller (logged-in user as seller)
    getOrdersForSeller(
        criteria: OrderQueryCriteria = {},
        pageNumber: number = 1,
        pageSize: number = 20
    ): Observable<PaginatedOrders> {
        let params = new HttpParams()
            .set('pageNumber', pageNumber.toString())
            .set('pageSize', pageSize.toString());

        Object.entries(criteria).forEach(([key, value]) => {
            if (value !== undefined && value !== null) {
                params = params.set(key, String(value));
            }
        });

        return this.http.get<PaginatedOrders>(
            `${this.apiBaseUrl}/api/Order/GetOrdersForSeller/seller`,
            { params }
        );
    }

    // Seller proposes execution days
    proposeExecution(orderId: number, executionDays: number): Observable<Order> {
        return this.http.put<Order>(
            `${this.apiBaseUrl}/api/Order/ProposeExecutionBySeller/${orderId}`,
            { executionDays }
        );
    }

    // Mark order ready for delivery (seller)
    markReadyForDelivery(orderId: number): Observable<Order> {
        return this.http.put<Order>(
            `${this.apiBaseUrl}/api/Order/ReadyForDelivery/${orderId}`,
            {}
        );
    }

    // Buyer confirms or rejects proposed execution
    confirmExecution(orderId: number, accept: boolean): Observable<Order> {
        return this.http.put<Order>(
            `${this.apiBaseUrl}/api/Order/ConfirmExecutionByBuyer/${orderId}`,
            { accept }
        );
    }

    // Buyer confirms delivery
    confirmDelivery(orderId: number): Observable<Order> {
        return this.http.put<Order>(
            `${this.apiBaseUrl}/api/Order/ConfirmDelivery/${orderId}`,
            {}
        );
    }

    // Cancel order
    cancelOrder(orderId: number, reason?: string): Observable<void> {
        return this.http.put<void>(
            `${this.apiBaseUrl}/api/Order/CancelOrder/${orderId}`,
            { reason: reason || '' }
        );
    }
}
