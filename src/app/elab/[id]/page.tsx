
"use client";

import React, { useState, useEffect } from 'react';
import { useParams, notFound } from 'next/navigation';
import { getProduct, getProducts } from '@/lib/actions/elab-products';
import type { ProductData } from '@/lib/schema';
import ProductDetailLoading from './loading';
import { ProductCard } from '@/components/product-card';
import { ProductDetailClient } from '@/components/product-detail-client';
import { AppShell } from '@/components/app-shell';

function ProductDetailPageContent() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  
  const [product, setProduct] = useState<(ProductData & { id: string }) | null>(null);
  const [relatedProducts, setRelatedProducts] = useState<ProductData[]>([]);
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    async function fetchData() {
      if (!id) return;
      setLoading(true);
      
      const productData = await getProduct(id);
      if (!productData) {
        notFound();
        return;
      }
      setProduct(productData);

      const allProducts = await getProducts();
      const related = allProducts
        .filter(p => p.category === productData.category && p.id !== productData.id)
        .slice(0, 4);
      setRelatedProducts(related);
      
      setLoading(false);
    }
    fetchData();
  }, [id]);

  if (loading) {
    return <ProductDetailLoading />;
  }

  if (!product) {
    return null;
  }
  
  const categoryPath = product.category ? product.category.split(' > ') : ['General'];

  return (
    <>
      
      <ProductDetailClient product={product} categoryPath={categoryPath} />
      
      {relatedProducts.length > 0 && (
        <div className="container mx-auto py-8 mt-8">
          <h2 className="text-2xl font-bold mb-6">Productos relacionados</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {relatedProducts.map(p => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </div>
      )}
    </>
  );
}

export default function ProductDetailPage() {
    return (
        <AppShell>
            <ProductDetailPageContent />
        </AppShell>
    );
}
