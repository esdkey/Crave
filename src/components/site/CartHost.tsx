"use client";

import { useCart } from "./cart-context";
import { CartDrawer } from "./CartDrawer";
import type { OrderDict } from "./OrderForm";
import { SearchOverlay, type SearchableProduct } from "./SearchOverlay";
import type { Locale } from "@/app/[lang]/dictionaries";

type CartDict = {
  title: string;
  empty: string;
  emptyMessage: string;
  continueShopping: string;
  total: string;
  items: string;
  item: string;
  remove: string;
  orderNow: string;
  subtotal: string;
  checkout: string;
  backToCart: string;
  lowStock: string;
};

type SearchDict = {
  placeholder: string;
  noResults: string;
  results: string;
  viewAll: string;
  lowStock: string;
};

export function CartHost({
  lang,
  cartDict,
  orderDict,
  payment,
  searchDict,
  products,
}: {
  lang: Locale;
  cartDict: CartDict;
  orderDict: OrderDict;
  payment: { vodafone: string | null; instapay: string | null };
  searchDict: SearchDict;
  products: SearchableProduct[];
}) {
  const { searchOpen, setSearchOpen } = useCart();

  return (
    <>
      <CartDrawer
        lang={lang}
        dict={cartDict}
        orderDict={orderDict}
        payment={payment}
      />
      <SearchOverlay
        key={searchOpen ? "open" : "closed"}
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        lang={lang}
        dict={searchDict}
        products={products}
      />
    </>
  );
}
