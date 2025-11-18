/*
 * @Author: zyh
 * @Date: 2025-11-17 17:03:08
 * @LastEditors: zyh
 * @LastEditTime: 2025-11-17 17:27:10
 * @FilePath: \tg-icon\src\App.jsx
 * @Description: 
 * 
 * Copyright (c) 2025 by 穿越, All Rights Reserved. 
 */
import { useState } from 'react'
import reactLogo from './assets/react.svg'
import viteLogo from '/vite.svg'
import './App.css'
import AIWatch from './AIWatch'

function App() {
  const [count, setCount] = useState(0)

  return (
    <>
      <div className="card">
        <AIWatch />
      </div>
      <p className="read-the-docs">
        接口请求演示，返回 JSON 将在页面上展示（若有 CORS 限制请通过后端代理）
      </p>
    </>
  )
}

export default App
