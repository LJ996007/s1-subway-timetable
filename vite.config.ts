import path from "path"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"
import type { Plugin } from "vite"
import sourceIdentifierPlugin from 'vite-plugin-source-identifier'

const isProd = process.env.BUILD_MODE === 'prod'

// 每次构建生成唯一版本号，写入 /version.json。
// 页面启动后轮询它，发现版本变化就提示刷新（主屏 PWA 没有地址栏，用户无法手动刷新）。
function buildVersionPlugin(): Plugin {
  const buildId = Date.now().toString(36)
  return {
    name: 'build-version',
    config() {
      return { define: { __BUILD_ID__: JSON.stringify(buildId) } }
    },
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'version.json',
        source: JSON.stringify({ id: buildId }),
      })
    },
    configureServer(server) {
      server.middlewares.use('/version.json', (_req, res) => {
        res.setHeader('Content-Type', 'application/json')
        res.setHeader('Cache-Control', 'no-store')
        res.end(JSON.stringify({ id: buildId }))
      })
    },
  }
}

export default defineConfig({
  plugins: [
    react(),
    sourceIdentifierPlugin({
      enabled: !isProd,
      attributePrefix: 'data-matrix',
      includeProps: true,
    }),
    buildVersionPlugin(),
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
})
