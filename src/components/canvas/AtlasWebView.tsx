import { useEffect, useMemo, useRef, useState } from 'react';
import { useThemeStore } from '@/engine/state/useTheme';
import { L } from '@/i18n/translations';
import { useLocaleStore } from '@/i18n/useLocale';

export interface AtlasWebNode {
  id: string;
  title: string;
  subtitle: string;
  familyLabel: string;
  familyColor: string;
  x: number; // Economy [-100, +100]
  y: number; // Sovereignty [-100, +100] (positive = distributed/bottom, negative = centralized/top)
  fitPct?: number;
  portrait?: string;
}

interface AtlasWebViewProps {
  nodes: readonly AtlasWebNode[];
  userPoint?: { x: number; y: number } | null;
  query: string;
}

interface PlottedNode {
  node: AtlasWebNode;
  px: number;
  py: number;
  matched: boolean;
}

export function AtlasWebView({ nodes, userPoint, query }: AtlasWebViewProps) {
  const locale = useLocaleStore((s) => s.locale);
  const theme = useThemeStore((s) => s.theme);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [dims, setDims] = useState({ width: 920, height: 540 });
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const plottedRef = useRef<PlottedNode[]>([]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateSize = () => {
      const w = Math.max(300, Math.floor(el.clientWidth));
      const h = Math.max(380, Math.min(580, Math.floor(w * 0.58)));
      setDims({ width: w, height: h });
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const legend = useMemo(() => {
    const counts = new Map<string, { color: string; count: number }>();
    for (const n of nodes) {
      const prev = counts.get(n.familyLabel);
      if (prev) prev.count += 1;
      else counts.set(n.familyLabel, { color: n.familyColor, count: 1 });
    }
    return Array.from(counts.entries()).map(([label, meta]) => ({
      label,
      color: meta.color,
      count: meta.count,
    }));
  }, [nodes]);

  const edges = useMemo(() => {
    const out: [number, number][] = [];
    const seen = new Set<string>();
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i]!;
      const dists: { j: number; d: number }[] = [];
      for (let j = 0; j < nodes.length; j++) {
        if (i === j) continue;
        const b = nodes[j]!;
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        dists.push({ j, d: dx * dx + dy * dy });
      }
      dists.sort((p, q) => p.d - q.d);
      for (let k = 0; k < Math.min(2, dists.length); k++) {
        const j = dists[k]!.j;
        const key = i < j ? `${i}-${j}` : `${j}-${i}`;
        if (!seen.has(key)) {
          seen.add(key);
          out.push([i, j]);
        }
      }
    }
    return out;
  }, [nodes]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    canvas.width = dims.width * dpr;
    canvas.height = dims.height * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const isDark = theme === 'dark';

    const padX = 52;
    const padY = 42;
    const plotW = dims.width - padX * 2;
    const plotH = dims.height - padY * 2;

    const toPx = (x: number, y: number) => ({
      px: padX + ((x + 100) / 200) * plotW,
      // Centralized (-100) at TOP, Distributed (+100) at BOTTOM
      py: padY + ((y + 100) / 200) * plotH,
    });

    ctx.fillStyle = isDark ? '#141E1A' : '#F4F6F3';
    ctx.fillRect(0, 0, dims.width, dims.height);

    // Subtle axes crosshairs
    ctx.strokeStyle = isDark ? 'rgba(232,236,230,0.12)' : 'rgba(23,34,29,0.12)';
    ctx.lineWidth = 1;
    const midX = padX + plotW / 2;
    const midY = padY + plotH / 2;
    ctx.beginPath();
    ctx.moveTo(midX, padY);
    ctx.lineTo(midX, padY + plotH);
    ctx.moveTo(padX, midY);
    ctx.lineTo(padX + plotW, midY);
    ctx.stroke();

    // Axis labels
    ctx.fillStyle = isDark ? '#9EB0A5' : '#5A625C';
    ctx.font = '700 10.5px -apple-system, BlinkMacSystemFont, "Helvetica Neue", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(L(locale, 'AUTHORITY / CENTRALIZED', 'AUTORITÀ / CENTRALIZZATO', 'AUTORYTET / CENTRALIZACJA'), midX, 22);
    ctx.fillText(L(locale, 'LIBERTY / DISTRIBUTED', 'LIBERTÀ / DISTRIBUITO', 'WOLNOŚĆ / DECENTRALIZACJA'), midX, dims.height - 14);
    ctx.save();
    ctx.translate(18, midY);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(L(locale, 'COMMONS', 'BENI COMUNI', 'DOBRA WSPÓLNE'), 0, 0);
    ctx.restore();
    ctx.save();
    ctx.translate(dims.width - 18, midY);
    ctx.rotate(Math.PI / 2);
    ctx.fillText(L(locale, 'MARKETS', 'MERCATI', 'RYNKI'), 0, 0);
    ctx.restore();

    const q = query.trim().toLowerCase();
    const plotted: PlottedNode[] = nodes.map((node) => {
      const { px, py } = toPx(node.x, node.y);
      const matched =
        !q ||
        node.title.toLowerCase().includes(q) ||
        node.subtitle.toLowerCase().includes(q) ||
        node.familyLabel.toLowerCase().includes(q);
      return { node, px, py, matched };
    });
    plottedRef.current = plotted;

    // Nearest-neighbor network edges
    ctx.lineWidth = 1;
    for (const [i, j] of edges) {
      const a = plotted[i]!;
      const b = plotted[j]!;
      const active = a.matched && b.matched;
      ctx.strokeStyle = isDark
        ? active ? 'rgba(167,243,208,0.12)' : 'rgba(167,243,208,0.04)'
        : active ? 'rgba(23,34,29,0.1)' : 'rgba(23,34,29,0.03)';
      ctx.beginPath();
      ctx.moveTo(a.px, a.py);
      ctx.lineTo(b.px, b.py);
      ctx.stroke();
    }

    // Draw crisp solid nodes (no glow haze)
    for (const p of plotted) {
      const isSelected = p.node.id === selectedId;
      const isHovered = p.node.id === hoveredId;
      const r = isSelected ? 8.5 : isHovered ? 7.5 : p.matched ? 5.5 : 3.5;

      ctx.globalAlpha = p.matched ? 1 : 0.22;
      ctx.fillStyle = p.node.familyColor;
      ctx.beginPath();
      ctx.arc(p.px, p.py, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = isSelected || isHovered
        ? isDark ? '#FFFFFF' : '#17221D'
        : isDark ? 'rgba(14,21,18,0.65)' : 'rgba(255,255,255,0.85)';
      ctx.lineWidth = isSelected || isHovered ? 2.2 : 1.1;
      ctx.beginPath();
      ctx.arc(p.px, p.py, isSelected || isHovered ? r + 2.5 : r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Representative resting labels per family (collision-avoided) + hover/selected tooltip
    interface Rect { x: number; y: number; w: number; h: number; }
    const placed: Rect[] = [];
    const overlaps = (a: Rect, b: Rect) =>
      a.x < b.x + b.w + 4 && a.x + a.w + 4 > b.x && a.y < b.y + b.h + 3 && a.y + a.h + 3 > b.y;

    // Reserve user marker area if present
    if (userPoint) {
      const up = toPx(userPoint.x, userPoint.y);
      placed.push({ x: up.px - 22, y: up.py - 28, w: 44, h: 42 });
    }

    const activeIds = new Set<string>();
    if (selectedId) activeIds.add(selectedId);
    if (hoveredId) activeIds.add(hoveredId);

    const drawPill = (
      text: string,
      anchorX: number,
      anchorY: number,
      rect: Rect,
      color: string,
      emphasis: boolean
    ) => {
      const cx = Math.max(rect.x, Math.min(anchorX, rect.x + rect.w));
      const cy = Math.max(rect.y, Math.min(anchorY, rect.y + rect.h));
      if (Math.hypot(cx - anchorX, cy - anchorY) > 10) {
        ctx.strokeStyle = isDark ? 'rgba(216,226,220,0.28)' : 'rgba(21,37,30,0.24)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(anchorX, anchorY);
        ctx.lineTo(cx, cy);
        ctx.stroke();
      }

      ctx.fillStyle = emphasis
        ? isDark ? '#1B2D25' : '#FFFFFF'
        : isDark ? 'rgba(21,32,27,0.9)' : 'rgba(255,255,255,0.9)';
      ctx.strokeStyle = emphasis
        ? color
        : isDark ? 'rgba(255,255,255,0.16)' : 'rgba(21,37,30,0.16)';
      ctx.lineWidth = emphasis ? 1.5 : 1;
      ctx.beginPath();
      ctx.roundRect(rect.x, rect.y, rect.w, rect.h, emphasis ? 6 : 5);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(rect.x + 8, rect.y + rect.h / 2, 2.6, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = isDark ? '#F2F6F3' : '#15211C';
      ctx.textAlign = 'left';
      ctx.fillText(text, rect.x + 14, rect.y + rect.h * 0.68);
    };

    const tryPlace = (px: number, py: number, w: number, h: number): Rect | null => {
      const candidates: [number, number][] = [
        [px + 10, py - h / 2],
        [px - w - 10, py - h / 2],
        [px - w / 2, py - h - 10],
        [px - w / 2, py + 10],
        [px + 14, py - h - 6],
        [px - w - 14, py - h - 6],
        [px + 14, py + 6],
        [px - w - 14, py + 6],
      ];
      for (const [cx, cy] of candidates) {
        const clampedX = Math.max(padX - 18, Math.min(dims.width - padX + 18 - w, cx));
        const clampedY = Math.max(30, Math.min(dims.height - 30 - h, cy));
        const rect: Rect = { x: clampedX, y: clampedY, w, h };
        if (!placed.some((b) => overlaps(rect, b))) {
          return rect;
        }
      }
      return null;
    };

    // First reserve & draw active hovered/selected nodes so they always take priority
    ctx.font = '700 11.5px -apple-system, BlinkMacSystemFont, "Helvetica Neue", sans-serif';
    for (const p of plotted) {
      if (!activeIds.has(p.node.id)) continue;
      const text =
        p.node.fitPct != null
          ? `${p.node.title} (${Math.round(p.node.fitPct)}%)`
          : p.node.title;
      const w = ctx.measureText(text).width + 22;
      const h = 22;
      const rect = tryPlace(p.px, p.py, w, h) ?? {
        x: Math.max(8, Math.min(dims.width - w - 8, p.px + 12)),
        y: Math.max(30, Math.min(dims.height - 30 - h, p.py - h / 2)),
        w,
        h,
      };
      placed.push(rect);
      drawPill(text, p.px, p.py, rect, p.node.familyColor, true);
    }

    // Select representative nodes (up to 1-2 per family, preferring best fit or most iconic)
    const familySeen = new Map<string, number>();
    const candidates = [...plotted]
      .filter((p) => p.matched && !activeIds.has(p.node.id))
      .sort((a, b) => (b.node.fitPct ?? 0) - (a.node.fitPct ?? 0));

    const maxLabels = dims.width < 560 ? 7 : 12;
    let placedCount = 0;
    ctx.font = '600 10px -apple-system, BlinkMacSystemFont, "Helvetica Neue", sans-serif';
    for (const p of candidates) {
      if (placedCount >= maxLabels) break;
      const seenCount = familySeen.get(p.node.familyLabel) ?? 0;
      if (seenCount >= (legend.length <= 4 ? 2 : 1)) continue;
      const shortTitle =
        p.node.title.length > 20 ? `${p.node.title.slice(0, 19)}…` : p.node.title;
      const w = ctx.measureText(shortTitle).width + 20;
      const h = 19;
      const rect = tryPlace(p.px, p.py, w, h);
      if (rect) {
        placed.push(rect);
        familySeen.set(p.node.familyLabel, seenCount + 1);
        placedCount += 1;
        drawPill(shortTitle, p.px, p.py, rect, p.node.familyColor, false);
      }
    }

    // User marker
    if (userPoint) {
      const up = toPx(userPoint.x, userPoint.y);
      ctx.fillStyle = isDark ? '#8EB3A0' : '#234739';
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(up.px, up.py, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.font = '700 11px -apple-system, BlinkMacSystemFont, "Helvetica Neue", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = isDark ? '#C6D8CE' : '#234739';
      ctx.fillText(L(locale, 'You', 'Tu', 'Ty'), up.px, up.py - 13);
    }
  }, [dims, edges, hoveredId, locale, legend, nodes, query, selectedId, theme, userPoint]);

  const findNearest = (clientX: number, clientY: number): PlottedNode | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const mx = clientX - rect.left;
    const my = clientY - rect.top;
    let best: PlottedNode | null = null;
    let bestD = 18;
    for (const p of plottedRef.current) {
      const d = Math.hypot(p.px - mx, p.py - my);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    return best;
  };

  const selectedNode = nodes.find((n) => n.id === selectedId) ?? null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      <div
        ref={containerRef}
        className="oa-card"
        style={{ padding: 0, overflow: 'hidden', borderRadius: '18px' }}
      >
        <canvas
          ref={canvasRef}
          style={{ width: '100%', height: `${dims.height}px`, display: 'block', cursor: hoveredId ? 'pointer' : 'crosshair' }}
          onMouseMove={(e) => {
            const hit = findNearest(e.clientX, e.clientY);
            setHoveredId(hit ? hit.node.id : null);
          }}
          onMouseLeave={() => setHoveredId(null)}
          onClick={(e) => {
            const hit = findNearest(e.clientX, e.clientY);
            setSelectedId(hit ? hit.node.id : null);
          }}
        />
      </div>

      {/* Structured Political Family Color Legend */}
      <div
        className="oa-card"
        style={{
          padding: '12px 14px',
          borderRadius: '14px',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: '8px 10px',
          fontSize: '0.78rem',
          color: 'var(--quiet)',
        }}
      >
        {legend.map((entry) => (
          <span
            key={entry.label}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '3px 9px',
              borderRadius: '999px',
              background: 'var(--card-soft)',
              border: '1px solid var(--card-border)',
              color: 'var(--ink-strong)',
              fontWeight: 600,
            }}
          >
            <span style={{ width: '9px', height: '9px', borderRadius: '50%', background: entry.color, flexShrink: 0 }} />
            <span>{entry.label}</span>
            <span className="oa-mono" style={{ opacity: 0.65, fontSize: '0.7rem' }}>
              {entry.count}
            </span>
          </span>
        ))}
        <span style={{ marginLeft: 'auto', fontSize: '0.75rem', color: 'var(--quiet)' }}>
          {L(locale, 'Hover or click any node to inspect', 'Passa il mouse o clicca un nodo', 'Najedź lub kliknij węzeł')}
        </span>
      </div>

      {selectedNode && (
        <div
          className="oa-card"
          style={{
            display: 'flex',
            gap: '14px',
            alignItems: 'center',
            padding: '14px 16px',
          }}
        >
          {selectedNode.portrait && (
            <img
              src={selectedNode.portrait}
              alt={selectedNode.title}
              width={54}
              height={54}
              style={{ width: '54px', height: '54px', borderRadius: '12px', objectFit: 'cover', objectPosition: 'top center', flexShrink: 0 }}
            />
          )}
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '8px' }}>
              <strong style={{ fontSize: '1rem', color: 'var(--ink-strong)' }}>{selectedNode.title}</strong>
              {selectedNode.fitPct != null && (
                <span className="oa-mono" style={{ fontWeight: 700, color: 'var(--brand)', fontSize: '0.92rem' }}>
                  {Math.round(selectedNode.fitPct)}%
                </span>
              )}
            </div>
            <div style={{ fontSize: '0.84rem', color: 'var(--quiet)' }}>{selectedNode.subtitle}</div>
            <div style={{ fontSize: '0.74rem', color: selectedNode.familyColor, fontWeight: 600, marginTop: '3px' }}>
              {selectedNode.familyLabel}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
