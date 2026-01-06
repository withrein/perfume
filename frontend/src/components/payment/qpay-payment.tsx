'use client';

import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { api } from '@/lib/api-client';
import Image from 'next/image';
import { toast } from 'sonner';
import { CheckCircle2, Loader2, QrCode, Copy, RefreshCw } from 'lucide-react';

interface QPayPaymentProps {
  invoiceId: string;
  qrImage: string;
  qrText: string;
  urls: Array<{
    name: string;
    description: string;
    logo: string;
    link: string;
  }>;
  amount?: number;
  onSuccess: () => void;
  onCancel: () => void;
}

export function QPayPayment({
  invoiceId,
  qrImage,
  qrText,
  urls,
  amount,
  onSuccess,
  onCancel,
}: QPayPaymentProps) {
  const [isOpen, setIsOpen] = useState(true);
  const [isChecking, setIsChecking] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState<'pending' | 'checking' | 'success'>('pending');
  const [countdown, setCountdown] = useState(3);
  const [isMobile, setIsMobile] = useState(false);

  // Detect if user is on mobile
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(/iPhone|iPad|iPod|Android/i.test(navigator.userAgent));
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Poll payment status every 3 seconds
  useEffect(() => {
    if (!invoiceId || paymentStatus === 'success') return;

    const interval = setInterval(async () => {
      setCountdown(3);
      try {
        const response = await api.qpay.check(invoiceId);
        if (response.data.paid_amount > 0) {
          clearInterval(interval);
          setPaymentStatus('success');
          toast.success('Payment successful!');
          setTimeout(() => onSuccess(), 1500);
        }
      } catch (error) {
        console.error('Payment check failed:', error);
      }
    }, 3000);

    // Countdown timer
    const countdownInterval = setInterval(() => {
      setCountdown((prev) => (prev > 1 ? prev - 1 : 3));
    }, 1000);

    return () => {
      clearInterval(interval);
      clearInterval(countdownInterval);
    };
  }, [invoiceId, onSuccess, paymentStatus]);

  const handleCheckStatus = async () => {
    setIsChecking(true);
    setPaymentStatus('checking');
    try {
      const response = await api.qpay.check(invoiceId);
      if (response.data.paid_amount > 0) {
        setPaymentStatus('success');
        toast.success('Payment successful!');
        setTimeout(() => onSuccess(), 1500);
      } else {
        setPaymentStatus('pending');
        toast.info('Payment not yet received', {
          description: 'Please complete the payment by scanning the QR code.',
        });
      }
    } catch (error) {
      console.error('Payment check failed:', error);
      setPaymentStatus('pending');
      toast.error('Failed to check payment status');
    } finally {
      setIsChecking(false);
    }
  };

  const handleCopyQR = () => {
    navigator.clipboard.writeText(qrText);
    toast.success('QR code copied to clipboard');
  };

  const handleCancelInvoice = async () => {
    if (!confirm('Are you sure you want to cancel this payment?')) {
      return;
    }

    setIsCancelling(true);
    try {
      await api.qpay.cancelInvoice(invoiceId);
      toast.success('Payment cancelled');
      setIsOpen(false);
      onCancel();
    } catch (error) {
      console.error('Failed to cancel payment:', error);
      toast.error('Failed to cancel payment');
    } finally {
      setIsCancelling(false);
    }
  };

  const handleClose = () => {
    setIsOpen(false);
    onCancel();
  };

  if (paymentStatus === 'success') {
    return (
      <Dialog open={isOpen} onOpenChange={handleClose}>
        <DialogContent className="max-w-md">
          <div className="flex flex-col items-center justify-center py-8">
            <div className="w-20 h-20 rounded-full bg-gray-100 flex items-center justify-center mb-4">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <h2 className="text-2xl font-bold mb-2">
              Payment Successful!
            </h2>
            <p className="text-gray-500 text-center">
              Your order has been confirmed. Redirecting...
            </p>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center">
                <QrCode className="w-5 h-5" />
              </div>
              <div>
                <DialogTitle className="text-xl">QPay Payment</DialogTitle>
                <p className="text-sm text-gray-500">Scan to complete payment</p>
              </div>
            </div>
            <Badge variant="outline" className="animate-pulse">
              <Loader2 className="w-3 h-3 mr-1 animate-spin" />
              Waiting...
            </Badge>
          </div>
        </DialogHeader>

        <div className="space-y-6 pt-4">
          {/* QR Code Section */}
          <div className="bg-gray-100 p-6 rounded-2xl border">
            <div className="flex flex-col items-center">
              <div className="bg-white p-4 rounded-xl shadow-lg mb-4">
                <Image
                  src={`data:image/png;base64,${qrImage}`}
                  alt="QPay QR Code"
                  width={220}
                  height={220}
                  className="rounded-lg"
                />
              </div>
              
              <p className="text-sm text-gray-500 text-center mb-3">
                Open your banking app and scan this QR code
              </p>
              
              <Button
                variant="outline"
                size="sm"
                onClick={handleCopyQR}
                className="gap-2"
              >
                <Copy className="w-4 h-4" />
                Copy QR Code
              </Button>
            </div>
          </div>

          {/* Mobile Bank Links - Only show on mobile devices */}
          {isMobile && urls && urls.length > 0 && (
            <div className="space-y-3">
              <p className="text-sm font-medium text-center">Or pay directly with:</p>
              <div className="grid grid-cols-2 gap-2">
                {urls.slice(0, 6).map((url) => (
                  <Button
                    key={url.name}
                    variant="outline"
                    className="h-auto py-3 justify-start gap-2"
                    asChild
                  >
                    <a href={url.link}>
                      {url.logo && (
                        <Image
                          src={url.logo}
                          alt={url.name}
                          width={24}
                          height={24}
                          className="rounded"
                          unoptimized
                        />
                      )}
                      <span className="text-xs truncate">{url.description}</span>
                    </a>
                  </Button>
                ))}
              </div>
            </div>
          )}

          {/* Supported Banks - Desktop only */}
          {!isMobile && (
            <div className="text-center">
              <p className="text-xs text-muted-foreground mb-2">Supported banks:</p>
              <div className="flex flex-wrap justify-center gap-2">
                {['Khan Bank', 'Golomt', 'State Bank', 'TDB', 'Xac Bank', 'M Bank'].map((bank) => (
                  <Badge key={bank} variant="secondary" className="text-xs">
                    {bank}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {/* Status Check */}
          <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <RefreshCw className={`w-4 h-4 ${isChecking ? 'animate-spin' : ''}`} />
            <span>Auto-checking in {countdown}s</span>
          </div>

          {/* Actions */}
          <div className="flex gap-3">
            <Button
              onClick={handleCheckStatus}
              disabled={isChecking || isCancelling}
              className="flex-1 gap-2"
            >
              {isChecking ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Checking...
                </>
              ) : (
                <>
                  <RefreshCw className="w-4 h-4" />
                  Check Payment
                </>
              )}
            </Button>
            <Button
              onClick={handleClose}
              variant="outline"
              disabled={isChecking || isCancelling}
            >
              Close
            </Button>
          </div>

          {/* Cancel */}
          <Button
            onClick={handleCancelInvoice}
            variant="ghost"
            size="sm"
            disabled={isChecking || isCancelling}
            className="w-full text-destructive hover:text-destructive hover:bg-destructive/10"
          >
            {isCancelling ? 'Cancelling...' : 'Cancel Payment'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
