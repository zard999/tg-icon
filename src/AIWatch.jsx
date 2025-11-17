/*
 * @Author: zyh
 * @Date: 2025-11-17 17:09:31
 * @LastEditors: zyh
 * @LastEditTime: 2025-11-17 17:12:55
 * @FilePath: \tg-icon\src\AIWatch.jsx
 * @Description: 
 * 
 * Copyright (c) 2025 by 穿越, All Rights Reserved. 
 */
import { useState, useEffect } from 'react'

const TABS = [
  { key: 'chance', label: 'AI机会监控', url: 'https://api.valuescan.io/api/chance/getChangeCoinPage' },
  { key: 'risk', label: 'AI风险监控', url: 'https://api.valuescan.io/api/chance/getChangeCoinRiskPage' }
]

export default function AIWatch() {
  const [active, setActive] = useState(TABS[0].key)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    let cancelled = false
    const tab = TABS.find(t => t.key === active)
    if (!tab) return

    setLoading(true)
    setError(null)
    setData(null)

    fetch(tab.url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer eyJhbGciOiJIUzUxMiJ9.eyJlbmRwb2ludCI6MSwiY3JlYXRlZCI6MTc2MzM3MDUzMTA0Mywic2Vzc2lvbklkIjoiODVhZmYyNWY4ZmRlNDQ2MDg2YzMzNWJiNTVkNGU0OWEiLCJ0eXBlIjoiYWNjb3VudF90b2tlbiIsImV4cCI6MTc2MzM3MTczMSwidXNlcklkIjoyOTk4NywiYWNjb3VudCI6InphcmQ5OTk5QGR1Y2suY29tIn0.DbyKY0PRRjPkQg1sBNFXDoKCry6UhEa2Gwx6aw7AWVWz6zpTRetPj2ucpzQ7IM0kK5o5f7LxbB56UbMOfXRSLw'
      },
      body: JSON.stringify({ page: 1, pageSize: 20 })
    })
      .then(async res => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        return res.json()
      })
      .then(json => {
        if (cancelled) return
        setData(json)
      })
      .catch(err => {
        if (cancelled) return
        setError(err.message || String(err))
      })
      .finally(() => {
        if (cancelled) return
        setLoading(false)
      })

    return () => { cancelled = true }
  }, [active])

  return (
    <div className="ai-watch">
      <div className="tabs">
        {TABS.map(t => (
          <button
            key={t.key}
            className={`tab ${t.key === active ? 'active' : ''}`}
            onClick={() => setActive(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="panel">
        {loading && <div className="state">加载中...</div>}
        {error && <div className="state error">请求出错: {error}</div>}
        {!loading && !error && data && (
          <div className="result">
            <h3>接口返回（只做调试显示）</h3>
            <pre>{JSON.stringify(data, null, 2)}</pre>
          </div>
        )}
        {!loading && !error && !data && (
          <div className="state">没有数据，点击选项卡以触发请求</div>
        )}
      </div>
    </div>
  )
}
