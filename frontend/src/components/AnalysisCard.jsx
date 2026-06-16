import PositionBadge from './PositionBadge'

const RISK = {
  LOW:      { bg: '#E8F5E9', text: '#1B5E20', label: '🟢 LOW' },
  MEDIUM:   { bg: '#FFF8E1', text: '#E65100', label: '🟡 MEDIUM' },
  HIGH:     { bg: '#FFEBEE', text: '#C62828', label: '🟠 HIGH' },
  CRITICAL: { bg: '#B71C1C', text: '#ffffff', label: '🔴 CRITICAL' },
}

const DRAFT = {
  MUST_DRAFT:   { bg: '#1B5E20', text: '#fff' },
  STRONG_VALUE: { bg: '#2E7D32', text: '#fff' },
  SOLID_PICK:   { bg: '#1565C0', text: '#fff' },
  WAIT_AND_SEE: { bg: '#E65100', text: '#fff' },
  AVOID:        { bg: '#B71C1C', text: '#fff' },
}

function StatRow({ label, value24, value23, unit = '' }) {
  return (
    <div className="stat-row">
      <span className="stat-label">{label}</span>
      <span className="stat-val">{value24}{unit}</span>
      <span className="stat-prev">{value23}{unit}</span>
    </div>
  )
}

function ProbBar({ label, value, color }) {
  return (
    <div className="prob-bar-wrap">
      <div className="prob-header">
        <span>{label}</span>
        <span style={{ fontWeight: 700 }}>{value}%</span>
      </div>
      <div className="prob-track">
        <div className="prob-fill" style={{ width: `${value}%`, background: color }} />
      </div>
    </div>
  )
}

export default function AnalysisCard({ data, onClose }) {
  const { profile, news, analysis } = data
  const risk = RISK[analysis?.injury_risk?.level] || RISK.MEDIUM
  const draft = DRAFT[analysis?.draft_recommendation] || { bg: '#555', text: '#fff' }
  const s24 = profile.stats_2024 || {}
  const s23 = profile.stats_2023 || {}

  return (
    <div className="analysis-card">
      {/* ── Header ── */}
      <div className="card-header">
        <div className="player-avatar">
          {profile.name.split(' ').map(w => w[0]).join('').slice(0, 2)}
        </div>
        <div className="player-meta">
          <div className="player-name">{profile.name}</div>
          <div className="player-sub">
            {profile.team || 'FA'} &nbsp;·&nbsp; Age {profile.age || '—'} &nbsp;·&nbsp; {profile.years_exp || 0} yr exp
          </div>
        </div>
        <div className="header-right">
          <PositionBadge pos={profile.position} />
          <button className="close-btn" onClick={onClose}>✕</button>
        </div>
      </div>

      {profile.injury_status && (
        <div className="injury-banner">
          ⚠️ {profile.injury_status}{profile.injury_notes ? ` · ${profile.injury_notes}` : ''}
        </div>
      )}

      {/* ── Summary ── */}
      <div className="section summary-section">
        <div className="section-label">Agent Analysis</div>
        <p className="summary-text">{analysis?.summary}</p>
      </div>

      {/* ── Stats table ── */}
      <div className="section">
        <div className="section-label">Season Stats (week sample)</div>
        <div className="stat-table">
          <div className="stat-row header">
            <span className="stat-label"></span>
            <span className="stat-val">2024</span>
            <span className="stat-prev">2023</span>
          </div>
          <StatRow label="PPR Pts" value24={s24.pts_ppr} value23={s23.pts_ppr} />
          {profile.position !== 'QB' && (
            <>
              <StatRow label="Rec / Tgt" value24={`${s24.rec}/${s24.rec_tgt}`} value23={`${s23.rec}/${s23.rec_tgt}`} />
              <StatRow label="Rec Yds" value24={s24.rec_yd} value23={s23.rec_yd} />
              <StatRow label="Rec TDs" value24={s24.rec_td} value23={s23.rec_td} />
            </>
          )}
          {(profile.position === 'QB' || profile.position === 'RB') && (
            <>
              <StatRow label="Rush Att" value24={s24.rush_att} value23={s23.rush_att} />
              <StatRow label="Rush Yds" value24={s24.rush_yd} value23={s23.rush_yd} />
            </>
          )}
          {profile.position === 'QB' && (
            <>
              <StatRow label="Pass Yds" value24={s24.pass_yd} value23={s23.pass_yd} />
              <StatRow label="Pass TDs" value24={s24.pass_td} value23={s23.pass_td} />
            </>
          )}
        </div>
      </div>

      {/* ── Projections + Risk ── */}
      <div className="two-col">
        <div className="section metric-box">
          <div className="section-label">PPR Projection / Week</div>
          <div className="proj-avg">{analysis?.ppr_projection?.average}<span className="proj-unit">pts</span></div>
          <div className="proj-range">
            Floor <strong style={{ color: '#E53935' }}>{analysis?.ppr_projection?.floor}</strong>
            &nbsp;·&nbsp;
            Ceiling <strong style={{ color: '#43A047' }}>{analysis?.ppr_projection?.ceiling}</strong>
          </div>
          <p className="metric-note">{analysis?.ppr_projection?.reasoning}</p>
        </div>

        <div className="section metric-box">
          <div className="section-label">Injury Risk</div>
          <div
            className="risk-badge"
            style={{ background: risk.bg, color: risk.text }}
          >
            {risk.label}
          </div>
          <p className="metric-note">{analysis?.injury_risk?.reasoning}</p>
        </div>
      </div>

      {/* ── Boom / Bust ── */}
      <div className="section">
        <div className="section-label-row">
          <span className="section-label">Boom / Bust</span>
          <span className="profile-pill">{analysis?.boom_bust?.profile}</span>
        </div>
        <ProbBar label="💥 Boom" value={analysis?.boom_bust?.boom_probability} color="#43A047" />
        <ProbBar label="💤 Bust" value={analysis?.boom_bust?.bust_probability} color="#EF5350" />
        <p className="metric-note" style={{ marginTop: 10 }}>{analysis?.boom_bust?.reasoning}</p>
      </div>

      {/* ── Key Factors ── */}
      <div className="section">
        <div className="section-label">Key Factors</div>
        {(analysis?.key_factors || []).map((f, i) => (
          <div key={i} className="factor-row">
            <span className="factor-icon">{['📈','⚡','🔍'][i] || '•'}</span>
            <p className="factor-text">{f}</p>
          </div>
        ))}
      </div>

      {/* ── Comparable + Draft ── */}
      <div className="two-col">
        <div className="section metric-box">
          <div className="section-label">Comparable Player</div>
          <p className="comparable-text">🏈 {analysis?.comparable_player}</p>
        </div>
        <div
          className="section metric-box draft-box"
          style={{ background: draft.bg, color: draft.text }}
        >
          <div className="section-label" style={{ color: 'rgba(255,255,255,0.7)' }}>Draft Rec.</div>
          <div className="draft-label">
            {analysis?.draft_recommendation?.replace(/_/g, ' ')}
          </div>
        </div>
      </div>

      {/* ── News ── */}
      {news?.length > 0 && (
        <div className="section">
          <div className="section-label">Recent News</div>
          {news.map((n, i) => (
            <div key={i} className="news-item">{n}</div>
          ))}
        </div>
      )}
    </div>
  )
}
