"use client";

import { useEffect } from "react";
import { sealedBuySeen } from "@/lib/sealed-buy-test";

/** Counts one `sealed_buy` "<arm>:seen" per visit (lib/sealed-buy-test.ts). Renders nothing. */
export function SealedBuySeen() {
  useEffect(() => {
    sealedBuySeen();
  }, []);
  return null;
}
