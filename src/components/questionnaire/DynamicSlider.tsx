import type { VectorImpact } from '@/engine/dag/types';

interface DynamicSliderProps {
  value: number;
  onChange: (value: number) => void;
  impacts: readonly VectorImpact[];
}

const PRESETS: { label: string; value: number }[] = [
  { label: 'Strongly Reject (-1.0)', value: -1.0 },
  { label: 'Reject (-0.5)', value: -0.5 },
  { label: 'Neutral (0.0)', value: 0.0 },
  { label: 'Endorse (+0.5)', value: 0.5 },
  { label: 'Strongly Endorse (+1.0)', value: 1.0 },
];

export function DynamicSlider({ value, onChange, impacts }: DynamicSliderProps) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontSize: '0.85rem',
        }}
      >
        <span style={{ color: 'var(--accent-rose)' }}>Reject (-1.0)</span>
        <span className="oa-mono" style={{ fontWeight: 700, fontSize: '0.95rem' }}>
          r = {value >= 0 ? `+${value.toFixed(2)}` : value.toFixed(2)}
        </span>
        <span style={{ color: 'var(--accent-primary)' }}>Endorse (+1.0)</span>
      </div>

      <input
        type="range"
        min={-1}
        max={1}
        step={0.05}
        value={value}
        aria-label="Response conviction magnitude"
        className="oa-slider"
        onChange={(e) => onChange(parseFloat(e.target.value))}
      />

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '0.5rem',
          justifyContent: 'space-between',
        }}
      >
        {PRESETS.map((preset) => {
          const active = Math.abs(value - preset.value) < 0.01;
          return (
            <button
              key={preset.label}
              type="button"
              onClick={() => onChange(preset.value)}
              className="oa-btn oa-btn-secondary"
              style={{
                flex: '1 1 130px',
                padding: '0.45rem 0.65rem',
                fontSize: '0.78rem',
                borderColor: active ? 'var(--accent-primary)' : undefined,
                background: active ? 'rgba(56, 189, 248, 0.14)' : undefined,
              }}
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '0.5rem',
          paddingTop: '0.25rem',
        }}
      >
        {impacts.map((imp) => {
          const projected = value * imp.delta;
          return (
            <span key={imp.axis} className="oa-pill">
              {imp.axis}:{' '}
              <strong
                style={{
                  color:
                    projected > 0
                      ? 'var(--accent-primary)'
                      : projected < 0
                      ? 'var(--accent-rose)'
                      : 'var(--text-secondary)',
                }}
              >
                {projected >= 0 ? `+${projected.toFixed(1)}` : projected.toFixed(1)}
              </strong>
            </span>
          );
        })}
      </div>
    </div>
  );
}
