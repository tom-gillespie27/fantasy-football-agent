const COLORS = {
  QB:  { bg: '#FFF3E0', text: '#E65100', border: '#FFB74D' },
  RB:  { bg: '#E8F5E9', text: '#1B5E20', border: '#66BB6A' },
  WR:  { bg: '#E3F2FD', text: '#0D47A1', border: '#42A5F5' },
  TE:  { bg: '#F3E5F5', text: '#4A148C', border: '#AB47BC' },
  K:   { bg: '#FFF8E1', text: '#F57F17', border: '#FFCA28' },
  DEF: { bg: '#FFEBEE', text: '#B71C1C', border: '#EF5350' },
}

export default function PositionBadge({ pos }) {
  const c = COLORS[pos] || { bg: '#f5f5f5', text: '#555', border: '#ccc' }
  return (
    <span style={{
      background: c.bg, color: c.text,
      border: `1px solid ${c.border}`,
      padding: '2px 8px', borderRadius: 6,
      fontSize: 11, fontWeight: 700, letterSpacing: 0.5,
    }}>
      {pos}
    </span>
  )
}
