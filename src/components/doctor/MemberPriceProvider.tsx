"use client";

import { createContext, useContext } from "react";
import type { MemberPriceCopy } from "@/lib/membership-levels";

const MemberPriceContext = createContext<MemberPriceCopy | null>(null);

export function MemberPriceProvider({ value, children }: { value: MemberPriceCopy; children: React.ReactNode }) {
  return <MemberPriceContext.Provider value={value}>{children}</MemberPriceContext.Provider>;
}

export function useMemberPrice(): MemberPriceCopy | null {
  return useContext(MemberPriceContext);
}
