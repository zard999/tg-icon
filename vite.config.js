/*
 * @Author: zyh
 * @Date: 2025-11-17 17:03:08
 * @LastEditors: zyh
 * @LastEditTime: 2025-11-20 15:55:29
 * @FilePath: \tg-icon\vite.config.js
 * @Description: 
 * 
 * Copyright (c) 2025 by 穿越, All Rights Reserved. 
 */
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 5173,
    strictPort: false,
    cors: true
  }
})
