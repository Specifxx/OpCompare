"use client";

import { useEffect } from "react";
import { metaOnce } from "@/lib/meta-test-track";

/** op-meta's exposure: once a visit, in both arms, on a page that carries the strip. Renders nothing. */
export function MetaSeen() {
  useEffect(() => metaOnce("seen"), []);
  return null;
}
