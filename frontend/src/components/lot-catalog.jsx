import React, { useId, useMemo, useState } from 'react';
import { projectLotCatalog } from '../program.js';
import { TreeProvider, TreeView, TreeNode, TreeNodeTrigger, TreeNodeContent, TreeLabel } from './kibo-tree.jsx';

export function LotCatalog({ lots, searchRef, onSelectLot }) {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [open, setOpen] = useState(false);
  const resultsId = useId();
  const headingId = useId();
  const { filtering, totals, groups, count } = useMemo(
    () => projectLotCatalog(lots, query, status), [lots, query, status],
  );
  const groupIds = groups.map(([block]) => block);

  function clearFilters() {
    setQuery('');
    setStatus('');
    searchRef.current?.focus();
  }

  return <section className="lot-catalog-panel" aria-labelledby={headingId}>
    <header className="lot-catalog-header">
      <div>
        <h2 id={headingId}>Lotes por quadra</h2>
        <p>{lots.length} lotes cadastrados</p>
      </div>
      <button type="button" className="quiet-button" aria-expanded={open} aria-controls={resultsId}
        onClick={() => setOpen(value => !value)}>
        {open ? 'Recolher lista de lotes' : 'Expandir lista de lotes'}
      </button>
    </header>
    <div className="lot-catalog-filters">
      <label>Quadra ou lote
        <input ref={searchRef} type="search" name="lot-query" autoComplete="off" spellCheck={false}
          value={query} placeholder="Ex.: QA, QA-01 ou 01…"
          onChange={event => { setQuery(event.target.value); setOpen(true); }} />
      </label>
      {(query || status) && <button type="button" className="quiet-button" onClick={clearFilters}>Limpar filtros</button>}
    </div>
    <div className="lot-status-filters" role="group" aria-label="Filtrar por situação">
      {[['', lots.length], ...totals].map(([value, total]) =>
        <button key={value} type="button" className="quiet-button" aria-pressed={status === value}
          onClick={() => { setStatus(value); setOpen(true); }}>
          <span>{value || 'Todas'}</span><strong>{total}</strong>
        </button>)}
    </div>
    {filtering && <p className="lot-catalog-count" role="status">{count} {count === 1 ? 'lote encontrado' : 'lotes encontrados'}</p>}
    <div id={resultsId} hidden={!open}>
      {count ? <TreeProvider key={filtering ? JSON.stringify(groupIds) : 'catalog'} defaultExpandedIds={groupIds}>
        <TreeView aria-label="Lotes por quadra">
          {groups.map(([block, items]) => <TreeNode nodeId={block} key={block}>
            <TreeNodeTrigger hasChildren>
              <TreeLabel>{block}<small>{items.length} {items.length === 1 ? 'lote' : 'lotes'}</small></TreeLabel>
            </TreeNodeTrigger>
            <TreeNodeContent>{items.map(({ lot, status: situation }) =>
              <TreeNode nodeId={`${block}:${lot.id}`} level={1} key={lot.id}>
                <TreeNodeTrigger onSelect={() => onSelectLot({ number: lot.lot, catalogId: lot.id })}>
                  <TreeLabel><span translate="no">{lot.label}</span><small>{Number(lot.area || 0).toLocaleString('pt-BR')} m² · {Number(lot.price || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</small></TreeLabel>
                  <span className={`lot-status status-${situation.toLowerCase().replaceAll(' ', '-')}`}>{situation}</span>
                </TreeNodeTrigger>
              </TreeNode>)}</TreeNodeContent>
          </TreeNode>)}
        </TreeView>
      </TreeProvider> : <p className="empty-lots">{filtering ? 'Nenhum lote corresponde aos filtros.' : 'Nenhum lote no catálogo.'}</p>}
    </div>
  </section>;
}
