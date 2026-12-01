import priceCatalog from './assets/tabela-precos.json';
import streetSegmentCatalog from './assets/street-segments.json';

const SVG = 'http://www.w3.org/2000/svg';
const WIDTH = 2329, HEIGHT = 2759, ARTWORK_HEIGHT = 2581;
const ADDED_LEFT_MARGIN = 281;
// A planta é o recorte do PDF posicionado no quadro original de 2886 × 3468.
const imagePoint = ([u, v]) => [((u * 2886 + 16.9) / 2990.08) * 2048 + ADDED_LEFT_MARGIN, ((v * 3468 + 37.2) / 3768.32) * ARTWORK_HEIGHT];

function centroid(points) {
  let area = 0, x = 0, y = 0;
  for (let i = 0; i < points.length; i++) {
    const [ax, ay] = points[i], [bx, by] = points[(i + 1) % points.length];
    const cross = ax * by - bx * ay;
    area += cross; x += (ax + bx) * cross; y += (ay + by) * cross;
  }
  if (Math.abs(area) < 1e-12) return points[0];
  return [x / (3 * area), y / (3 * area)];
}

/** Renderiza a planta e informa a seleção de uma área do loteamento. */
export async function mountLotMap(host, { onLotSelect, onStreetSelect, onSocialAreaSelect, selectedLotIds = [], selectedStreetSegmentIds = [], selectedSocialAreaIds = [], focusLotIds = [], focusStreetSegmentIds = [], selectionMode = false, onSelectionChange, selectionColor = '#2878ff', selectionColors = {}, onProgressPoint, onProgressStroke, onProgressSelect, zoomControls = false } = {}) {
  const [geometryResponse, mappingResponse] = await Promise.all([
    fetch(new URL('./assets/lotes.json', import.meta.url)),
    fetch(new URL('./assets/mapeamento.json', import.meta.url)),
  ]);
  if (!geometryResponse.ok || !mappingResponse.ok) throw new Error('Não foi possível carregar a planta dos lotes.');
  const geometry = await geometryResponse.json();
  const mapping = await mappingResponse.json();
  const priceByLabel = new Map(priceCatalog.map(lot => [lot.label, lot]));
  const numberCounts = new Map();
  for (const entry of mapping.mappings) numberCounts.set(entry.number, (numberCounts.get(entry.number) || 0) + 1);
  const stage = document.createElement('div');
  stage.className = 'lot-map-stage';
  const image = document.createElement('img');
  image.src = new URL('./assets/planta.webp', import.meta.url).href;
  image.alt = 'Planta do loteamento Aliança Park';
  image.draggable = false;
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', `0 0 ${WIDTH} ${HEIGHT}`);
  svg.setAttribute('aria-label', 'Polígonos dos lotes e dos trechos de rua');
  svg.setAttribute('role', 'img');
  for (const segment of streetSegmentCatalog.segments) {
    const polygon = document.createElementNS(SVG, 'path');
    polygon.dataset.streetSegmentId = segment.id;
    polygon.dataset.streetLabel = segment.label;
    polygon.dataset.frontageLotId = segment.lotId;
    polygon.dataset.frontageLotLabel = segment.lotLabel;
    polygon.dataset.frontageLotNumber = String(segment.lotNumber);
    polygon.setAttribute('d', segment.rings.map(ring => ring.map((point, index) => `${index ? 'L' : 'M'}${point[0] + ADDED_LEFT_MARGIN},${point[1]}`).join(' ') + ' Z').join(' '));
    polygon.setAttribute('fill-rule', 'evenodd');
    polygon.setAttribute('class', 'lot-map-street-segment');
    const title = document.createElementNS(SVG, 'title');
    title.textContent = `${segment.label} · via pavimentada`;
    polygon.append(title);
    svg.append(polygon);
  }
  if (streetSegmentCatalog.socialArea?.rings?.length) {
    const area = document.createElementNS(SVG, 'path');
    area.dataset.socialAreaId = streetSegmentCatalog.socialArea.id;
    area.dataset.socialAreaLabel = streetSegmentCatalog.socialArea.label;
    if (onSocialAreaSelect) area.classList.add('is-selectable');
    area.setAttribute('d', streetSegmentCatalog.socialArea.rings.map(ring => ring.map((point, index) => `${index ? 'L' : 'M'}${point[0] + ADDED_LEFT_MARGIN},${point[1]}`).join(' ') + ' Z').join(' '));
    area.setAttribute('fill-rule', 'evenodd');
    area.setAttribute('class', 'lot-map-social-area');
    const title = document.createElementNS(SVG, 'title');
    title.textContent = streetSegmentCatalog.socialArea.label;
    area.append(title);
    svg.append(area);
  }
  for (const entry of mapping.mappings) {
    const points = geometry.lots[entry.greenPolygonId];
    if (!Array.isArray(points) || points.length < 3) continue;
    const officialLot = priceByLabel.get(entry.officialLabel);
    if (!officialLot) throw new Error(`Não há área oficial cadastrada para ${entry.officialLabel || entry.lotId}.`);
    const polygon = document.createElementNS(SVG, 'polygon');
    polygon.dataset.lotId = entry.lotId;
    polygon.dataset.lotNumber = String(entry.number);
    polygon.dataset.catalogLabel = officialLot.label;
    polygon.setAttribute('points', points.map(point => imagePoint(point).join(',')).join(' '));
    polygon.setAttribute('class', 'lot-map-area');
    const title = document.createElementNS(SVG, 'title');
    title.textContent = `${officialLot.label} · ${Number(officialLot.area).toLocaleString('pt-BR')} m²`;
    polygon.append(title);
    const label = document.createElementNS(SVG, 'text');
    const [labelX, labelY] = imagePoint(centroid(points));
    label.setAttribute('x', String(labelX)); label.setAttribute('y', String(labelY));
    label.setAttribute('class', 'lot-map-number');
    label.textContent = String(entry.number).padStart(2, '0');
    const areaLabel = document.createElementNS(SVG, 'text');
    const numberHalfWidth = String(entry.number).length * 4.8;
    areaLabel.setAttribute('x', String(labelX + numberHalfWidth + 3));
    areaLabel.setAttribute('y', String(labelY + 2));
    areaLabel.setAttribute('class', 'lot-map-area-label');
    areaLabel.textContent = `${Number(officialLot.area).toLocaleString('pt-BR')} m²`;
    const blockLabel = numberCounts.get(entry.number) > 1
      ? document.createElementNS(SVG, 'text')
      : null;
    if (blockLabel) {
      blockLabel.setAttribute('x', String(labelX));
      blockLabel.setAttribute('y', String(labelY - 10));
      blockLabel.setAttribute('class', 'lot-map-block-label');
      blockLabel.textContent = officialLot.quadra;
    }
    svg.append(polygon, areaLabel);
    if (blockLabel) svg.append(blockLabel);
    svg.append(label);
  }
  const progressLayer = document.createElementNS(SVG, 'g');
  svg.append(progressLayer);
  stage.append(image, svg);
  const fitButton = document.createElement('button');
  fitButton.type = 'button';
  fitButton.className = 'map-fit-control';
  fitButton.textContent = 'Enquadrar planta';
  fitButton.setAttribute('aria-label', 'Mostrar a planta inteira');
  const controls = document.createElement('div');
  controls.className = 'map-view-controls';
  controls.setAttribute('role', 'group');
  controls.setAttribute('aria-label', 'Controles do mapa');
  const zoomButtons = [ ['−', 'Reduzir zoom', 0.8], ['+', 'Ampliar zoom', 1.25] ].map(([symbol, label, factor]) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = symbol;
    button.setAttribute('aria-label', label);
    button.addEventListener('click', () => zoomAt(factor, host.clientWidth / 2, host.clientHeight / 2));
    return button;
  });
  if (zoomControls) {
    const zoomGroup = document.createElement('div');
    zoomGroup.className = 'map-zoom-group';
    zoomGroup.setAttribute('role', 'group');
    zoomGroup.setAttribute('aria-label', 'Zoom');
    zoomGroup.append(...zoomButtons);

    const viewGroup = document.createElement('div');
    viewGroup.className = 'map-framing-group';
    viewGroup.setAttribute('role', 'group');
    viewGroup.setAttribute('aria-label', 'Enquadramento');
    const resetButton = document.createElement('button');
    resetButton.type = 'button';
    resetButton.textContent = 'Vista inicial';
    resetButton.addEventListener('click', () => resetView());
    viewGroup.append(resetButton, fitButton);
    controls.append(zoomGroup, viewGroup);
  }
  const navigation = zoomControls ? controls : fitButton;
  navigation.addEventListener('pointerdown', event => event.stopPropagation());
  svg.querySelectorAll('[data-lot-id], [data-street-segment-id]').forEach(area => { area.style.pointerEvents = 'all'; area.style.cursor = 'pointer'; });
  svg.querySelectorAll('[data-social-area-id]').forEach(area => {
    area.style.pointerEvents = onSocialAreaSelect ? 'all' : 'none';
    if (onSocialAreaSelect) area.style.cursor = 'pointer';
  });
  host.classList.add('lot-map'); host.replaceChildren(stage, navigation);
  host.setAttribute('aria-label', 'Mapa do loteamento. Arraste para mover, use Ctrl e arraste para aproximar ou afastar, ou use dois dedos.');
  let scale = 1, minScale = 1, x = 0, y = 0, gesture = null;
  let progressAreas = [], progressDraft = [], progressDraftRings = [], progressDrawing = false, progressShape = 'free', progressSelectingBase = false, selectedProgressId = null, progressStroke = [], progressDraftColor = '#2878ff';
  const paintProgress = () => {
    progressLayer.replaceChildren();
    for (const area of progressAreas) {
      const rings = Array.isArray(area.rings) && area.rings.length ? area.rings : [area.points];
      if (!rings.some(ring => Array.isArray(ring) && ring.length >= 3)) continue;
      const polygon = document.createElementNS(SVG, 'path');
      polygon.dataset.progressId = area.id;
      polygon.setAttribute('d', rings.filter(ring => Array.isArray(ring) && ring.length >= 3).map(ring => ring.map((point, index) => `${index ? 'L' : 'M'}${point.join(',')}`).join(' ') + ' Z').join(' '));
      polygon.setAttribute('fill-rule', 'evenodd');
      polygon.setAttribute('fill', /^#[0-9a-f]{6}$/i.test(area.color) ? area.color : '#2878ff');
      polygon.setAttribute('fill-opacity', '.42'); polygon.setAttribute('stroke', selectedProgressId === area.id ? '#111827' : area.color || '#2878ff');
      polygon.setAttribute('stroke-width', selectedProgressId === area.id ? '6' : '3'); polygon.setAttribute('vector-effect', 'non-scaling-stroke');
      polygon.style.pointerEvents = progressDrawing || progressSelectingBase ? 'none' : 'all'; polygon.style.cursor = 'pointer';
      const title = document.createElementNS(SVG, 'title'); title.textContent = `${area.name} · ${area.progress}%`; polygon.append(title); progressLayer.append(polygon);
    }
    const stroke = progressStroke.length > 1 && progressShape === 'rectangle' ? [progressStroke[0], [progressStroke.at(-1)[0], progressStroke[0][1]], progressStroke.at(-1), [progressStroke[0][0], progressStroke.at(-1)[1]]] : progressStroke;
    const displayedDraft = stroke.length > 1 ? stroke : progressDraft;
    if (progressDraftRings.length && stroke.length <= 1) {
      const preview = document.createElementNS(SVG, 'path'); preview.setAttribute('d', progressDraftRings.filter(ring => ring.length >= 3).map(ring => ring.map((point, index) => `${index ? 'L' : 'M'}${point.join(',')}`).join(' ') + ' Z').join(' ')); preview.setAttribute('fill-rule', 'evenodd'); preview.setAttribute('fill', progressDraftColor); preview.setAttribute('fill-opacity', '.3'); preview.setAttribute('stroke', progressDraftColor); preview.setAttribute('stroke-width', '3'); preview.setAttribute('vector-effect', 'non-scaling-stroke'); preview.style.pointerEvents = 'none'; progressLayer.append(preview);
    }
    if (displayedDraft.length && (!progressDraftRings.length || stroke.length > 1)) {
      const line = document.createElementNS(SVG, 'polyline'); line.setAttribute('points', displayedDraft.map(point => point.join(',')).join(' '));
      line.setAttribute('fill', displayedDraft.length >= 3 ? progressDraftColor : 'none'); line.setAttribute('fill-opacity', '.3'); line.setAttribute('stroke', progressDraftColor); line.setAttribute('stroke-width', '4'); line.setAttribute('vector-effect', 'non-scaling-stroke'); line.style.pointerEvents = 'none'; progressLayer.append(line);
      for (const point of displayedDraft) { const dot = document.createElementNS(SVG, 'circle'); dot.setAttribute('cx', point[0]); dot.setAttribute('cy', point[1]); dot.setAttribute('r', '10'); dot.setAttribute('fill', progressDraftColor); dot.style.pointerEvents = 'none'; progressLayer.append(dot); }
    }
  };
  const setProgress = ({ areas = [], draft = [], draftRings = [], drawing = false, shape = 'free', selectingBase = false, selectedId = null, draftColor = '#2878ff' }) => { progressAreas = areas; progressDraft = draft; progressDraftRings = draftRings; progressDrawing = drawing; progressShape = shape; progressSelectingBase = selectingBase; selectedProgressId = selectedId; progressDraftColor = /^#[0-9a-f]{6}$/i.test(draftColor) ? draftColor : '#2878ff'; if (!drawing) progressStroke = []; host.style.cursor = drawing ? 'crosshair' : ''; paintProgress(); };
  const pointers = new Map();
  const startTargets = new Map();
  const render = () => {
    stage.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
    host.dataset.zoom = String(scale);
    if (zoomControls) {
      zoomButtons[0].disabled = scale <= minScale;
      zoomButtons[1].disabled = scale >= minScale * 12;
    }
  };
  const selected = new Set(selectedLotIds);
  const selectedStreetSegments = new Set(selectedStreetSegmentIds);
  const selectedSocialAreas = new Set(selectedSocialAreaIds);
  let lotColors = { ...selectionColors };
  host.style.setProperty('--lot-selection-color', selectionColor);
  const paintSelection = () => svg.querySelectorAll('[data-lot-id]').forEach(area => {
    const isSelected = selected.has(area.dataset.lotId);
    area.classList.toggle('is-selected', isSelected);
    if (isSelected) {
      const color = lotColors[area.dataset.lotId] || selectionColor;
      area.style.fill = color; area.style.fillOpacity = '.45'; area.style.stroke = color; area.style.strokeWidth = '3px';
    } else { area.style.removeProperty('fill'); area.style.removeProperty('fill-opacity'); area.style.removeProperty('stroke'); area.style.removeProperty('stroke-width'); }
  });
  const paintStreetSelection = () => svg.querySelectorAll('[data-street-segment-id]').forEach(area => {
    area.classList.toggle('is-selected', selectedStreetSegments.has(area.dataset.streetSegmentId));
  });
  const paintSocialAreaSelection = () => svg.querySelectorAll('[data-social-area-id]').forEach(area => {
    area.classList.toggle('is-selected', selectedSocialAreas.has(area.dataset.socialAreaId));
  });
  const setSelectedLotIds = ids => { selected.clear(); ids.forEach(id => selected.add(String(id))); paintSelection(); };
  const setSelectedStreetSegmentIds = ids => { selectedStreetSegments.clear(); ids.forEach(id => selectedStreetSegments.add(String(id))); paintStreetSelection(); };
  const setSelectedSocialAreaIds = ids => { selectedSocialAreas.clear(); ids.forEach(id => selectedSocialAreas.add(String(id))); paintSocialAreaSelection(); };
  const setSelectionColors = colors => { lotColors = { ...colors }; paintSelection(); };
  const position = event => { const rect = host.getBoundingClientRect(); return { x: event.clientX - rect.left, y: event.clientY - rect.top }; };
  const toProgressPoint = point => { const px = (point.x - x) / scale, py = (point.y - y) / scale; return px >= 0 && px <= WIDTH && py >= 0 && py <= HEIGHT ? [Math.round(px * 10) / 10, Math.round(py * 10) / 10] : null; };
  const constrain = () => {
    const rect = host.getBoundingClientRect();
    const scaledWidth = WIDTH * scale, scaledHeight = HEIGHT * scale;
    x = scaledWidth <= rect.width ? (rect.width - scaledWidth) / 2 : Math.min(0, Math.max(rect.width - scaledWidth, x));
    y = scaledHeight <= rect.height ? (rect.height - scaledHeight) / 2 : Math.min(0, Math.max(rect.height - scaledHeight, y));
  };
  const zoomAt = (factor, anchorX, anchorY) => {
    const before = scale;
    scale = Math.max(minScale, Math.min(minScale * 12, before * factor));
    const ratio = scale / before;
    x = anchorX - (anchorX - x) * ratio;
    y = anchorY - (anchorY - y) * ratio;
    constrain();
    render();
  };
  fitButton.addEventListener('click', event => { event.stopPropagation(); fit(); });
  const resetGesture = () => {
    const values = [...pointers.values()];
    if (values.length >= 2) {
      const [a, b] = values; const center = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      gesture = { type: 'pinch', center, distance: Math.hypot(a.x - b.x, a.y - b.y) || 1, scale, x, y };
    } else if (values.length === 1) gesture = { type: 'pan', point: values[0], x, y };
    else gesture = null;
  };
  const centerView = zoom => {
    const rect = host.getBoundingClientRect(); if (!rect.width || !rect.height) return;
    minScale = Math.min(rect.width / WIDTH, rect.height / HEIGHT) * 0.95;
    scale = minScale * zoom; x = (rect.width - WIDTH * scale) / 2; y = (rect.height - HEIGHT * scale) / 2; render();
  };
  const fit = () => centerView(1);
  const resetView = () => centerView(zoomControls ? 1.2 : 1);
  const focusLots = ids => {
    const rect = host.getBoundingClientRect();
    const targets = mapping.mappings.filter(entry => ids.includes(entry.lotId)).flatMap(entry => geometry.lots[entry.greenPolygonId] || []).map(imagePoint);
    if (!targets.length || !rect.width || !rect.height) return;
    const xs = targets.map(point => point[0]), ys = targets.map(point => point[1]);
    const left = Math.min(...xs), right = Math.max(...xs), top = Math.min(...ys), bottom = Math.max(...ys);
    const boundsWidth = Math.max(1, right - left), boundsHeight = Math.max(1, bottom - top);
    scale = Math.max(minScale, Math.min(minScale * 12, Math.min(rect.width * 0.72 / boundsWidth, rect.height * 0.72 / boundsHeight)));
    x = rect.width / 2 - ((left + right) / 2) * scale;
    y = rect.height / 2 - ((top + bottom) / 2) * scale;
    constrain();
    render();
  };
  const focusStreetSegments = ids => {
    const rect = host.getBoundingClientRect();
    const targets = streetSegmentCatalog.segments.filter(segment => ids.includes(segment.id)).flatMap(segment => segment.rings.flat()).map(([px, py]) => [px + ADDED_LEFT_MARGIN, py]);
    if (!targets.length || !rect.width || !rect.height) return;
    const xs = targets.map(point => point[0]), ys = targets.map(point => point[1]);
    const left = Math.min(...xs), right = Math.max(...xs), top = Math.min(...ys), bottom = Math.max(...ys);
    const boundsWidth = Math.max(1, right - left), boundsHeight = Math.max(1, bottom - top);
    scale = Math.max(minScale, Math.min(minScale * 12, Math.min(rect.width * 0.72 / boundsWidth, rect.height * 0.72 / boundsHeight)));
    x = rect.width / 2 - ((left + right) / 2) * scale;
    y = rect.height / 2 - ((top + bottom) / 2) * scale;
    constrain(); render();
  };
  host.addEventListener('pointerdown', event => {
    host.setPointerCapture(event.pointerId);
    const point = position(event); pointers.set(event.pointerId, point);
    const area = event.target.closest?.('[data-progress-id], [data-lot-id], [data-street-segment-id], [data-social-area-id]');
    startTargets.set(event.pointerId, { area, point });
    if (progressDrawing && pointers.size === 1 && !event.ctrlKey) { const p = toProgressPoint(point); progressStroke = p ? [p] : []; }
    else if (pointers.size > 1) progressStroke = [];
    if (pointers.size === 1 && event.ctrlKey) gesture = { type: 'ctrl-zoom', point, scale, x, y };
    else if (!progressDrawing || pointers.size > 1) resetGesture();
  });
  host.addEventListener('pointermove', event => {
    if (!pointers.has(event.pointerId)) return;
    pointers.set(event.pointerId, position(event));
    const values = [...pointers.values()];
    if (progressDrawing && values.length === 1 && progressStroke.length && !gesture) {
      const p = toProgressPoint(values[0]), last = progressStroke.at(-1);
      if (p && Math.hypot(p[0] - last[0], p[1] - last[1]) * scale >= 5) {
        if (progressStroke.length >= 200) progressStroke = progressStroke.filter((_, index) => index % 2 === 0);
        progressStroke.push(p); paintProgress();
      }
      return;
    }
    if (gesture?.type === 'ctrl-zoom' && values.length === 1) {
      const point = values[0];
      scale = Math.max(minScale, Math.min(minScale * 12, gesture.scale * Math.exp((gesture.point.y - point.y) * 0.008)));
      const ratio = scale / gesture.scale;
      x = gesture.point.x - (gesture.point.x - gesture.x) * ratio;
      y = gesture.point.y - (gesture.point.y - gesture.y) * ratio;
    }
    if (gesture?.type === 'pan' && values.length === 1) { x = gesture.x + values[0].x - gesture.point.x; y = gesture.y + values[0].y - gesture.point.y; }
    if (gesture?.type === 'pinch' && values.length >= 2) {
      const [a, b] = values, center = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      scale = Math.max(minScale, Math.min(minScale * 12, gesture.scale * Math.hypot(a.x - b.x, a.y - b.y) / gesture.distance));
      const ratio = scale / gesture.scale;
      x = center.x - (gesture.center.x - gesture.x) * ratio;
      y = center.y - (gesture.center.y - gesture.y) * ratio;
    }
    constrain();
    render();
  });
  const end = event => {
    const point = pointers.get(event.pointerId), target = startTargets.get(event.pointerId);
    if (progressDrawing && target && pointers.size === 1 && progressStroke.length >= (progressShape === 'rectangle' ? 2 : 3) && point) {
      const first = progressStroke[0], last = progressStroke.at(-1);
      const points = progressShape === 'rectangle' ? [first, [last[0], first[1]], last, [first[0], last[1]]] : progressStroke;
      onProgressStroke?.(points); progressStroke = []; paintProgress();
    } else if (target && pointers.size === 1 && point && Math.hypot(point.x - target.point.x, point.y - target.point.y) < 8) {
      if (progressDrawing) {
        const p = toProgressPoint(point); if (p) onProgressPoint?.(p);
      } else if (target.area?.dataset.progressId) {
        onProgressSelect?.(target.area.dataset.progressId);
      } else if (target.area?.dataset.socialAreaId) {
        onSocialAreaSelect?.({ socialAreaId: target.area.dataset.socialAreaId, label: target.area.dataset.socialAreaLabel });
      } else if (target.area?.dataset.streetSegmentId) {
        const segment = streetSegmentCatalog.segments.find(item => item.id === target.area.dataset.streetSegmentId);
        onStreetSelect?.({ streetSegmentId: target.area.dataset.streetSegmentId, lotId: target.area.dataset.frontageLotId, lotLabel: target.area.dataset.frontageLotLabel, lotNumber: Number(target.area.dataset.frontageLotNumber), label: target.area.dataset.streetLabel, rings: segment?.rings?.map(ring => ring.map(([px, py]) => [px + ADDED_LEFT_MARGIN, py])) || [] });
      } else if (target.area?.dataset.lotId) {
        const mapped = mapping.mappings.find(item => item.lotId === target.area.dataset.lotId);
        const lot = { lotId: target.area.dataset.lotId, number: Number(target.area.dataset.lotNumber), catalogLabel: target.area.dataset.catalogLabel, points: (geometry.lots[mapped?.greenPolygonId] || []).map(imagePoint) };
        if (selectionMode) {
          selected.has(lot.lotId) ? selected.delete(lot.lotId) : selected.add(lot.lotId);
          paintSelection();
          onSelectionChange?.([...selected], lot);
        } else onLotSelect?.(lot);
      }
    }
    progressStroke = []; pointers.delete(event.pointerId); startTargets.delete(event.pointerId); resetGesture();
  };
  host.addEventListener('pointerup', end); host.addEventListener('pointercancel', end);
  host.addEventListener('wheel', event => {
    if (!event.ctrlKey) return;
    event.preventDefault();
    const point = position(event);
    zoomAt(Math.exp(-event.deltaY * 0.0015), point.x, point.y);
  }, { passive: false });
  const observer = new ResizeObserver(() => { resetView(); if (selected.size) focusLots([...selected]); else if (selectedStreetSegments.size) focusStreetSegments([...selectedStreetSegments]); }); observer.observe(host); resetView(); paintSelection(); paintStreetSelection(); paintSocialAreaSelection();
  if (focusLotIds.length) focusLots(focusLotIds);
  if (focusStreetSegmentIds.length) focusStreetSegments(focusStreetSegmentIds);
  return { setSelectedLotIds, setSelectedStreetSegmentIds, setSelectedSocialAreaIds, setSelectionColors, setProgress, focusLots, focusStreetSegments, fit, destroy() { observer.disconnect(); host.replaceChildren(); } };
}
