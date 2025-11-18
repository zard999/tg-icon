/*
 * @Author: zyh
 * @Date: 2025-11-17 17:09:31
 * @LastEditors: zyh
 * @LastEditTime: 2025-11-18 11:12:42
 * @FilePath: \tg-icon\src\AIWatch.jsx
 * @Description: 
 * 
 * Copyright (c) 2025 by 穿越, All Rights Reserved. 
 */
import { useState, useEffect, useRef } from 'react'

const TABS = [
  {
    key: 'chance', label: '机会', url: 'https://api.valuescan.io/api/chance/getChangeCoinPage', guide: `1. AI机会监控为AI模型依托链上数据、交易所数据、项目信息、社交媒体、市场表现等多维度，追踪当前行情下 具有上涨潜力 的代币，并对该代币进行实时评分和风险等级监控。
2. 评分说明：
    AI评分< 45，待观察代币
45 <AI评分 < 55，观察代币
55 < AI评分 < 80，机会代币
AI评分 > 80，待观察代币
3. 风险等级说明：
  I级 较低风险
II级 较高风险
IV级 高风险`},
  {
    key: 'risk', label: '风险', url: 'https://api.valuescan.io/api/chance/getChangeCoinRiskPage', guide: `1. AI风险监控为AI模型依托链上数据、交易所数据、项目信息、社交媒体、市场表现等多维度，追踪当前行情下 具有下跌风险趋势 的代币，并对该代币进行实时评分。\n\n
2. 评分说明：
    AI评分< 45，待观察代币
45 <AI评分 < 75，观察代币
75 < AI评分 < 80，下跌风险代币
AI评分 > 80，待观察代币`}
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

    ; (async () => {
      const newToken = await doLogin()
      try {
        const json = await fetchJsonForTab(tab, newToken)
        if (cancelled) return
        if (json) setData(json)
        else setError('empty response')
      } catch (e) {
        if (cancelled) return
        setError(String(e))
      } finally {
        if (cancelled) return
        setLoading(false)
      }
    })()

    return () => { cancelled = true }
  }, [active])

  function extractList(json) {
    if (!json) return []
    // common locations
    if (Array.isArray(json)) return json
    if (Array.isArray(json.data)) return json.data
    if (json.data && Array.isArray(json.data.records)) return json.data.records
    if (json.data && Array.isArray(json.data.list)) return json.data.list
    if (Array.isArray(json.records)) return json.records
    if (Array.isArray(json.list)) return json.list
    // try nested 'rows' or 'items'
    if (Array.isArray(json.rows)) return json.rows
    if (Array.isArray(json.items)) return json.items
    return []
  }

  function toReadableTime(ts) {
    if (ts == null) return ''
    // number? string?
    const n = Number(ts)
    if (Number.isNaN(n)) return String(ts)
    // detect seconds (10 digits) vs ms (13+)
    const d = (String(Math.abs(n)).length <= 10) ? new Date(n * 1000) : new Date(n)
    return d.toLocaleString()
  }

  function pickField(item, keys) {
    for (const k of keys) {
      if (item == null) break
      if (Object.prototype.hasOwnProperty.call(item, k) && item[k] != null) return item[k]
    }
    return undefined
  }

  const list = extractList(data)
  const [page, setPage] = useState(1)
  const pageSize = 20
  const total = list.length
  const totalPages = Math.max(1, Math.ceil(total / pageSize))

  // reset page when active tab changes or when list size shrinks below current page
  useEffect(() => {
    setPage(1)
  }, [active])

  useEffect(() => {
    if (page > totalPages) setPage(totalPages)
  }, [totalPages])

  const pageList = list.slice((page - 1) * pageSize, page * pageSize)

  const currentTab = TABS.find(t => t.key === active)
  // timer / polling state
  const [timerRunning, setTimerRunning] = useState(false)
  // auth token state (can be replaced after login)
  const [authToken, setAuthToken] = useState('Bearer zVVRjD8JZzIHrGMeZr4TJ6Ih84d-IhfvohLb_0pyeC-y2DlibRDfX7Wat9CcB2kdyi90GdoyNmho2JKN8w8LgQ')
  // keep a ref to the latest token so interval callbacks don't capture stale state
  const authTokenRef = useRef(authToken)
  // ensure ref stays in sync if authToken state is updated elsewhere
  useEffect(() => {
    authTokenRef.current = authToken
  }, [authToken])
  const intervalRef = (() => { try { return { current: null } } catch { return { current: null } } })()
  const prevSymbolsRef = (() => { try { return { current: { chance: new Set(), risk: new Set() } } } catch { return { current: { chance: new Set(), risk: new Set() } } } })()
  const baselineRef = (() => { try { return { current: { chance: new Set(), risk: new Set() } } } catch { return { current: { chance: new Set(), risk: new Set() } } } })()
  const dailyNotifiedRef = (() => { try { return { current: { chance: { date: null, sent: false }, risk: { date: null, sent: false } } } } catch { return { current: { chance: { date: null, sent: false }, risk: { date: null, sent: false } } } } })()

  const TELEGRAM_BASE = 'https://api.telegram.org/bot8353091049:AAHVK2tbacsh_gHUPvxuZEm_BfEw-sOD654/sendMessage'

  function getSymbolFromItem(it) {
    const s = pickField(it, ['symbol', 'token', 'coinSymbol', 'name', 'id'])
    return s != null ? String(s) : ''
  }

  async function fetchListForTab(tab) {
    try {
      const json = await fetchJsonForTab(tab)
      return extractList(json)
    } catch (e) {
      console.error('poll fetch error', e)
      return []
    }
  }

  async function doLogin() {
    try {
      const url = 'https://api.valuescan.io/api/authority/login'
      const payload = { "phoneOrEmail": "zard9999@duck.com", "code": "Zhjy123456@", "loginTypeEnum": 2, "endpointEnum": 1 }
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
      if (!res.ok) return false
      const json = await res.json()
      if (json && json.code === 200 && json.data && json.data.account_token) {
        const token = 'Bearer ' + json.data.account_token
        // update both state and ref so both UI and interval closures see the new token
        authTokenRef.current = token
        setAuthToken(token)
        console.log('doLogin success, updated token', json.data.account_token)
        return token
      }
      console.warn('doLogin failed', json)
      return null
    } catch (e) {
      console.error('doLogin error', e)
      return null
    }
  }

  async function fetchJsonForTab(tab, wrapperToken) {
    try {
      const doFetch = async (token) => {
        // prefer explicit token passed in, otherwise use the latest token from the ref
        console.log('token (param), tokenRef', token, authTokenRef.current)
        const res = await fetch(tab.url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': token || authTokenRef.current
          },
          body: JSON.stringify({ page: 1, pageSize: 1000, order: [{ column: 'date', asc: false }], marketCap: true, circulationRate: true, type: 4 })
        })
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        return await res.json()
      }

      let json = await doFetch(wrapperToken)
      if (json && typeof json.code !== 'undefined' && json.code !== 200) {
        // try re-login and retry once; use returned token immediately to avoid stale state
        const newToken = await doLogin()
        if (newToken) {
          json = await doFetch(newToken)
        }
      }
      return json
    } catch (e) {
      console.error('fetchJsonForTab error', e)
      return null
    }
  }

  function escapeHtml(str) {
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  }

  async function sendTelegramStructured(title, items) {
    console.log('prepare telegram structured send', title, items)
    if (!items || items.length === 0) return
    // build header and rows
    const header = ['symbol', 'price', 'date', 'oldPrice', 'grade', 'score']
    const rows = items.map(it => {
      const symbol = getSymbolFromItem(it) || ''
      const price = pickField(it, ['price', 'currentPrice', 'coinPrice', 'nowPrice'])
      const oldPrice = pickField(it, ['oldPrice', 'markPrice', 'markedPrice', 'prePrice'])
      const grade = pickField(it, ['grade', 'riskGrade', 'level', 'riskLevel', 'risk_level'])
      const score = pickField(it, ['score'])
      const dateRaw = pickField(it, ['date', 'timestamp', 'time', 'createTime', 'ts'])
      const date = dateRaw != null ? toReadableTime(dateRaw) : ''
      return [symbol, price != null ? String(price) : '', date, oldPrice != null ? String(oldPrice) : '', grade != null ? String(grade) : '', score != null ? String(score) : '']
    })

    // create aligned table text
    const colWidths = header.map((h, i) => Math.max(h.length, ...rows.map(r => (r[i] ? String(r[i]).length : 0))))
    const pad = (s, w) => s + ' '.repeat(Math.max(0, w - String(s).length))
    const tableLines = []
    tableLines.push(header.map((h, i) => pad(h, colWidths[i])).join(' | '))
    tableLines.push(colWidths.map(w => '-'.repeat(w)).join('-|-'))
    for (const r of rows) tableLines.push(r.map((c, i) => pad(c, colWidths[i])).join(' | '))

    // only send the aligned table (no JSON details)
    const body = `<b>${escapeHtml(title)}</b>\n<pre>${escapeHtml(tableLines.join('\n'))}</pre>`
    console.log('body', body)
    try {
      const url = `${TELEGRAM_BASE}?chat_id=7149413357&parse_mode=HTML&text=${encodeURIComponent(body)}`
      const r = await fetch(url)
      console.log('telegram structured send', title, r.status)
    } catch (e) {
      console.error('telegram structured send error', e)
    }
  }

  async function pollOnce() {
    // fetch both tabs
    for (const tab of TABS) {
      const arr = await fetchListForTab(tab)
      const currentSymbols = new Set(arr.map(getSymbolFromItem).filter(s => s))

      // compute today's symbols by item timestamp/date field
      const today = new Date().toISOString().slice(0, 10)
      const todaysSymbols = new Set(
        arr
          .filter(it => {
            const dateRaw = pickField(it, ['date', 'timestamp', 'time', 'createTime', 'ts'])
            if (dateRaw == null) return false
            const n = Number(dateRaw)
            if (Number.isNaN(n)) return false
            const d = (String(Math.abs(n)).length <= 10) ? new Date(n * 1000) : new Date(n)
            return d.toISOString().slice(0, 10) === today
          })
          .map(getSymbolFromItem)
          .filter(s => s)
      )

      // initialize baseline if empty (kept for backward compatibility)
      if (!baselineRef.current[tab.key] || baselineRef.current[tab.key].size === 0) {
        baselineRef.current[tab.key] = new Set(currentSymbols)
      }

      const dailyInfo = dailyNotifiedRef.current[tab.key]
      let didDailySend = false
      // if we haven't sent today's-new notification yet and there are today's symbols, send once
      if ((!dailyInfo.date || dailyInfo.date !== today || !dailyInfo.sent) && todaysSymbols.size > 0) {
        // send today's full items once
        const itemsToday = arr.filter(it => {
          const dateRaw = pickField(it, ['date', 'timestamp', 'time', 'createTime', 'ts'])
          if (dateRaw == null) return false
          const n = Number(dateRaw)
          if (Number.isNaN(n)) return false
          const d = (String(Math.abs(n)).length <= 10) ? new Date(n * 1000) : new Date(n)
          return d.toISOString().slice(0, 10) === today
        })
        await sendTelegramStructured(`${tab.label} 今日新增代币`, itemsToday)
        dailyNotifiedRef.current[tab.key] = { date: today, sent: true }
        didDailySend = true
      }

      // detect new since previous snapshot
      const prev = prevSymbolsRef.current[tab.key] || new Set()
      const added = [...currentSymbols].filter(s => !prev.has(s))
      // if we already sent today's-first notification in this poll, skip the generic added send
      if (!didDailySend && added.length > 0) {
        // find item objects for added symbols
        const itemsAdded = arr.filter(it => {
          const s = getSymbolFromItem(it)
          return added.includes(s)
        })
        // further filter to only items whose date is today
        const itemsAddedToday = itemsAdded.filter(it => {
          const dateRaw = pickField(it, ['date', 'timestamp', 'time', 'createTime', 'ts'])
          if (dateRaw == null) return false
          const n = Number(dateRaw)
          if (Number.isNaN(n)) return false
          const d = (String(Math.abs(n)).length <= 10) ? new Date(n * 1000) : new Date(n)
          return d.toISOString().slice(0, 10) === today
        })
        if (itemsAddedToday.length > 0) {
          await sendTelegramStructured(`${tab.label} 新增代币`, itemsAddedToday)
        }
      }

      // update prev snapshot to current
      prevSymbolsRef.current[tab.key] = new Set(currentSymbols)
    }
  }

  function startTimer() {
    if (timerRunning) return
    // set baseline and prev snapshots immediately with current data if available
    for (const tab of TABS) {
      const arr = extractList(data)
      // if current active tab equals tab, use current data; otherwise baseline stays empty until first poll
      if (active === tab.key && arr && arr.length) {
        const syms = new Set(arr.map(getSymbolFromItem).filter(s => s))
        baselineRef.current[tab.key] = new Set(syms)
        prevSymbolsRef.current[tab.key] = new Set(syms)
      }
    }
    // immediate poll then interval
    pollOnce()
    intervalRef.current = setInterval(pollOnce, 60 * 1000)
    setTimerRunning(true)
  }

  function stopTimer() {
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }
    setTimerRunning(false)
  }

  // cleanup on unmount
  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [])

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
      {currentTab && (
        <div className="tab-guide">指南: {currentTab.guide}</div>
      )}

      <div className="panel">
        <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
          {!timerRunning ? (
            <button className="timer-btn" onClick={startTimer}>开启定时器</button>
          ) : (
            <button className="timer-btn stop" onClick={stopTimer}>停止定时器</button>
          )}
        </div>
        {loading && <div className="state">加载中...</div>}
        {error && <div className="state error">请求出错: {error}</div>}

        {!loading && !error && list && list.length > 0 && (
          <div className="result">
            <h3>监控结果</h3>
            <table className="result-table">
              <thead>
                <tr>
                  <th>代币名称 (symbol)</th>
                  <th>当前币价 (price)</th>
                  <th>标记时间 (date)</th>
                  <th>标记价格 (oldPrice)</th>
                  {active === 'chance' && <th>风险等级 (grade)</th>}
                  <th>AI评分 (score)</th>
                </tr>
              </thead>
              <tbody>
                {pageList.map((it, idx) => {
                  const symbol = pickField(it, ['symbol', 'token', 'coinSymbol', 'name']) || ''
                  const price = pickField(it, ['price', 'currentPrice', 'coinPrice', 'nowPrice'])
                  const oldPrice = pickField(it, ['oldPrice', 'markPrice', 'markedPrice', 'prePrice'])
                  const grade = pickField(it, ['grade', 'riskGrade', 'level', 'riskLevel', 'risk_level'])
                  const score = pickField(it, ['score'])
                  const dateRaw = pickField(it, ['date', 'timestamp', 'time', 'createTime', 'ts'])
                  // idx is pageList index; compute a stable key using page and idx
                  const key = `${(page - 1) * pageSize + idx}`
                  return (
                    <tr key={key}>
                      <td>{String(symbol)}</td>
                      <td>{price != null ? String(price) : ''}</td>
                      <td>{dateRaw != null ? toReadableTime(dateRaw) : ''}</td>
                      <td>{oldPrice != null ? String(oldPrice) : ''}</td>
                      {active === 'chance' && <td>{grade != null ? String(grade) : ''}</td>}
                      <td>{score != null ? String(score) : ''}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>

            <div className="pagination">
              <div className="pagination-info">共 {total} 条， 每页 {pageSize} 条</div>
              <div className="pagination-controls">
                <button disabled={page <= 1} onClick={() => setPage(p => Math.max(1, p - 1))}>Prev</button>
                {/* simple page numbers */}
                {Array.from({ length: totalPages }).map((_, i) => {
                  const p = i + 1
                  return (
                    <button key={p} className={p === page ? 'current' : ''} onClick={() => setPage(p)}>{p}</button>
                  )
                })}
                <button disabled={page >= totalPages} onClick={() => setPage(p => Math.min(totalPages, p + 1))}>Next</button>
              </div>
            </div>
          </div>
        )}

        {!loading && !error && (!list || list.length === 0) && (
          <div className="state">没有数据，接口返回为空或尚未请求完成（若被 CORS 拦截，请使用后端代理）。</div>
        )}
      </div>
    </div>
  )
}
