import axios from 'axios';
import { getSession } from 'next-auth/react';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

export const apiClient = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
apiClient.interceptors.request.use(
  async (config) => {
    const session = await getSession();
    if (session?.accessToken) {
      config.headers.Authorization = `Bearer ${session.accessToken}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

// Response interceptor for error handling
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Redirect to login or refresh token
      if (typeof window !== 'undefined') {
        window.location.href = '/auth/login';
      }
    }
    return Promise.reject(error);
  },
);

// API methods
export const api = {
  // Auth
  auth: {
    register: (data: {
      email: string;
      password: string;
      firstName?: string;
      lastName?: string;
      phone?: string;
    }) => apiClient.post('/auth/register', data),
    login: (email: string, password: string) =>
      apiClient.post('/auth/login', { email, password }),
    forgotPassword: (email: string) =>
      apiClient.post('/auth/forgot-password', { email }),
    resetPassword: (token: string, newPassword: string) =>
      apiClient.post('/auth/reset-password', { token, newPassword }),
  },

  // Products
  products: {
    getAll: (params?: {
      categoryId?: number;
      brandId?: number;
      search?: string;
      limit?: number;
      offset?: number;
    }) => apiClient.get('/products', { params }),
    getOne: (id: number) => apiClient.get(`/products/${id}`),
    getBySlug: (slug: string) => apiClient.get(`/products/slug/${slug}`),
    create: (data: any) => apiClient.post('/products', data),
    update: (id: number, data: any) => apiClient.patch(`/products/${id}`, data),
    delete: (id: number) => apiClient.delete(`/products/${id}`),
  },

  // Cart
  cart: {
    get: () => apiClient.get('/cart'),
    add: (productId: number, quantity: number) =>
      apiClient.post('/cart', { productId, quantity }),
    update: (productId: number, quantity: number) =>
      apiClient.patch(`/cart/${productId}`, { quantity }),
    remove: (productId: number) => apiClient.delete(`/cart/${productId}`),
    clear: () => apiClient.delete('/cart'),
  },

  // Orders
  orders: {
    create: (data: {
      addressId?: number;
      items: Array<{ productId: number; quantity: number }>;
      notes?: string;
    }) => apiClient.post('/orders', data),
    getAll: () => apiClient.get('/orders'),
    getOne: (id: number) => apiClient.get(`/orders/${id}`),
    updateStatus: (id: number, status: string) =>
      apiClient.patch(`/orders/${id}/status`, { status }),
  },

  // QPay
  qpay: {
    check: (invoiceId: string) => apiClient.get(`/qpay/check/${invoiceId}`),
    getPayment: (invoiceId: string) =>
      apiClient.get(`/qpay/payment/${invoiceId}`),
    cancelInvoice: (invoiceId: string) =>
      apiClient.delete(`/qpay/invoice/${invoiceId}`),
    getPaymentDetails: (paymentId: string) =>
      apiClient.get(`/qpay/payment-details/${paymentId}`),
    listPayments: (
      startDate: string,
      endDate: string,
      pageNumber?: number,
      pageLimit?: number,
    ) =>
      apiClient.post('/qpay/payments/list', {
        startDate,
        endDate,
        pageNumber,
        pageLimit,
      }),
    refundPayment: (paymentId: string) =>
      apiClient.post(`/qpay/refund/${paymentId}`),
  },

  // Users
  users: {
    getProfile: () => apiClient.get('/users/profile'),
    updateProfile: (data: {
      firstName?: string;
      lastName?: string;
      phone?: string;
    }) => apiClient.patch('/users/profile', data),
  },
};
