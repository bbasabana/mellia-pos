"use client";

import { useState } from "react";
import { Check, Loader2, PackageX } from "lucide-react";
import { showToast } from "@/components/ui/Toast";
import { purchaseDay } from "./PurchaseHistoryList";
import { fc, unitOne } from "./purchase-format";

export type MissingItem = {
    id: string;
    investmentId: string;
    date: string;
    buyer: string | null;
    productName: string;
    saleUnit: string;
    quantity: number;
    costCdf: number;
    location: string;
};

const PLACES: Record<string, string> = { DEPOT: "Dépôt", ECONOMAT: "Économat", FRIGO: "Frigo", CUISINE: "Cuisine" };

/**
 * Units paid but not delivered yet (« 4 bouteilles manquantes dans le casier »). « Récupéré »
 * puts them in the stock at the destination of the purchase; a smaller number receives part.
 */
export function MissingItemsCard({ items, onChanged }: { items: MissingItem[]; onChanged: () => void }) {
    const [qty, setQty] = useState<Record<string, string>>({});
    const [busy, setBusy] = useState<string | null>(null);

    if (items.length === 0) return null;

    const receive = async (item: MissingItem) => {
        const typed = qty[item.id];
        const quantity = typed === undefined || typed === "" ? item.quantity : Number(typed.replace(",", "."));
        if (!(quantity > 0) || quantity > item.quantity) {
            showToast(`Entre 1 et ${item.quantity.toLocaleString("fr-FR")}`, "error");
            return;
        }
        setBusy(item.id);
        try {
            const res = await fetch("/api/investments", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ movementId: item.id, quantity }),
            });
            const json = await res.json();
            if (!json.success) throw new Error(json.error);
            showToast(
                `${item.productName} : +${quantity.toLocaleString("fr-FR")} ${unitOne(item.saleUnit)}(s) en stock (${PLACES[item.location] ?? item.location})`,
                "success"
            );
            setQty((q) => ({ ...q, [item.id]: "" }));
            onChanged();
        } catch (e) {
            showToast(e instanceof Error ? e.message : "Impossible d'enregistrer", "error");
        } finally {
            setBusy(null);
        }
    };

    return (
        <div className="bg-amber-50 border border-amber-200 rounded-sm">
            <div className="px-4 py-3 border-b border-amber-100 flex items-center gap-2">
                <PackageX size={16} className="text-amber-700" />
                <h3 className="font-bold text-amber-900 text-sm">Manquants à récupérer</h3>
                <span className="text-[11px] text-amber-700">Payés, pas encore reçus : hors stock jusqu&apos;à « Récupéré »</span>
            </div>
            <div className="divide-y divide-amber-100">
                {items.map((item) => (
                    <div key={item.id} className="px-4 py-2.5 flex flex-wrap items-center gap-x-4 gap-y-2">
                        <div className="flex-1 min-w-[200px]">
                            <div className="font-bold text-gray-800 text-sm">
                                {item.productName} · {item.quantity.toLocaleString("fr-FR")} {unitOne(item.saleUnit)}(s)
                            </div>
                            <div className="text-[11px] text-gray-500">
                                Achat du {purchaseDay(item.date)}
                                {item.buyer ? ` par ${item.buyer}` : ""} · vers {PLACES[item.location] ?? item.location} · {fc(item.costCdf)}
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            <input
                                type="number"
                                inputMode="decimal"
                                min={1}
                                max={item.quantity}
                                value={qty[item.id] ?? ""}
                                onChange={(e) => setQty((q) => ({ ...q, [item.id]: e.target.value }))}
                                placeholder={String(item.quantity)}
                                title="Combien sont arrivés (tout par défaut)"
                                className="w-20 p-2 border border-amber-300 rounded text-sm text-center font-bold bg-white outline-none"
                            />
                            <button
                                type="button"
                                onClick={() => receive(item)}
                                disabled={busy !== null}
                                className="px-3 py-2 bg-green-600 text-white text-xs font-bold rounded flex items-center gap-1.5 disabled:opacity-50"
                            >
                                {busy === item.id ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                                Récupéré
                            </button>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
