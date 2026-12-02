"use client";

/* The workspace's raise window, as a context: `offer(then)` opens it. Null outside a workspace. */
import { createContext, useContext } from "react";

export type OfferThen = { run: () => void; label: string };
export type CreditOffer = { offer: (then?: OfferThen) => void };

export const CreditOfferContext = createContext<CreditOffer | null>(null);

export const useCreditOffer = () => useContext(CreditOfferContext);
