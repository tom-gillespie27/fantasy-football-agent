import { useState, useEffect, useRef, useCallback } from 'react'
import { api } from '../api'
import PositionBadge from './PositionBadge'

const POSITIONS = ['ALL', 'QB', 'RB', 'WR', 'TE', 'K', 'DEF']

export default function PlayerSearch({ onSelect }) {
  const [query, setQuery] = useState('')
  const [position, setPosition] = useState('ALL')
  const [results, setResults] = useState([])
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const debounce = useRef(null)
  const wrapRef = useRef(null)

  const doSearch = useCallback(async (q, pos) => {
    if (q.length < 2) { setResults([]); setOpen(false); return }
    setLoading(true)
    try {
      const data = await api.search(q, pos)
      setResults(data)
      setOpen(true)
    } catch {
      setResults([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    clearTimeout(debounce.current)
    debounce.current = setTimeout(() => doSearch(query, position), 250)
  }, [query, position, doSearch])

  useEffect(() => {
    function onOutside(e) {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', onOutside)
    return () => document.removeEventListener('mousedown', onOutside)
  }, [])

  function pick(player) {
    setQuery('')
    setResults([])
    setOpen(false)
    onSelect(player)
  }

  return (
    <div className="search-wrap" ref={wrapRef}>
      <div className="pos-filters">
        {POSITIONS.map(p => (
          <button
            key={p}
            className={`pos-btn ${position === p ? 'active' : ''}`}
            onClick={() => setPosition(p)}
          >
            {p}
          </button>
        ))}
      </div>

      <div className="search-input-wrap">
        <span className="search-icon">🔍</span>
        <input
          className="search-input"
          type="text"
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Search any NFL player…  e.g. Justin Jefferson, Josh Allen"
        />
        {loading && <span className="spinner-sm" />}
      </div>

      {open && results.length > 0 && (
        <ul className="search-dropdown">
          {results.map(p => (
            <li key={p.player_id} className="search-result" onClick={() => pick(p)}>
              <div className="sr-left">
                <span className="sr-name">{p.name}</span>
                {p.injury_status && (
                  <span className="injury-pill">{p.injury_status}</span>
                )}
              </div>
              <div className="sr-right">
                <span className="sr-team">{p.team || 'FA'}</span>
                <PositionBadge pos={p.position} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
