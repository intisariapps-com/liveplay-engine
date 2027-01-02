import { cpSync, lstatSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

export const files = [
  'games/registry.ts','apps/server/cli-args.ts','apps/server/chat-eval.ts','apps/server/dashboard-dev-reload.ts','apps/server/daily-coins.ts','apps/server/database-routes.ts','apps/server/dialogue-routes.ts','apps/server/eval-store.ts','apps/server/display-diag.ts','apps/server/live-cycle.ts','apps/server/viewer-watchdog.ts','apps/server/portal-switch.ts','apps/server/portal-routes.ts','apps/server/live-routes.ts','apps/server/live-studio.ts','apps/server/live-studio-streamdeck.ts','apps/server/local-https.ts','apps/server/local-https-setup.ts','apps/server/local-https-routes.ts','apps/server/gemini-setup-routes.ts','apps/server/gemini-sidecar-lifecycle.ts','apps/server/mc-qa-cache.ts','apps/server/mc-qa-core.ts','apps/server/mc-qa-orchestrator.ts','apps/server/mc-qa-routes.ts','apps/server/operator-launcher-control.ts','apps/server/operator-token.ts','apps/server/recording.ts','apps/server/runtime-paths.ts','apps/server/viewer-bridge.ts','apps/server/voice-rule-engine.ts','apps/server/tts.ts','apps/server/tts-edge.ts','apps/server/tts-panjat.ts','apps/server/tts-secrets.ts','apps/server/tts-azure.ts','apps/server/tts-profiles.ts','apps/server/tts-router.ts','apps/server/audio-routes.ts',
  'apps/server/tunnel.ts','apps/server/tunnel-config.ts','games/warung-bakso/npc.ts','games/warung-bakso/phrases.ts','games/warung-bakso/gifts.ts','games/warung-bakso/hype-speech.ts','games/warung-bakso/dialogue-seed.ts','games/warung-bakso/dialogue-variety.ts','games/warung-bakso/dialogue-store.ts','games/warung-bakso/other-chat-keywords.ts','games/warung-bakso/dialogue-engine.ts','games/warung-bakso/viewer-store.ts','games/warung-bakso/payment-policy.ts','games/warung-bakso/director.ts','games/warung-bakso/random-events.ts','games/warung-bakso/challenges.ts','games/warung-bakso/types.ts',
  'games/warung-bakso/ambience.ts','games/warung-bakso/vip.ts','games/warung-bakso/order-gate.ts','games/warung-bakso/serving-shot.ts','games/warung-bakso/presentation.ts','assets/ambience/warung.mp3','assets/ambience/angin.mp3','assets/ambience/hujan.mp3',
  'package.json', 'pnpm-lock.yaml', 'scripts/viewer-data.mjs', 'apps/server/cli.ts', 'apps/server/terminal.ts', 'apps/server/monitor.ts', 'apps/server/index.ts', 'apps/server/displays.ts',
  'games/warung-bakso/activity.ts','games/warung-bakso/dash-animation-config.ts','games/warung-bakso/preset.ts','packages/connectors/tikfinity/index.ts', 'packages/core/index.ts', 'packages/game-sdk/index.ts', 'packages/game-sdk/anti-static.ts', 'packages/game-sdk/portal-overlay.ts', 'packages/game-sdk/fake-viewers.ts', 'packages/game-sdk/gift-catalog.ts', 'packages/game-sdk/tiktok-safe-zone.ts', 'games/warung-bakso/play.ts',
  'packages/game-sdk/other-chat-router.ts',
  'games/panjat-pinang/config.ts','games/panjat-pinang/phrases.ts','games/panjat-pinang/gifts.ts','games/panjat-pinang/preset.ts','games/panjat-pinang/queue.ts','games/panjat-pinang/session-control.ts','games/panjat-pinang/physics.ts','games/panjat-pinang/pacing.ts','games/panjat-pinang/hype-tank.ts','games/panjat-pinang/hype-speech.ts','games/panjat-pinang/like-fuel.ts','games/panjat-pinang/npc-pacing.ts','games/panjat-pinang/boost-feed.ts','games/panjat-pinang/dialogue-store.ts','games/panjat-pinang/play-social.ts','games/panjat-pinang/play.ts','packages/client/panjat-pinang.ts',
  ...['dashboard','game','game-panjat-pinang'].flatMap(name => ['html','js','css'].map(ext=>'dist/'+name+'.'+ext)),
  'dist/favicon.ico'
]

export function stage(source:string,target:string) {
  for (const path of files) {
    const from = join(source,path)
    if (!lstatSync(from).isFile()) throw Error('Expected regular file '+path)
    cpSync(from,join(target,path))
  }
}

// GitHub artifact ZIPs cannot reliably preserve links on Windows.
export function assertPortable(folder:string) {
  for (const entry of readdirSync(folder,{withFileTypes:true})) {
    const path = join(folder,entry.name)
    if (entry.isSymbolicLink()) throw Error('Unexpected link '+path)
    if (entry.isDirectory()) assertPortable(path)
  }
}
