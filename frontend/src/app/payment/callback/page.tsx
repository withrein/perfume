'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { api } from '@/lib/api-client';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Loader2Icon, CheckCircleIcon, XCircleIcon } from 'lucide-react';
import { toast } from 'sonner';

type PaymentStatus = 'loading' | 'success' | 'failed';

export default function PaymentCallbackPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [status, setStatus] = useState<PaymentStatus>('loading');
  const [orderNumber, setOrderNumber] = useState<string>('');
  const [isOpen, setIsOpen] = useState(true);

  useEffect(() => {
    const invoiceId = searchParams.get('invoice_id');
    const paymentId = searchParams.get('payment_id');
    const paymentStatus = searchParams.get('payment_status');

    if (!invoiceId) {
      setStatus('failed');
      toast.error('Invalid payment callback');
      return;
    }
    const _paymentId = paymentId || undefined;
    // Verify payment status
    verifyPayment(invoiceId, _paymentId);
  }, [searchParams]);

  const verifyPayment = async (invoiceId: string, paymentId?: string) => {
    try {
      const response = await api.qpay.getPayment(invoiceId);
      const payment = response.data;

      if (payment.status === 'completed' || payment.status === 'paid') {
        setStatus('success');
        setOrderNumber(payment.order?.orderNumber || '');

        toast.success('Payment successful!', {
          description: 'Your order has been confirmed.',
        });

        // Redirect to orders page after 3 seconds
        setTimeout(() => {
          setIsOpen(false);
          router.push('/orders?success=true');
        }, 3000);
      } else {
        setStatus('failed');
        toast.error('Payment not completed', {
          description: 'Please complete the payment or try again.',
        });
      }
    } catch (error) {
      console.error('Payment verification failed:', error);
      setStatus('failed');
      toast.error('Payment verification failed', {
        description: 'Please contact support if this issue persists.',
      });
    }
  };

  const handleContinue = () => {
    setIsOpen(false);
    if (status === 'success') {
      router.push('/orders?success=true');
    } else {
      router.push('/cart');
    }
  };

  const handleClose = () => {
    setIsOpen(false);
    // Continue to redirect destination after modal closes
    setTimeout(() => {
      if (status === 'success') {
        router.push('/orders?success=true');
      } else {
        router.push('/cart');
      }
    }, 300);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <Dialog open={isOpen} onOpenChange={handleClose}>
        <DialogContent
          className="max-w-md"
          onPointerDownOutside={(e) => e.preventDefault()}
          onEscapeKeyDown={(e) => e.preventDefault()}
        >
          <DialogHeader>
            <DialogTitle className="sr-only">Payment Status</DialogTitle>
          </DialogHeader>

          <div className="text-center py-6">
            {status === 'loading' && (
              <>
                <Loader2Icon className="w-16 h-16 mx-auto mb-4 animate-spin text-blue-500" />
                <h2 className="text-2xl font-bold mb-2">Verifying Payment...</h2>
                <p className="text-gray-500">
                  Please wait while we confirm your payment.
                </p>
              </>
            )}

            {status === 'success' && (
              <>
                <CheckCircleIcon className="w-16 h-16 mx-auto mb-4 text-green-500" />
                <h2 className="text-2xl font-bold mb-2 text-green-600">
                  Payment Successful!
                </h2>
                <p className="text-gray-600 mb-1">
                  Your order has been confirmed.
                </p>
                {orderNumber && (
                  <p className="text-sm text-gray-500 mb-6">
                    Order Number:{' '}
                    <span className="font-mono font-medium">{orderNumber}</span>
                  </p>
                )}
                <p className="text-sm text-gray-500 mb-4">
                  Redirecting to your orders...
                </p>
                <Button onClick={handleContinue} className="w-full">
                  View My Orders
                </Button>
              </>
            )}

            {status === 'failed' && (
              <>
                <XCircleIcon className="w-16 h-16 mx-auto mb-4 text-red-500" />
                <h2 className="text-2xl font-bold mb-2 text-red-600">
                  Payment Failed
                </h2>
                <p className="text-gray-600 mb-6">
                  We couldn't verify your payment. Please try again or contact
                  support.
                </p>
                <div className="flex gap-3 justify-center">
                  <Button onClick={() => router.push('/cart')} variant="outline">
                    Back to Cart
                  </Button>
                  <Button onClick={() => router.push('/orders')}>
                    View Orders
                  </Button>
                </div>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
