"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { formatPrice } from "@/lib/cart";


interface Receipt {
  orderId: string;
  total: number;
  itemCount: number;
  name: string;
}

const subscribeToHydration = () => () => {};
const getHydratedSnapshot = () => true;
const getServerHydratedSnapshot = () => false;

function loadReceipt(): Receipt | null {
  if (typeof window === "undefined") return null;

  try {
    const raw = sessionStorage.getItem("shoplite-last-order");
    return raw ? (JSON.parse(raw) as Receipt) : null;
  } catch {
    return null;
  }
}

/**
 * Reads the receipt the checkout page saved to sessionStorage and shows the
 * order total / item count. Renders nothing if the receipt is missing
 * (e.g. the page was opened directly) — the order id in the URL is the
 * source of truth.
 */
export default function OrderSuccessClient() {
  // Read sessionStorage in the lazy state initializer. `isLoaded` keeps the
  // receipt hidden during hydration so the first client render matches the
  // server render, then shows it in the browser.
  const [receipt] = useState<Receipt | null>(loadReceipt);
  const isLoaded = useSyncExternalStore(
      subscribeToHydration,
      getHydratedSnapshot,
      getServerHydratedSnapshot,
  );

  useEffect(() => {
    try {
      sessionStorage.removeItem("shoplite-last-order");
    } catch {
      // Storage unavailable — there is nothing to clean up.
    }
  }, []);

  if (!isLoaded || !receipt) return null;

  return (
      <div className="mx-auto mt-4 max-w-md rounded-xl border border-zinc-200 bg-white p-5 text-left text-sm shadow-sm">
        <dl className="space-y-2">
          <div className="flex justify-between">
            <dt className="text-zinc-500">Placed by</dt>
            <dd className="font-medium text-zinc-900">{receipt.name}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-zinc-500">Items</dt>
            <dd className="font-medium text-zinc-900">{receipt.itemCount}</dd>
          </div>
          <div className="flex justify-between border-t border-zinc-200 pt-2 text-base font-bold">
            <dt>Total paid (demo)</dt>
            <dd>{formatPrice(receipt.total)}</dd>
          </div>
        </dl>
      </div>
  );
}
