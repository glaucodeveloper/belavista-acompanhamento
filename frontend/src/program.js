import { projectAtlasCatalog } from './generated/catalog.mjs';

export function projectLotCatalog(lots, query, status) {
  const { filtering, visible, totals } = JSON.parse(projectAtlasCatalog(
    JSON.stringify(lots.map(({ label, quadra, lot, status: situation }) =>
      ({ label, quadra, lot, status: situation }))),
    query, status,
  ));
  const byBlock = Object.groupBy(
    visible.map(([index, situation]) => ({ lot: lots[index], status: situation })),
    ({ lot }) => lot.quadra || 'Sem quadra',
  );
  const groups = Object.entries(byBlock).sort(([a], [b]) => a.localeCompare(b, 'pt-BR'));
  for (const [, items] of groups) items.sort((a, b) => Number(a.lot.lot) - Number(b.lot.lot));
  return { filtering, totals, groups, count: visible.length };
}
