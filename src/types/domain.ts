export * from '@/lib/schemas';

export interface ApiSuccess<T> {
  data: T;
  meta: {
    providerMode: 'sandbox' | 'authorized_partner';
    requestId?: string;
    [key: string]: unknown;
  };
}

export interface ApiErrorPayload {
  error: {
    code: string;
    message: string;
    requestId: string;
    details?: Array<{ path: string; message: string }>;
  };
}
