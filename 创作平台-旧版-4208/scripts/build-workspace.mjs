import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {cp} from 'node:fs/promises'
import {createRequire} from 'node:module'

const root = fileURLToPath(new URL('..', import.meta.url))
const creator = path.resolve(root, process.env.CREATOR_AGENT_SOURCE || '../创作平台-Agent版-3000')
const require = createRequire(path.join(creator, 'package.json'))
const {build} = await import(require.resolve('vite/package.json').replace('package.json', 'dist/node/index.js'))
const outDir = path.join(root, 'public/agent-workspace')

// Build only the React workspace. The existing 4208 shell owns navigation and authentication.
await build({
  configFile: false, envFile: false, base: './', publicDir: false,
  root: path.join(root, 'workspace'),
  resolve: { alias: {
    '@creator': path.join(creator, 'src'),
    'react-dom': path.join(creator, 'node_modules/react-dom'),
    react: path.join(creator, 'node_modules/react'),
  } },
  esbuild: { jsx: 'automatic' },
  plugins: [{
    name: 'isolate-workspace-assets',
    transform(code, id) {
      if (id.startsWith(creator + '/src/') && code.includes('/assets/')) {
        return code.replaceAll('/assets/', '/agent-workspace/media/')
      }
    },
  }],
  build: { outDir, emptyOutDir: true, chunkSizeWarningLimit: 1000 },
})
await cp(path.join(creator, 'public/assets'), path.join(outDir,'media'), {recursive:true})

