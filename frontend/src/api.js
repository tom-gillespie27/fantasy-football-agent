const BASE = '/api'

async function request(path) {
  const res = await fetch(`${BASE}${path}`)
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }))
    throw new Error(err.detail || 'Request failed')
  }
  return res.json()
}

export const api = {
  health: () => request('/health'),
  search: (q, position) => {
    const params = new URLSearchParams({ q })
    if (position && position !== 'ALL') params.set('position', position)
    return request(`/search?${params}`)
  },
  player: (id) => request(`/player/${id}`),
  trending: (limit = 15) => request(`/trending?limit=${limit}`),
}
