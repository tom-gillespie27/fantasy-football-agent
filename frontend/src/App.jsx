import { useState, useEffect } from 'react'
import { api } from './api'
import PlayerSearch from './components/PlayerSearch'
import TrendingPanel from './components/TrendingPanel'
import AnalysisCard from './components/AnalysisCard'
import './App.css'

export default function App() {
  const [trending, setTrending] = useState([])
  const [trendingLoading, setTrendingLoading] = useState(true)
  const [analysis, setAnalysis] = useState(null)
  const [analysisLoading, setAnalysisLoading] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    api.trending(15)
      .then(setTrending)
      .catch(() => {})
      .finally(() => setTrendingLoading(false))
  }, [])

  async function handleSelect(player) {
    setAnalysis(null)
    setError(null)
    setAnalysisLoading(true)
    try {
      const data = await api.player(player.player_id)
      setAnalysis(data)
    } catch (e) {
      setError(e.message)
    } finally {
      setAnalysisLoading(false)
    }
  }

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-inner">
          <div className="logo">
            <span className="logo-icon">🏈</span>
            <div>
              <h1 className="logo-title">Fantasy Football Agent</h1>
              <p className="logo-sub">AI-powered PPR analysis · 2025 season · Powered by Claude</p>
            </div>
          </div>
          <span className="ppr-badge">PPR</span>
        </div>
      </header>

      <main className="app-main">
        <div className="search-bar">
          <PlayerSearch onSelect={handleSelect} />
        </div>

        <div className="content-grid">
          <div className="main-col">
            {error && (
              <div className="error-box">⚠️ {error}</div>
            )}

            {analysisLoading && (
              <div className="loading-box">
                <div className="spinner" />
                <p>Running expert analysis with Claude…</p>
                <p className="loading-sub">Fetching live stats · Scraping news · Generating PPR projections</p>
              </div>
            )}

            {analysis && !analysisLoading && (
              <AnalysisCard
                data={analysis}
                onClose={() => setAnalysis(null)}
              />
            )}

            {!analysis && !analysisLoading && !error && (
              <div className="empty-state">
                <div className="empty-icon">🏈</div>
                <h2>Search for a player to get started</h2>
                <p>Search any active NFL player. Claude will analyze their PPR outlook using live Sleeper data and scraped news — including projections, injury risk, and boom/bust probability.</p>
                <div className="feature-pills">
                  <span>📊 PPR Projections</span>
                  <span>🏥 Injury Risk</span>
                  <span>💥 Boom/Bust</span>
                  <span>📰 Live News</span>
                </div>
              </div>
            )}
          </div>

          <aside className="sidebar">
            <TrendingPanel
              players={trending}
              onSelect={handleSelect}
              loading={trendingLoading}
            />
          </aside>
        </div>
      </main>
    </div>
  )
}
