"use client";

import Link from "next/link";
import { actions, useDB } from "@/lib/store";
import { baht, bestPrice, latestPrices, ratingStats, recommend, UNIT_BASE, unitPrice } from "@/lib/stats";
import { ItemImage, Stars, StoreBadge } from "@/components/ui";
import type { Item } from "@/lib/types";
import { useT, type T } from "@/lib/i18n";

type Cell = { node: React.ReactNode; score?: number };
type Row = { label: React.ReactNode; cells: Cell[]; better?: "low" | "high" };

export default function ComparePage() {
  const db = useDB();
  const t = useT();
  const items = db.compare.map((id) => db.items.find((i) => i.id === id)).filter((i): i is Item => !!i);
  const others = db.items.filter((i) => !db.compare.includes(i.id));
  const units = new Set(items.map((i) => i.unit));
  const sameUnit = units.size === 1;

  const rows: Row[] = [];
  if (items.length) {
    rows.push({ label: t("compare.brand"), cells: items.map((i) => ({ node: i.brand })) });
    rows.push({ label: t("compare.category"), cells: items.map((i) => ({ node: i.category })) });
    rows.push({ label: t("compare.size"), cells: items.map((i) => ({ node: `${i.size} ${i.unit}`, score: sameUnit ? i.size : undefined })), better: "high" });

    for (const s of db.stores) {
      if (!items.some((i) => latestPrices(db, i.id).some((p) => p.storeId === s.id))) continue;
      rows.push({
        label: <StoreBadge store={s} />,
        better: "low",
        cells: items.map((i) => {
          const p = latestPrices(db, i.id).find((x) => x.storeId === s.id);
          return p ? { node: <>{baht(p.price)}{p.promo && <div className="text-xs text-amber-600">🏷 {p.promo}</div>}</>, score: p.price } : { node: <span className="text-zinc-400">—</span> };
        }),
      });
    }

    rows.push({
      label: t("compare.best"),
      better: "low",
      cells: items.map((i) => {
        const b = bestPrice(db, i.id);
        return b ? { node: <span className="inline-flex items-center gap-1">{baht(b.price)} <StoreBadge store={db.stores.find((s) => s.id === b.storeId)} /></span>, score: b.price } : { node: "—" };
      }),
    });

    rows.push({
      label: sameUnit ? t("compare.pricePer", { unit: UNIT_BASE[[...units][0]].label }) : t("compare.unitPrice"),
      better: "low",
      cells: items.map((i) => {
        const b = bestPrice(db, i.id);
        if (!b) return { node: "—" };
        const u = unitPrice(i, b.price);
        return { node: `${baht(u)} / ${UNIT_BASE[i.unit].label}`, score: sameUnit ? u : undefined };
      }),
    });

    rows.push({
      label: t("compare.rating"),
      better: "high",
      cells: items.map((i) => {
        const r = ratingStats(db, i.id);
        return r.count ? { node: <span className="inline-flex items-center gap-1"><Stars value={r.avg} /> {r.avg.toFixed(1)}</span>, score: r.avg } : { node: <span className="text-zinc-400">{t("compare.noReviews")}</span> };
      }),
    });
    rows.push({ label: t("compare.reviews"), cells: items.map((i) => ({ node: ratingStats(db, i.id).count })) });

    const attrKeys = [...new Set(items.flatMap((i) => Object.keys(i.attributes)))];
    for (const k of attrKeys) rows.push({ label: k, cells: items.map((i) => ({ node: i.attributes[k] ?? <span className="text-zinc-400">—</span> })) });
  }

  const verdict = buildVerdict(db, items, t);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="mr-auto text-2xl font-bold">{t("compare.title")}</h1>
        {items.length < 4 && others.length > 0 && (
          <select className="input w-auto" value="" onChange={(e) => e.target.value && actions.toggleCompare(e.target.value)} aria-label={t("compare.addAria")}>
            <option value="">{t("compare.addPh")}</option>
            {others.map((i) => <option key={i.id} value={i.id}>{i.name} ({i.size} {i.unit})</option>)}
          </select>
        )}
        {items.length > 0 && <button className="btn-ghost" onClick={() => actions.clearCompare()}>{t("compare.clearAll")}</button>}
      </div>

      {items.length === 0 ? (
        <div className="card p-10 text-center text-zinc-500">
          {t("compare.empty")} <Link href="/" className="text-indigo-600 underline">{t("nav.browse")} →</Link>
        </div>
      ) : (
        <>
          {(verdict.pick || verdict.notes.length > 0) && (
            <div className="card space-y-3 border-indigo-200 bg-indigo-50 p-4 text-sm dark:border-indigo-900 dark:bg-indigo-950">
              {verdict.pick && (
                <div className="flex items-start gap-3">
                  <ItemImage item={verdict.pick} className="h-14 w-14 text-3xl" />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold uppercase tracking-wide text-indigo-700 dark:text-indigo-300">🏆 {t("verdict.pick")}</div>
                    <Link href={`/items/${verdict.pick.id}`} className="text-base font-bold hover:text-indigo-600">{verdict.pick.name}</Link>
                    <ul className="mt-1 list-disc space-y-0.5 pl-4 text-zinc-700 dark:text-zinc-300">
                      {verdict.reasons.map((r, i) => <li key={i}>{r}</li>)}
                    </ul>
                  </div>
                </div>
              )}
              {verdict.notes.length > 0 && (
                <div className={`space-y-1 ${verdict.pick ? "border-t border-indigo-200 pt-3 dark:border-indigo-900" : ""}`}>
                  {!verdict.pick && <div className="font-semibold text-indigo-900 dark:text-indigo-200">{t("compare.verdict")}</div>}
                  {verdict.notes.map((v, i) => <div key={i}>{v}</div>)}
                </div>
              )}
            </div>
          )}
          {!sameUnit && items.length > 1 && (
            <p className="text-sm text-amber-600">{t("compare.unitsWarn", { units: [...units].join(", ") })}</p>
          )}
          <div className="card overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-zinc-800">
                  <th className="w-36 p-3" />
                  {items.map((i) => (
                    <th key={i.id} className="p-3 text-left align-top font-normal">
                      <div className="flex items-start gap-2">
                        <ItemImage item={i} className="h-14 w-14 text-3xl" />
                        <div className="min-w-0 flex-1">
                          <Link href={`/items/${i.id}`} className="font-semibold hover:text-indigo-600">{i.name}</Link>
                          {i.nameTh && <div className="text-xs text-zinc-500">{i.nameTh}</div>}
                        </div>
                        <button onClick={() => actions.toggleCompare(i.id)} className="text-zinc-400 hover:text-red-600" aria-label={t("compare.remove", { name: i.name })}>✕</button>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r, ri) => {
                  const scores = r.cells.map((c) => c.score).filter((s): s is number => s != null);
                  const win = r.better && scores.length > 1 && new Set(scores).size > 1 ? (r.better === "low" ? Math.min(...scores) : Math.max(...scores)) : undefined;
                  return (
                    <tr key={ri} className="border-b border-zinc-100 last:border-0 dark:border-zinc-800">
                      <th className="p-3 text-left text-xs font-medium text-zinc-500">{r.label}</th>
                      {r.cells.map((c, ci) => (
                        <td key={ci} className={`p-3 ${win != null && c.score === win ? "bg-emerald-50 font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300" : ""}`}>
                          {c.node}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-zinc-500">{t("compare.legend")}</p>
        </>
      )}
    </div>
  );
}

function buildVerdict(db: ReturnType<typeof useDB>, items: Item[], t: T): { pick?: Item; reasons: string[]; notes: string[] } {
  if (items.length < 2) return { reasons: [], notes: [] };
  const rec = recommend(db, items);
  const { pick, cheapest, nextCheapest, bestRated } = rec;
  const reasons: string[] = [];
  const notes: string[] = [];
  const storeName = (id?: string) => db.stores.find((s) => s.id === id)?.name ?? "";
  const pctOver = (a: number, b: number) => Math.round(((a - b) / b) * 100);

  if (pick) {
    const unit = UNIT_BASE[pick.item.unit].label;
    if (rec.byPrice && cheapest && nextCheapest) {
      if (pick === cheapest) {
        const pct = Math.round((1 - cheapest.unit! / nextCheapest.unit!) * 100);
        reasons.push(t(pct >= 1 ? "verdict.whyCheapest" : "verdict.whySamePrice", { unit, price: baht(pick.unit!), store: storeName(pick.best?.storeId), pct, other: nextCheapest.item.name }));
      } else {
        reasons.push(t("verdict.whyPricier", { pct: pctOver(pick.unit!, cheapest.unit!), unit, other: cheapest.item.name }));
      }
    } else {
      reasons.push(t("verdict.ratingOnly"));
    }
    if (pick.rating.count) {
      reasons.push(t(pick === bestRated ? "verdict.whyTopRated" : "verdict.whyRating", { avg: pick.rating.avg.toFixed(1), n: pick.rating.count }));
      if (pick.rating.count < 3) reasons.push(t("verdict.fewReviews"));
    } else {
      reasons.push(t(rec.anyRated ? "verdict.whyUnrated" : "verdict.priceOnly"));
    }
    if (rec.close && rec.runnerUp) reasons.push(t("verdict.close", { other: rec.runnerUp.item.name }));
  }

  // Runners-up worth knowing about when they aren't the pick
  if (cheapest && cheapest !== pick) {
    notes.push(t("verdict.value", { name: cheapest.item.name, price: baht(cheapest.unit!), unit: UNIT_BASE[cheapest.item.unit].label, store: storeName(cheapest.best?.storeId) }));
  }
  if (bestRated && bestRated !== pick) {
    notes.push(t("verdict.rated", { name: bestRated.item.name, avg: bestRated.rating.avg.toFixed(1), n: bestRated.rating.count }));
  }
  // Which store wins most head-to-heads, among the items sold at more than one store
  const wins = new Map<string, number>();
  let contested = 0;
  for (const i of items) {
    const ps = latestPrices(db, i.id);
    if (ps.length < 2) continue;
    contested++;
    if (ps[0].price < ps[1].price) wins.set(ps[0].storeId, (wins.get(ps[0].storeId) ?? 0) + 1);
  }
  if (wins.size) {
    const [sid, n] = [...wins.entries()].sort((a, b) => b[1] - a[1])[0];
    notes.push(t("verdict.store", { store: storeName(sid), n, total: contested }));
  }
  return { pick: pick?.item, reasons, notes };
}
