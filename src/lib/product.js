/**
 * Display helpers for catalogue items. All words come from uiCopy.labels.
 */

export function collectionName(store, id) {
  return store.collections.find((c) => c.id === id)?.name ?? '';
}

export function categoryName(store, id) {
  return store.categories.find((c) => c.id === id)?.name ?? '';
}

export function findProduct(store, sku) {
  return store.catalogue.find((p) => p.sku === sku) ?? null;
}

/** "Rose gold, 18K" */
export function metalLine(ui, product) {
  const metal = ui.labels.metal[product.metal] ?? '';
  const karat = product.karat && product.karat !== 'n/a' ? product.karat : '';
  return [metal, karat].filter(Boolean).join(', ');
}

/** One line per stone group: "42 Diamond, round brilliant, 2.10 ct total" */
export function stoneLines(ui, product) {
  return (product.stones ?? [])
    .filter((s) => s.kind !== 'none')
    .map((s) => {
      const kind = ui.labels.stone[s.kind] ?? s.kind;
      const head = typeof s.count === 'number' ? `${s.count} ${kind}` : kind;
      return [head, s.shape, s.caratApprox].filter(Boolean).join(', ');
    });
}

export function certificationLabel(ui, product) {
  return product.certification === 'none' ? '' : ui.labels.certification[product.certification] ?? '';
}

export function occasionLabels(ui, product) {
  return (product.occasion ?? []).map((o) => ui.labels.occasion[o] ?? o);
}
