
// /src/components/generator/MaterialCard.tsx
"use client";

import React, { useState } from "react";
import type { BOMItem, MockProduct } from "@/types/generator";
import { AnimatePresence, motion } from "framer-motion";
import { useCart } from "@/context/CartContext";
import { useMallProductSelector } from "@/hooks/useMallProductSelector";
import { useGeneratorStore } from "@/store/useGeneratorStore";
import { useToast } from "@/context/ToastContext";

export const MaterialCard = ({ item }: { item: BOMItem }) => {
  const { addToCart } = useCart();
  const { addToast } = useToast();
  const { updateMaterialInBOM } = useGeneratorStore();
  const { openSelector } = useMallProductSelector();

  const { product, quantity, subtotal } = item;
  const [isExpanded, setIsExpanded] = useState(false);
  const [isSwapped, setIsSwapped] = useState(false);

  const isAuxPackage = product.category === "MOUNTING_KIT";

  const handleSelectFromStore = () => {
    openSelector({
      category: product.category,
      currentItemId: product.id,
      onSelect: (selectedProduct: MockProduct) => {
        updateMaterialInBOM(product.id, selectedProduct);
        setIsSwapped(true);
      },
    });
  };

  return (
<div className="bg-slate-50 p-4 rounded-xl border border-slate-100 flex flex-col justify-between relative">
      {isSwapped && (
          <div className="absolute top-2 right-2 bg-blue-500 text-white text-xs font-bold px-2 py-1 rounded-full">Swapped</div>
      )}
      <div>
        {product.image && (
            <img src={product.image} alt={product.name} className="w-full h-32 object-cover rounded-md mb-4" />
        )}
        <p className="font-bold text-lg">{product.name}</p>
        <p className="text-xs text-slate-400 font-mono mb-2">SKU: {product.sku}</p>
        <p className="text-sm font-mono">Qty: {quantity}</p>
        <p className="text-sm font-mono">Price: PHP {product.sourcingPrice.toLocaleString()}</p>
        <p className="text-md font-bold font-mono mt-2 border-t border-slate-700 pt-2">Subtotal: PHP {subtotal.toLocaleString()}</p>
      </div>

      {isAuxPackage && (
        <div className="mt-2">
          <button onClick={() => setIsExpanded(!isExpanded)} className="text-sm text-orange-400 hover:underline">
            {isExpanded ? "Hide" : "View Full Details"} {isExpanded ? "▴" : "▾"}
          </button>
          <AnimatePresence>
            {isExpanded && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="text-xs text-slate-400 mt-2 font-mono overflow-hidden">
                <p>- Mounting Rails x {quantity * 4}</p>
                <p>- Mid Clamps x {quantity * 8}</p>
                <p>- End Clamps x 4</p>
                <p>- L-Feet x {quantity * 4}</p>
                <p>- Grounding Lugs & Wires</p>
                <p>- Assorted PV-rated Cables, MC4 Connectors & Breakers</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      <div className="mt-4 flex flex-col sm:flex-row gap-2">
        <button onClick={() => {
            const productForCart = { id: product.id, name: product.name, priceSourcing: product.sourcingPrice, ats_snapshot: Infinity };
            addToCart(productForCart, "SOURCING", quantity);
            addToast(`${quantity} x ${product.name} added to cart!`, "success");
        }} className="w-full text-sm bg-green-600 hover:bg-green-700 py-2 rounded-md font-semibold">
          Add to Cart
        </button>
        <button onClick={handleSelectFromStore} className="w-full text-sm bg-sky-600 hover:bg-sky-700 py-2 rounded-md font-semibold">
          Select from Store
        </button>
      </div>
    </div>
  );
};
