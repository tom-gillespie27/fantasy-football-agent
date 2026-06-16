import PositionBadge from './PositionBadge'

export default function TrendingPanel({ players, onSelect, loading }) {
  if (loading) {
    return (
      <div className="trending-panel">
        <h3 className="panel-title">🔥 Trending Adds</h3>
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="skeleton-row" />
        ))}
      </div>
    )
  }

  return (
    <div className="trending-panel">
      <h3 className="panel-title">🔥 Trending Adds <span className="subtitle">Last 48h</span></h3>
      {players.map((p, i) => (
        <div key={p.player_id} className="trending-row" onClick={() => onSelect(p)}>
          <span className="trending-rank">#{i + 1}</span>
          <div className="trending-info">
            <span className="trending-name">{p.name}</span>
            <span className="trending-meta">{p.team || 'FA'} · <PositionBadge pos={p.position} /></span>
          </div>
          <span className="trending-count">+{p.add_count?.toLocaleString()}</span>
        </div>
      ))}
    </div>
  )
}
