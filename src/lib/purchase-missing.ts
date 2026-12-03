/**
 * Bottles (or pieces…) paid in a purchase but not delivered yet: « 1 casier de 24, 4 manquants ».
 *
 * They are kept on the purchase as a stock movement that moves nothing (type ADJUSTMENT, no
 * from / to location), so the purchase keeps its full cost and the cost price is computed on
 * everything paid, while the stock only holds what really arrived. When the supplier hands
 * them over, « Récupéré » turns them into a normal stock entry (IN) at their destination.
 */

export const MISSING_TAG = "Manquant à récupérer";

/** Reason of a pending movement; the destination travels in it (the movement has no location). */
export function missingReason(location: string, investmentId: string): string {
  return `${MISSING_TAG} → ${location} #${investmentId.slice(-4)}`;
}

type MovementLike = {
  type: string;
  investmentId?: string | null;
  fromLocation?: string | null;
  toLocation?: string | null;
  reason?: string | null;
};

export function isMissing(m: MovementLike): boolean {
  return (
    m.type === "ADJUSTMENT" &&
    !!m.investmentId &&
    !m.fromLocation &&
    !m.toLocation &&
    !!m.reason?.startsWith(MISSING_TAG)
  );
}

/** Where the missing units go once received. */
export function missingLocation(m: MovementLike): string {
  return m.reason?.match(/→ ([A-Z_]+)/)?.[1] ?? "DEPOT";
}

/** Prisma filter of the pending missing movements. */
export const MISSING_WHERE = {
  type: "ADJUSTMENT" as const,
  investmentId: { not: null },
  fromLocation: null,
  toLocation: null,
  reason: { startsWith: MISSING_TAG },
};
