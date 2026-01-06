'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardContent, CardFooter } from '@/components/ui/card';
import { api } from '@/lib/api-client';
import { useCartStore } from '@/store/cart-store';
import { toast } from 'sonner';
import Link from 'next/link';

interface Product {
  id: number;
  name: string;
  slug: string;
  description: string;
  shortDescription: string;
  price: string;
  compareAtPrice: string | null;
  stock: number;
  size: string;
  sizeUnit: string;
  brand: {
    id: number;
    name: string;
  };
  category: {
    id: number;
    name: string;
  };
}

export default function ProductsPage() {
  const router = useRouter();
  const { data: session } = useSession();
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [addingToCart, setAddingToCart] = useState<number | null>(null);
  const { addItem, items } = useCartStore();

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      const response = await api.products.getAll();
      setProducts(response.data);
    } catch (error) {
      console.error('Failed to fetch products:', error);
      toast.error('Failed to load products');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddToCart = async (productId: number) => {
    if (!session) {
      toast.error('Please login to add items to cart');
      router.push('/auth/login');
      return;
    }

    setAddingToCart(productId);
    try {
      await addItem(productId, 1);
      toast.success('Added to cart!');
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to add to cart');
    } finally {
      setAddingToCart(null);
    }
  };

  const formatPrice = (price: string) => {
    return new Intl.NumberFormat('mn-MN').format(parseFloat(price));
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold">Products</h1>
          <div className="flex gap-4">
            {session ? (
              <>
                <Link href="/cart">
                  <Button variant="outline">
                    Cart ({items.length})
                  </Button>
                </Link>
                <Link href="/checkout">
                  <Button>Checkout</Button>
                </Link>
              </>
            ) : (
              <Link href="/auth/login">
                <Button>Login</Button>
              </Link>
            )}
          </div>
        </div>

        {products.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500">No products found</p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {products.map((product) => (
              <Card key={product.id} className="overflow-hidden">
                <div className="h-48 bg-gradient-to-br from-purple-100 to-pink-100 flex items-center justify-center">
                  <span className="text-4xl">🧴</span>
                </div>
                <CardHeader>
                  <div className="text-sm text-gray-500">{product.brand.name}</div>
                  <h2 className="text-xl font-semibold">{product.name}</h2>
                  <p className="text-sm text-gray-600">{product.shortDescription}</p>
                </CardHeader>
                <CardContent>
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-bold">₮{formatPrice(product.price)}</span>
                    {product.compareAtPrice && (
                      <span className="text-sm text-gray-400 line-through">
                        ₮{formatPrice(product.compareAtPrice)}
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-gray-500 mt-1">
                    {product.size} {product.sizeUnit}
                  </p>
                  <p className="text-sm text-gray-500">
                    Stock: {product.stock} available
                  </p>
                </CardContent>
                <CardFooter>
                  <Button
                    onClick={() => handleAddToCart(product.id)}
                    disabled={addingToCart === product.id || product.stock === 0}
                    className="w-full"
                  >
                    {addingToCart === product.id
                      ? 'Adding...'
                      : product.stock === 0
                      ? 'Out of Stock'
                      : 'Add to Cart'}
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
