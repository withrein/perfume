'use client';

import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api-client';
import Image from 'next/image';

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
  onSuccess: () => void;
  onCancel: () => void;
}

export function QPayPayment({
  invoiceId,
  qrImage,
  qrText,
  urls,
  onSuccess,
  onCancel,
}: QPayPaymentProps) {
  const [isOpen, setIsOpen] = useState(true);
  const [isChecking, setIsChecking] = useState(false);

  // Poll payment status every 3 seconds
  useEffect(() => {
    if (!invoiceId) return;

    const interval = setInterval(async () => {
      try {
        const response = await api.qpay.check(invoiceId);
        if (response.data.paid_amount > 0) {
          clearInterval(interval);
          onSuccess();
        }
      } catch (error) {
        console.error('Payment check failed:', error);
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [invoiceId, onSuccess]);

  const handleCheckStatus = async () => {
    setIsChecking(true);
    try {
      const response = await api.qpay.check(invoiceId);
      if (response.data.paid_amount > 0) {
        onSuccess();
      } else {
        alert('Payment not yet received. Please complete the payment.');
      }
    } catch (error) {
      console.error('Payment check failed:', error);
    } finally {
      setIsChecking(false);
    }
  };

  const handleClose = () => {
    setIsOpen(false);
    onCancel();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Complete Payment with QPay</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* QR Code */}
          <div className="bg-white p-4 rounded-lg border">
            <div className="text-center">
              <p className="text-sm text-gray-600 mb-4">
                Scan QR code with QPay app
              </p>
              <div className="flex justify-center">
                <Image
                  src={`data:image/png;base64,${qrImage}`}
                  alt="QPay QR Code"
                  width={200}
                  height={200}
                  className="border rounded"
                />
              </div>
            </div>
          </div>

          {/* Deep Links */}
          {urls && urls.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm text-gray-600 text-center">Or pay with:</p>
              <div className="grid gap-2">
                {urls.map((url) => (
                  <Button
                    key={url.name}
                    variant="outline"
                    className="w-full justify-start"
                    asChild
                  >
                    <a href={url.link} target="_blank" rel="noopener noreferrer">
                      <span className="mr-2">{url.description}</span>
                    </a>
                  </Button>
                ))}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-2">
            <Button
              onClick={handleCheckStatus}
              disabled={isChecking}
              className="flex-1"
            >
              {isChecking ? 'Checking...' : 'Check Payment Status'}
            </Button>
            <Button onClick={handleClose} variant="outline" className="flex-1">
              Cancel
            </Button>
          </div>

          <p className="text-xs text-gray-500 text-center">
            Payment status will be automatically checked every 3 seconds
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
