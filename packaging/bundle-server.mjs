import {build} from 'esbuild'
import {join} from 'node:path'

/** Bundles apps/server/cli.ts into a single minified ESM file for the public Windows Setup payload. */
export async function bundleServerRuntime({root, outfile, engineVersion}) {
  await build({
    entryPoints: [join(root, 'apps', 'server', 'cli.ts')],
    outfile,
    bundle: true,
    minify: true,
    platform: 'node',
    target: 'node24',
    format: 'esm',
    external: ['node:*'],
    define: {
      __LIVEPLAY_VERSION__: JSON.stringify(String(engineVersion || '0.0.0'))
    },
    banner: {
      js: "import {createRequire as __lpCreateRequire} from 'node:module';const require=__lpCreateRequire(import.meta.url);"
    },
    logLevel: 'warning'
  })
}
