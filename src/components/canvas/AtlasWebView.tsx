import { useEffect, useMemo, useRef, useState } from 'react';
import { useThemeStore } from '@/engine/state/useTheme';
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
  const isIt = locale === 'it';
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
    const seen = new Map<string, string>();
    for (const n of nodes) {
      if (!seen.has(n.familyLabel)) seen.set(n.familyLabel, n.familyColor);
    }
    return Array.from(seen.entries());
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
    ctx.fillText(isIt ? 'AUTORITÀ / CENTRALIZZATO' : 'AUTHORITY / CENTRALIZED', midX, 22);
    ctx.fillText(isIt ? 'LIBERTÀ / DISTRIBUITO' : 'LIBERTY / DISTRIBUTED', midX, dims.height - 14);
    ctx.save();
    ctx.translate(18, midY);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(isIt ? 'BENI COMUNI' : 'COMMONS', 0, 0);
    ctx.restore();
    ctx.save();
    ctx.translate(dims.width - 18, midY);
    ctx.rotate(Math.PI / 2);
    ctx.fillText(isIt ? 'MERCATI' : 'MARKETS', 0, 0);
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

    // Soft family glow halos
    for (const p of plotted) {
      if (!p.matched) continue;
      const g = ctx.createRadialGradient(p.px, p.py, 0, p.px, p.py, 26);
      g.addColorStop(0, `${p.node.familyColor}26`);
      g.addColorStop(1, `${p.node.familyColor}00`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.px, p.py, 26, 0, Math.PI * 2);
      ctx.fill();
    }

    // Lines from user to top 3 nearest nodes
    if (userPoint) {
      const up = toPx(userPoint.x, userPoint.y);
      const nearest = [...plotted]
        .sort((a, b) => Math.hypot(a.px - up.px, a.py - up.py) - Math.hypot(b.px - up.px, b.py - up.py))
        .slice(0, 3);
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = isDark ? 'rgba(52,211,153,0.65)' : 'rgba(29,75,59,0.55)';
      ctx.lineWidth = 1.4;
      for (const n of nearest) {
        ctx.beginPath();
        ctx.moveTo(up.px, up.py);
        ctx.lineTo(n.px, n.py);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Draw nodes
    for (const p of plotted) {
      const isSelected = p.node.id === selectedId;
      const isHovered = p.node.id === hoveredId;
      const r = isSelected ? 8.5 : isHovered ? 7.5 : p.matched ? 5.5 : 3.5;

      ctx.globalAlpha = p.matched ? 1 : 0.22;
      ctx.fillStyle = p.node.familyColor;
      ctx.beginPath();
      ctx.arc(p.px, p.py, r, 0, Math.PI * 2);
      ctx.fill();

      if (isSelected || isHovered) {
        ctx.strokeStyle = isDark ? '#FFFFFF' : '#17221D';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.px, p.py, r + 3, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    // Labels for hovered, selected, or top matching nodes (avoiding clutter)
    ctx.textAlign = 'left';
    const labeled = plotted.filter(
      (p) => p.node.id === hoveredId || p.node.id === selectedId
    );
    for (const p of labeled) {
      const text = p.node.fitPct != null ? `${p.node.title} (${Math.round(p.node.fitPct)}%)` : p.node.title;
      ctx.font = '700 12px -apple-system, BlinkMacSystemFont, "Helvetica Neue", sans-serif';
      const tw = ctx.measureText(text).width + 12;
      const tx = p.px + 12 + tw > dims.width - 10 ? p.px - 12 - tw : p.px + 12;
      const ty = Math.max(14, Math.min(dims.height - 28, p.py - 11));
      ctx.fillStyle = isDark ? '#18241F' : '#FFFFFF';
      ctx.strokeStyle = isDark ? 'rgba(167,243,208,0.35)' : 'rgba(23,34,29,0.22)';
      ctx.lineWidth = 1;
      ctx.fillRect(tx, ty, tw, 22);
      ctx.strokeRect(tx, ty, tw, 22);
      ctx.fillStyle = isDark ? '#F4F7F5' : '#17221D';
      ctx.fillText(text, tx + 6, ty + 15);
    }

    // User marker
    if (userPoint) {
      const up = toPx(userPoint.x, userPoint.y);
      ctx.fillStyle = isDark ? '#34D399' : '#1D4B3B';
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(up.px, up.py, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.font = '700 11px -apple-system, BlinkMacSystemFont, "Helvetica Neue", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = isDark ? '#A7F3D0' : '#1D4B3B';
      ctx.fillText(isIt ? 'Tu' : 'You', up.px, up.py - 13);
    }
  }, [dims, edges, hoveredId, isIt, nodes, query, selectedId, theme, userPoint]);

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

      {/* Legend */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 14px', fontSize: '0.78rem', color: 'var(--quiet)' }}>
        {legend.map(([label, color]) => (
          <span key={label} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ width: '9px', height: '9px', borderRadius: '50%', background: color }} />
            {label}
          </span>
        ))}
        <span style={{ marginLeft: 'auto', fontStyle: 'italic' }}>
          {isIt ? 'Clicca un nodo per i dettagli' : 'Click any node for details'}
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
