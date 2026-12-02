/*
 * What a customer pays for music: credits per mixed post, the same unit and ledger
 * as AI drafting and media. The rate lives in AI_MEDIA_CREDIT_RATES_JSON under
 * "music-track"; unset means UNPRICED (null), never a guessed zero. Previews are
 * never charged to the customer, and a reschedule reuses the mix it already paid for.
 */
import { creditsForQuantity, parseCreditRates } from "@/lib/media/credit-rates";

export const MUSIC_RATE_KEY = "music-track";

export const musicCredits = (): number | null => creditsForQuantity(MUSIC_RATE_KEY, 1, parseCreditRates(process.env.AI_MEDIA_CREDIT_RATES_JSON));
