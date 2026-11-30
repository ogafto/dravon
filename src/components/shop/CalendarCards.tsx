"use client";

import type { PickerProduct } from "@/lib/mode-picker";
import { ItemArt } from "../ItemArt";
import { PixelIcon } from "../PixelIcon";
import { Rich } from "../Rich";
import { priceParts, useQuickAdd } from "./useQuickAdd";

/** Iskry wokół obrazka (pozycje w % sceny). */
const SPARKS: [number, number][] = [[18, 22], [80, 18], [12, 62], [86, 58], [30, 88], [72, 86], [48, 8]];

/**
 * Karty kalendarzy adwentowych (user 30.11, wzór od usera): tekstura z gry z iskrami, nazwa, pasek „Wartość kalendarza”,
 * trzy krótkie punkty i duży przycisk z ceną (bez „/ 24 dni” – kupiony później kalendarz oddaje wszystkie zaległe dni).
 */
export function CalendarCards({ mode, items }: { mode: string; items: PickerProduct[] }) {
  const quickAdd = useQuickAdd(mode);
  return (
    <div className="kals">
      {items.map(({ product, perks, accent }, i) => {
        const variant = product.variants[0];
        const { whole, cents } = priceParts(variant.price, variant.label);
        return (
          <article key={product.slug} className="kal" data-fx-host data-reveal style={{ "--tier": accent ?? "#ff4258", "--i": i } as React.CSSProperties}>
            <div className="kal__stage">
              {SPARKS.map(([x, y], k) => (
                <span key={k} className="kal__spark" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${-k * 0.37}s` }} aria-hidden />
              ))}
              <ItemArt src={product.render} fx="sparkle" color={accent} sizes="200px" className="kal__art" alt={product.name} />
            </div>
            <h3 className="kal__name">{product.name}</h3>
            {product.value ? (
              <p className="kal__value">
                Wartość kalendarza <strong>około {product.value} zł</strong>
              </p>
            ) : null}
            <ul className="kal__perks">
              {perks.map((p) => (
                <li key={p}>
                  <span>
                    <Rich text={p} />
                  </span>
                </li>
              ))}
            </ul>
            <button type="button" className="kal__buy" onClick={(e) => quickAdd(e, product, variant.id)} aria-label={`Dodaj do koszyka: ${product.name}`}>
              <PixelIcon name="cart" size={22} />
              {whole},{cents} <small>zł</small>
            </button>
          </article>
        );
      })}
    </div>
  );
}
