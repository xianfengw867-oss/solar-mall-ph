
// /src/components/generator/ProductSelectorModal.tsx
"use client";

import React from "react";
import { MOCK_PRODUCTS } from "@/utils/solar-calculator";
import type { MockProduct } from "@/types/generator";

interface ProductSelectorModalProps {
  category: string;
  onSelect: (product: MockProduct) => void;
  closeModal: () => void;
}

export const ProductSelectorModal = ({ category, onSelect, closeModal }: ProductSelectorModalProps) => {
  const filteredProducts = MOCK_PRODUCTS.filter(p => p.category === category);

  const handleSelect = (product: MockProduct) => {
    onSelect(product);
    closeModal();
  };

  return (
    <div>
      <h2 className="text-2xl font-bold text-white mb-4">Select a Replacement</h2>
      <div className="space-y-3">
        {filteredProducts.length > 0 ? (
          filteredProducts.map(product => (
            <button 
              key={product.id} 
              onClick={() => handleSelect(product)}
              className="w-full text-left p-3 bg-slate-700 rounded-lg hover:bg-orange-600 transition-colors"
            >
              <p className="font-bold">{product.name}</p>
              <p className="text-sm text-slate-300">SKU: {product.sku}</p>
              <p className="text-sm font-semibold mt-1">Price: PHP {product.sourcingPrice.toLocaleString()}</p>
            </button>
          ))
        ) : (
          <p className="text-slate-400">No other products available in this category.</p>
        )}
      </div>
    </div>
  );
};
