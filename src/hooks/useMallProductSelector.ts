
// /src/hooks/useMallProductSelector.ts
"use client";

import React from "react";
import { useModal } from "@/context/ModalContext";
import { ProductSelectorModal } from "@/components/generator/ProductSelectorModal";
import type { MockProduct } from "@/types/generator";

// This interface defines the shape of the options object for the openSelector function.
interface OpenSelectorOptions {
  category: string;
  currentItemId: string;
  onSelect: (selectedProduct: MockProduct) => void;
}

/**
 * A hook to provide a function that opens a product selection modal.
 */
export const useMallProductSelector = () => {
  // Get the modal control functions from our global ModalContext.
  const { openModal, closeModal } = useModal();

  // Define the function that will be returned by the hook.
  const openSelector = (options: OpenSelectorOptions) => {
    // When openSelector is called, it immediately calls openModal from the context.
    openModal(
      React.createElement(ProductSelectorModal, {
        category: options.category,
        onSelect: options.onSelect,
        closeModal: closeModal,
      })
    );
  };

  // Return the openSelector function so components can use it.
  return { openSelector };
};
