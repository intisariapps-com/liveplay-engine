import {isAllowedLocalOrigin, resolveLocalHttps} from './local-https.ts'
import type {LocalHttpsSetupResult} from './local-https-setup.ts'
import {createLocalHttpsSetupController} from './local-https-routes.ts'
import {displayRegistry} from './displays.ts'
import {createDisplayDiagnostics} from './display-diag.ts'
import type {TunnelConfigStore, SaveTunnelConfigInput} from './tunnel-config.ts'
import {createChatEvaluator} from './chat-eval.ts'
import {createDailyCoinStore} from './daily-coins.ts'
import {createEvalStore} from './eval-store.ts'
import {resolveTikTokGift} from '../../packages/game-sdk/gift-catalog.ts'
import {createLiveStudioController, type LiveStudioController, type LiveStudioStopResult} from './live-studio.ts'
import {createLiveCycle, type LiveCycleState} from './live-cycle.ts'
import type {PortalSwitcher} from './portal-switch.ts'
import {attachServerPortal} from './portal-routes.ts'
import {createViewerWatchdog, startWatchdogLoop} from './viewer-watchdog.ts'
import {registerDashboardDevReload} from './dashboard-dev-reload.ts'
import {registerLiveRoutes, registerSessionApiRoutes} from './live-routes.ts'
import {registerDatabaseRoutes} from './database-routes.ts'
import {createViewerBridge} from './viewer-bridge.ts'
import {createVoiceRuleEngine} from './voice-rule-engine.ts'
import {MAX_RECORDING_BYTES, isWebmBuffer, saveEvaluationRecording} from './recording.ts'
import {createServerTts, type ServerTtsEngine, type TtsClip, type TtsProvider} from './tts.ts'
import {createEdgeTtsProvider} from './tts-edge.ts'
import {createPanjatServerTts} from './tts-panjat.ts'
import {createPanjatMcQaBridge} from './mc-qa-routes.ts'
import {registerGeminiSetupRoutes} from './gemini-setup-routes.ts'
import {createPanjatDialogueStore} from '../../games/panjat-pinang/dialogue-store.ts'
import {createAzureSecretStore} from './tts-secrets.ts'
import {createVoiceProfileStore} from './tts-profiles.ts'
import {createTtsRouter} from './tts-router.ts'
import {createPreviewClipStore, registerAudioRoutes} from './audio-routes.ts'
import type {AzureTtsClient} from './tts-azure.ts'
import {isDisplayReport} from '../../packages/game-sdk/index.ts'
import {validMix,defaultMix,scenes,type Mix,type Scene} from '../../games/warung-bakso/ambience.ts'
import {monitor} from './monitor.ts'
import {DEFAULT_TIKFINITY_PORT, isValidTikFinityPort} from './cli-args.ts'
import {createTikFinity,mapTikFinity,mapTikFinityViewerCount,type TikStatus} from '../../packages/connectors/tikfinity/index.ts'
import {DEFAULT_GAME_ID, defaultRegistry, type GameRegistry} from '../../games/registry.ts'
import {createDialogueStore} from '../../games/warung-bakso/dialogue-store.ts'
import {adaptPanjatDialogueStore, adaptWarungDialogueStore, registerDialogueRoutes} from './dialogue-routes.ts'
import {DatabaseSync} from 'node:sqlite'
import {createViewerStore} from '../../games/warung-bakso/viewer-store.ts'
import Fastify, {type FastifyInstance} from 'fastify'
import websocket from '@fastify/websocket'
import staticFiles from '@fastify/static'
import {dirname, join} from 'node:path'
import {createSession} from '../../packages/core/index.ts'
import {resolveAppRoot, resolveEngineVersion} from './runtime-paths.ts'
const ENGINE_VERSION: string = resolveEngineVersion(import.meta.url)
export type TunnelState = {
  status: 'off' | 'connecting' | 'ready' | 'error'
  url?: string
  error?: string
}
export type TunnelController = {
  status: () => TunnelState
  control: (action: 'start' | 'stop') => boolean
}
interface ServerOptions {
  report?:(line:string)=>void
  database?:string
  secretsDir?:string
  cacheDir?:string
  tikPort?:number
  token: string
  autoLocalAuth?: boolean
  clock?: boolean
  requestsPerSecond?: number
  gameId?: string
  initialMode?: 'simulator'|'tikfinity'
  autoStart?: boolean
  registry?: GameRegistry
  recordingsDir?: string
  logsDir?: string
  evalChat?: boolean
  ttsProvider?: TtsProvider
  azureClient?: AzureTtsClient
  tunnel?: TunnelController
  tunnelConfig?: TunnelConfigStore
  liveStudio?: LiveStudioController
  liveStudioGraceMs?: number
  localHttps?: boolean
  localHttpsBaseDir?: string
  userDataDir?: string
  localHttpsSetup?: () => Promise<LocalHttpsSetupResult>
  dashboardDevReloadKey?: string
}
export function buildServer({
  report,
  database=':memory:',
  secretsDir,
  cacheDir,
  tikPort,
  token,
  autoLocalAuth = false,
  clock = true,
  requestsPerSecond = 100,
  gameId = DEFAULT_GAME_ID,
  initialMode = 'simulator',
  autoStart = false,
  registry = defaultRegistry,
  recordingsDir = join(resolveAppRoot(import.meta.url), 'recordings'),
  logsDir = join(resolveAppRoot(import.meta.url), 'logs'),
  evalChat = process.env.LIVEPLAY_EVAL_CHAT === '1',
  ttsProvider = createEdgeTtsProvider(),
  azureClient,
  tunnel = {status: () => ({status: 'off'}), control: () => false},
  tunnelConfig,
  liveStudio = createLiveStudioController(),
  liveStudioGraceMs = 5000,
  dashboardDevReloadKey,
  localHttps,
  localHttpsBaseDir,
  userDataDir,
  localHttpsSetup
}: ServerOptions) {
  if (!token.trim()) throw new Error('Operator token required')
  let currentToken = token
  const initialEntry = registry.getGame(gameId)
  if (!initialEntry) throw new Error('Unknown gameId: ' + gameId)
  const bundleNameFor = (id: string) => id === DEFAULT_GAME_ID ? 'game' : `game-${id}`
  const repoRoot = resolveAppRoot(import.meta.url)
  const shouldAutoHttps = localHttps ?? database !== ':memory:'
  const appDataDir = userDataDir ?? (database !== ':memory:' ? dirname(database) : undefined)
  const httpsCfg = !shouldAutoHttps
    ? {enabled: false, certPath: '', keyPath: ''}
    : resolveLocalHttps(localHttpsBaseDir ?? repoRoot, process.env, appDataDir)
  const app = (httpsCfg.enabled && httpsCfg.key && httpsCfg.cert
    ? Fastify({bodyLimit: 8192, https: {key: httpsCfg.key, cert: httpsCfg.cert}})
    : Fastify({bodyLimit: 8192})) as unknown as FastifyInstance
  if (httpsCfg.enabled) report?.('[HTTPS] Sertifikat lokal aktif (wss:// & https://127.0.0.1)')
  else if (httpsCfg.reason && localHttps !== false) report?.('[HTTPS] ' + httpsCfg.reason)
  // Local database also stores viewer history when evaluation is enabled.
  const db=new DatabaseSync(database)
  db.exec('CREATE TABLE IF NOT EXISTS presets(game TEXT PRIMARY KEY, config TEXT NOT NULL)')
  const dialogueStore=createDialogueStore(db)
  const viewerStore=createViewerStore(db)
  const viewerBridge=createViewerBridge(viewerStore,report)
  const voiceRuleEngine=createVoiceRuleEngine(db)
  voiceRuleEngine.ensureGameSeeded(initialEntry.gameId)
  const dailyCoins=createDailyCoinStore(db)
  const evalStore=createEvalStore(db)
  const runtimeDir = secretsDir ?? (database === ':memory:' ? repoRoot : dirname(database))
  const resolvedCacheDir = cacheDir ?? join(runtimeDir, 'cache', 'tts')
  const secretStore = createAzureSecretStore(runtimeDir)
  const voiceProfiles = createVoiceProfileStore(db, registry)
  const previewClips = createPreviewClipStore()
  const ttsRouter = createTtsRouter({
    db,
    cacheDir: resolvedCacheDir,
    secrets: secretStore,
    profiles: voiceProfiles,
    azureClient,
    edgeProvider: ttsProvider,
    report
  })
  const log=report ? monitor(report) : undefined
  app.decorate('printStatus',()=>log?.status())
  app.decorate('rotateToken',(next:string)=>{
    if (!next.trim()) throw new Error('Operator token required')
    currentToken = next
  })
  let reason:string|undefined
  let mode:'simulator'|'tikfinity'=initialMode
  let evalChatEnabled = evalChat
  let entry = initialEntry
  let presetKey = entry.gameId + '/v1'
  let audioKey = entry.gameId + '/audio-v1'
  let tikKey = entry.gameId + '/tikfinity-v1'
  let gameBundle = bundleNameFor(entry.gameId)
  let preset: unknown = entry.defaultPreset
  let mix: Mix = defaultMix
  const explicitTikPort = tikPort !== undefined
  function loadStoredTikPort(id: string): number {
    if (explicitTikPort) return tikPort!
    const row = db.prepare('SELECT config FROM presets WHERE game=?').get(id + '/tikfinity-v1')
    if (!row) return DEFAULT_TIKFINITY_PORT
    try {
      const parsed = JSON.parse(String(row.config)) as {port?: unknown}
      return isValidTikFinityPort(parsed?.port) ? parsed.port : DEFAULT_TIKFINITY_PORT
    } catch {
      return DEFAULT_TIKFINITY_PORT
    }
  }
  let currentTikPort = loadStoredTikPort(initialEntry.gameId)
  let chatEval = createChatEvaluator({gameId:entry.gameId,logsDir,enabled:evalChatEnabled})
  let lastV5Session='',lastV5Dialogue=0,lastV5Drama=0,lastV5Responded=0,lastV5Sample=-1
  type SpeechEvidence = {id:number;text:string;category:string;intent?:string;context?:string;
    selectedAt:number;shown?:boolean;playbackDisplay?:string;finished?:boolean}
  const recentSpeech=new Map<string,SpeechEvidence>()
  let game!: ReturnType<typeof createSession>
  let bridge!: ReturnType<typeof createTikFinity>
  function loadActiveGame(target: NonNullable<ReturnType<GameRegistry['getGame']>>) {
    entry = target
    presetKey = entry.gameId + '/v1'
    audioKey = entry.gameId + '/audio-v1'
    tikKey = entry.gameId + '/tikfinity-v1'
    gameBundle = bundleNameFor(entry.gameId)
    const row=db.prepare('SELECT config FROM presets WHERE game=?').get(presetKey)
    const config:unknown=row ? JSON.parse(String(row.config)) : entry.defaultPreset
    preset=entry.isPreset(config)?config:entry.defaultPreset
    const stored=db.prepare('SELECT config FROM presets WHERE game=?').get(audioKey)
    const audio:unknown=stored?JSON.parse(String(stored.config)):defaultMix
    mix=validMix(audio)?audio:defaultMix
    currentTikPort = loadStoredTikPort(entry.gameId)
    if (bridge) bridge.setPort(currentTikPort)
    log?.tikfinityPort(currentTikPort)
    chatEval=createChatEvaluator({gameId:entry.gameId,logsDir,enabled:evalChatEnabled})
    recentSpeech.clear()
    lastV5Session='';lastV5Dialogue=0;lastV5Drama=0;lastV5Responded=0;lastV5Sample=-1
    game=createSession({gameId:entry.gameId,create:()=>entry.create(preset,value=>{reason=value},mix,mode,dialogueStore,viewerStore)})
  }
  loadActiveGame(initialEntry)
  app.decorate('chatEval',{
    record:(input: Parameters<typeof chatEval.record>[0]) => chatEval.record(input),
    recordGift:(input: Parameters<typeof chatEval.recordGift>[0]) => chatEval.recordGift(input),
    recordInteraction:(input: Parameters<typeof chatEval.recordInteraction>[0]) => chatEval.recordInteraction(input),
    insights:() => chatEval.insights(),
    setLogging:(enabled: boolean) => { evalChatEnabled = enabled; chatEval.setLogging(enabled) }
  })
  if (autoStart) game.start()
  function dispatch(event:unknown,id:string){
    if(portal?.bufferIfTransitioning(event,id)) return 'accepted'
    reason=undefined
    const trackV5=entry.gameId===dialogueStore.gameId && Boolean((preset as {v5Dialogue?:boolean}).v5Dialogue)
    const before=entry.gameId===dialogueStore.gameId ? game.snapshot().state as {customers?:{id:string}[];director?:unknown}|null : null
    const result=game.dispatch(event,id)
    const outcome=reason??result
    const evType=(event as {type?:unknown})?.type
    const userId=(event as {user?:{id?:unknown}})?.user?.id
    const uid=typeof userId==='string'?userId:undefined
    const after=evType==='COMMENT' && result==='accepted' && uid ? game.snapshot().state as {customers?:{id:string}[]}|null : null
    const newOrder=Boolean(evType==='COMMENT' && uid && !before?.customers?.some(c=>c.id===uid) && after?.customers?.some(c=>c.id===uid))
    if((evalChatEnabled || (mode==='simulator' && evType==='FOLLOW')) && reason!=='blocked' &&
      (result==='accepted' || (evType==='COMMENT' && (result==='ignored'||result==='active'))) &&
      event && typeof event==='object'){
      const gCoinsRaw = evType==='GIFT' ? Number((event as {data?:{coins?:unknown}})?.data?.coins ?? 0) : 0
      const prevLastSeen = uid ? viewerStore.find(entry.gameId, mode, uid)?.lastSeen : undefined
      viewerBridge.recordEvent(entry.gameId, event, id, outcome, newOrder, Number.isFinite(gCoinsRaw) ? gCoinsRaw : 0)
      if(uid && result==='accepted' && evType!=='JOIN'){
        const prof=viewerStore.find(entry.gameId,mode,uid)
        const ruleHit=prof ? voiceRuleEngine.evaluate({
          gameId:entry.gameId,userId:uid,username:prof.username,visits:prof.visits,
          daysSinceLastVisit:prevLastSeen!==undefined ? Math.floor((Date.now()-prevLastSeen)/86_400_000) : 0,
          reputationStatus:prof.reputationStatus,trollCount:prof.trollCount
        }) : null
        if(ruleHit){
          const ttsEnabled=Boolean((preset as {tts?:boolean}).tts)
          if(ttsEnabled) serverTts.enqueue(ruleHit.text,'chef')
          report?.(`[VoiceRule] ${ruleHit.ruleCode}: ${ruleHit.text}${ttsEnabled?'':' | TTS mati; aktifkan Suara Ucapan (TTS) di tab Audio & Cuaca.'}`)
        }
      }
    }
    if(result==='accepted' && trackV5 && before?.director){
      if(uid) chatEval.recordV5({kind:evType==='GIFT'?'gift':newOrder?'order':'active',userId:uid})
    }
    const activeSid=game.snapshot().sessionId
    if(evType==='COMMENT'){
      log?.comment(outcome)
      const msg=(event as {data?:{message?:unknown}})?.data?.message
      if(typeof msg==='string') chatEval.record({sessionId:activeSid,mode,outcome,text:msg})
      evalStore.recordChat(activeSid,entry.gameId,mode,uid,outcome)
      panjatMcQa.onComment(entry.gameId,event)
    } else {
      log?.event(event,outcome)
      if(evType==='GIFT'){
        const ev=(event as {id?:unknown;source?:unknown;data?:{giftId?:unknown;giftName?:unknown;count?:unknown;coins?:unknown}})
        const d=ev?.data
        const gId=typeof d?.giftId==='string'?d.giftId:''
        const gName=typeof d?.giftName==='string'?d.giftName:undefined
        const gCount=typeof d?.count==='number' && Number.isFinite(d.count) ? Math.max(1, Math.floor(d.count)) : 1
        const gCoins=typeof d?.coins==='number' && Number.isFinite(d.coins) ? d.coins : undefined
        if (result==='accepted') {
          const resolved=resolveTikTokGift(gId, gName, gCoins)
          const src=ev?.source==='tikfinity'?'tikfinity':'simulator'
          const evId=typeof ev?.id==='string' && ev.id ? ev.id : `${Date.now()}-${Math.random().toString(36).slice(2,8)}`
          dailyCoins.record({
            gameId: entry.gameId,
            source: src,
            eventId: evId,
            coins: resolved.coins * gCount,
            verified: src==='tikfinity' && gCoins!==undefined,
            count: gCount,
            giftName: gName?.trim() || resolved.name
          })
          evalStore.recordInteraction(activeSid,entry.gameId,mode,uid,'GIFT',gCount)
          portal?.onGift(resolved,gCount,entry.gameId,{id:uid??'',username:String((event as {user?:{username?:unknown}})?.user?.username??'Penonton')})
        }
        chatEval.recordGift({sessionId:activeSid,mode,outcome,giftId:gId||undefined,giftName:gName,count:typeof d?.count==='number'?d.count:undefined,coins:gCoins})
      } else if(evType==='LIKE' || evType==='FOLLOW' || evType==='SHARE' || evType==='JOIN'){
        const countRaw=(event as {data?:{count?:unknown}})?.data?.count
        const cNum=evType==='LIKE' && typeof countRaw==='number' ? countRaw : 1
        chatEval.recordInteraction({sessionId:activeSid,mode,type:evType,outcome,count:cNum})
        evalStore.recordInteraction(activeSid,entry.gameId,mode,uid,evType,cNum)
      }
    }
    if(result==='accepted' || result==='active') broadcast()
    return result
  }
  let connection:TikStatus='stopped'
  let tikfinityDiagnostics={framesReceived:0,eventsMapped:0,lastFrameAt:null as number|null,lastEventAt:null as number|null,
    viewerCount:null as number|null,lastViewerAt:null as number|null,
    totalLikeCount:null as number|null,lastLikeAt:null as number|null,
    lastInvalidFrame:null as {at:number;detail:string}|null}
  const viewerWatchdog = createViewerWatchdog()
  function recordViewerSample(count: number) {
    tikfinityDiagnostics={...tikfinityDiagnostics,viewerCount:count,lastViewerAt:Date.now()}
    viewerWatchdog.recordViewerCount(count)
  }
  bridge=createTikFinity({
    port:currentTikPort,
    onFrame:(chat,error)=>{
      const at=Date.now()
      tikfinityDiagnostics={...tikfinityDiagnostics,framesReceived:tikfinityDiagnostics.framesReceived+1,lastFrameAt:at,
        ...(error?{lastInvalidFrame:{at,detail:error}}:{})}
      log?.frame(chat,error)
    },
    onViewerCount:recordViewerSample,
    onTotalLikeCount:count=>{
      tikfinityDiagnostics={...tikfinityDiagnostics,totalLikeCount:count,lastLikeAt:Date.now()}
      evalStore.recordRoomLikes(game.snapshot().sessionId,entry.gameId,mode,count)
    },
    onStatus:status=>{connection=status;log?.connection(status)},
    onEvent:event=>{
      tikfinityDiagnostics={...tikfinityDiagnostics,eventsMapped:tikfinityDiagnostics.eventsMapped+1,lastEventAt:Date.now()}
      if(mode==='tikfinity') dispatch(event,game.snapshot().sessionId)
    }
  })
  log?.tikfinityPort(currentTikPort)
  const displays=displayRegistry()
  const displayDiag=createDisplayDiagnostics()
  let displayExpires=0
  let displayRequests=0
  let expires = 0
  let requests = 0
  let nextAccessHint=0
  let accessReported=false
  const localHttpsController=createLocalHttpsSetupController({enabled:httpsCfg.enabled,configured:shouldAutoHttps,setup:localHttpsSetup,reason:httpsCfg.reason})
  const registeredBundles = new Set<string>(['game'])
  const overlayPaths=new Set(['/game','/game.html','/game.js','/game.css','/warung.mp3','/angin.mp3','/hujan.mp3','/ws'])
  for (const g of registry.listGames()) {
    const b = bundleNameFor(g.gameId)
    registeredBundles.add(b)
    overlayPaths.add('/game/' + g.gameId)
    overlayPaths.add('/' + b + '.js')
    overlayPaths.add('/' + b + '.css')
  }
  const isTtsClipPath=(p:string)=>/^\/tts\/[a-f0-9-]{36}\.mp3$/i.test(p)
  app.addHook('onRequest',async (req, reply) => {
    const {origin, host, authorization} = req.headers
    const port = req.raw.socket.localPort
    const path = req.url.split('?')[0]
    if((path==='/api/recording' || path==='/api/local-https/setup' || path.startsWith('/api/live-studio/') || path.startsWith('/api/live-cycle/') || path.startsWith('/api/portal/') || path==='/api/game/switch' || path.startsWith('/api/audio/') || path==='/api/tunnel/config' || path==='/api/viewer/quota/reset' || path.startsWith('/api/database/') || path.startsWith('/api/panjat/mc-qa') || path.startsWith('/api/gemini-setup/')) && (req.headers['x-forwarded-proto'] || req.headers['cf-connecting-ip'])){
      return reply.code(403).send({result:'forbidden'})
    }
    const localHost = host === '127.0.0.1:'+port || host === 'localhost:'+port
    const tunnelOverlay = !!host && req.headers['x-forwarded-proto'] === 'https' &&
      (req.method === 'GET' && (overlayPaths.has(path) || isTtsClipPath(path)) || (req.method === 'POST' && path === '/api/display'))
    if ((!localHost && !tunnelOverlay)
      || (origin !== undefined && !isAllowedLocalOrigin(origin, host, httpsCfg.enabled) && !(tunnelOverlay && origin === 'https://'+host))) {
      if (req.method === 'POST' && path === '/api/display') {
        const reason = !host ? 'host' : (!localHost && req.headers['x-forwarded-proto'] !== 'https') ? 'proto' : 'origin'
        displayDiag.rejected(403, reason)
      }
      return reply.code(403).send({result:'forbidden'})
    }
    reply.header('Cache-Control','no-store')
    reply.header('X-Content-Type-Options','nosniff')
    if (req.method !== 'POST') return
    const now = performance.now()
    if(req.routeOptions.url==='/api/display'){
      if(!origin) { displayDiag.rejected(403,'origin'); return reply.code(403).send({result:'forbidden'}) }
      if(now>=displayExpires){
        displayExpires=now+1000
        displayRequests=0
      }
      if(++displayRequests>32) { displayDiag.rejected(429,'limited'); return reply.code(429).send({result:'limited'}) }
      if(req.headers['content-type']?.split(';')[0].trim().toLowerCase()!=='application/json'){
        displayDiag.rejected(415,'content-type')
        return reply.code(415).send({result:'invalid'})
      }
      return
    }
    if(req.routeOptions.url==='/api/auth/sync'){
      const secFetchSite = req.headers['sec-fetch-site']
      if (
        !autoLocalAuth ||
        !localHost ||
        req.headers['x-forwarded-proto'] ||
        !origin ||
        !isAllowedLocalOrigin(origin, host, httpsCfg.enabled) ||
        secFetchSite !== 'same-origin'
      ) {
        return reply.code(403).send({result:'forbidden'})
      }
      if (now >= expires) {
        expires = now + 1000
        requests = 0
      }
      if (++requests > requestsPerSecond) return reply.code(429).send({result:'limited'})
      return
    }
    if (dashboardDevReloadKey && path === '/api/dev/dashboard-reload') return
    if (authorization !== 'Bearer '+currentToken) {
      if(req.url==='/api/operator' && now>=nextAccessHint){
        report?.('[Operator] Tautan ditolak. Ketik link lalu tekan Enter.')
        nextAccessHint=now+60000
        accessReported=false
      }
      return reply.code(401).send({result:'unauthorized'})
    }
    if (now >= expires) {
      expires = now + 1000
      requests = 0
    }
    if (++requests > requestsPerSecond) return reply.code(429).send({result:'limited'})
  })
  app.setErrorHandler((error,req,reply)=>{
    const status = (error as {statusCode?:number}).statusCode ?? 500
    reply.code(status).send({result:status < 500 ? 'invalid' : 'error'})
  })
  app.addContentTypeParser('video/webm',{parseAs:'buffer',bodyLimit:MAX_RECORDING_BYTES},(_req,body,done)=>{
    done(null,body)
  })
  app.register(staticFiles, {
    root:join(repoRoot, 'dist'),
    serve:false
  })
  if (dashboardDevReloadKey) registerDashboardDevReload(app, dashboardDevReloadKey)
  const audioRoot=join(repoRoot, 'assets', 'ambience')
  for(const scene of scenes){
    app.get('/'+scene+'.mp3',async(req,reply)=>reply.sendFile(scene+'.mp3',audioRoot))
  }
  app.get<{Params:{file:string}}>('/tts/:file',async(req,reply)=>{
    const m=/^([a-f0-9-]{36})\.mp3$/i.exec(req.params.file)
    if(!m) return reply.code(404).send({result:'not_found'})
    const clip=serverTts.getClip(m[1]) ?? panjatTts.getClip(m[1]) ?? previewClips.get(m[1])
    if(!clip) return reply.code(404).send({result:'not_found'})
    reply.header('Content-Type','audio/mpeg')
    return reply.send(clip)
  })
  app.post('/api/ambience',async (req,reply)=>{
    if(!validMix(req.body)) return reply.code(400).send({result:'invalid'})
    db.prepare('INSERT OR REPLACE INTO presets VALUES(?,?)').run(audioKey,JSON.stringify(req.body))
    mix=req.body
    game.configure(mix)
    broadcast()
    return {result:'accepted'}
  })
  app.post<{Body:unknown}>('/api/live',async(req,reply)=>{
    if(!entry.isLiveRules(req.body)) return reply.code(400).send({result:'invalid'})
    if(game.snapshot().status==='destroyed') return reply.code(409).send({result:'busy'})
    if(entry.mergeLiveRules){
      preset=entry.mergeLiveRules(preset,req.body)
      db.prepare('INSERT OR REPLACE INTO presets VALUES(?,?)').run(presetKey,JSON.stringify(preset))
    }
    game.configure(req.body)
    broadcast()
    return {result:'accepted'}
  })
  app.post('/api/auth/sync',async ()=>({result:'accepted',token:currentToken}))
  app.post<{Body:{mode?:unknown}}>('/api/camera',async (req,reply)=>{
    const m=req.body?.mode
    if(m!=='default' && m!=='iso' && m!=='closeup' && m!=='orbit') return reply.code(400).send({result:'invalid'})
    cameraMode=m
    sendWs(withServerMeta(game.snapshot()))
    report?.('[Kamera] Mode '+m)
    return {result:'accepted',cameraMode}
  })
  app.get('/health',async ()=>({result:'ok'}))
  app.get('/',async (req,reply)=>reply.redirect('/dashboard'))
  app.get('/dashboard',async (_req,reply)=>reply.sendFile('dashboard.html'))
  app.get('/favicon.ico',async (_req,reply)=>reply.sendFile('favicon.ico'))
  app.get('/dashboard.js',async (_req,reply)=>reply.sendFile('dashboard.js'))
  app.get('/dashboard.css',async (_req,reply)=>reply.sendFile('dashboard.css'))
  app.get('/game',async (_req,reply)=>{reply.header('Cache-Control','no-store');return reply.sendFile(gameBundle+'.html',{cacheControl:false})})
  app.get('/game.html',async (_req,reply)=>{reply.header('Cache-Control','no-store');return reply.sendFile(gameBundle+'.html',{cacheControl:false})})
  for (const b of registeredBundles) {
    app.get('/'+b+'.js',async (_req,reply)=>reply.sendFile(b+'.js'))
    app.get('/'+b+'.css',async (_req,reply)=>reply.sendFile(b+'.css'))
  }
  app.get<{Params:{gameId:string}}>('/game/:gameId',async (req,reply)=>{
    if(req.params.gameId!==entry.gameId) return reply.code(404).send({result:'not_found'})
    return reply.sendFile(gameBundle+'.html')
  })
  let cameraMode: 'default'|'iso'|'closeup'|'orbit' = 'default'
  const withServerMeta = <T extends object>(snap:T)=>({...snap,cameraMode,...(portal?.snapshot()?{portal:portal.snapshot()}:{})})
  app.register(websocket,{options:{maxPayload:1024}})
  app.register(async routes=>{
    routes.get('/ws',{websocket:true},socket=>{
      log?.viewer(true)
      socket.once('close',()=>log?.viewer(false))
      socket.on('message',()=>socket.close(1008,'Read only'))
      socket.send(JSON.stringify(withServerMeta(game.snapshot())))
    })
  })
  let lastSound=''
  let lastAnimKey=''
  function resolveAnimId(snap: ReturnType<typeof game.snapshot>): string {
    const st = snap.state as {
      giftScene?: {key:string;kind:string;eventId?:string}
      activeGift?: {key:string;eventId?:string}
      crownCoup?: {eventId:string}
      fever?: {active:boolean}
      drama?: {id:number;kind:string}
      challenge?: {label:string;status:string}
      chef?: {phase:string}
      runState?: string
    } | null
    if (st?.giftScene?.key) return `gift:${st.giftScene.key}`
    if (st?.activeGift?.key) return `gift:${st.activeGift.key}`
    if (st?.crownCoup?.eventId) return `crown_coup:${st.crownCoup.eventId}`
    if (st?.drama?.kind) return `drama:${st.drama.kind}#${st.drama.id}`
    if (st?.fever?.active) return 'fever:2x'
    if (st?.challenge?.status === 'active' || st?.challenge?.status === 'won') return `challenge:${st.challenge.status}`
    if (st?.runState) return `panjat:${st.runState.toLowerCase()}`
    if (st?.chef?.phase && st.chef.phase !== 'idle') return `chef:${st.chef.phase}`
    return 'idle'
  }
  let autoKillTimer: ReturnType<typeof setTimeout> | undefined
  let autoKillSessionId = ''
  let lastLiveStudioResult: LiveStudioStopResult | undefined
  let liveCycle: ReturnType<typeof createLiveCycle> | undefined
  let portal: PortalSwitcher | undefined
  let cycleInternalControl = false
  function cancelAutoKill() {
    if (autoKillTimer) {
      clearTimeout(autoKillTimer)
      autoKillTimer = undefined
    }
  }
  function sendWs(payload:unknown) {
    const data = JSON.stringify(payload)
    for (const client of app.websocketServer.clients) {
      if (client.bufferedAmount > 1024*1024) client.terminate()
      else if (client.readyState === client.OPEN) client.send(data)
    }
  }
  const emitTtsClip = (ttsClip:TtsClip)=>{
    const current=game.snapshot()
    if(current.status!=='running') return
    const reminder=(current.state as {reminder?:{id:string;text:string}}|null)?.reminder
    if(ttsClip.reminderKey && (!reminder || ttsClip.reminderKey!==reminder.id+'|'+reminder.text)) return
    if(ttsClip.utteranceId && !ttsClip.utteranceId.startsWith(current.sessionId+'-')) return
    const meta = ttsClip.utteranceId ? recentSpeech.get(ttsClip.utteranceId) : undefined
    const clipCategory = meta?.category ?? (ttsClip as TtsClip & {category?: string}).category
    if(ttsClip.text && ttsClip.role==='chef'){
      if(meta && meta.category!=='SOFT_CTA') game.acknowledgeDialogue(meta.id)
      chatEval.recordSpeech({sessionId:current.sessionId,stage:'clip_ready',mode,role:'chef',text:ttsClip.text,utteranceId:ttsClip.utteranceId,
        category:clipCategory,intent:meta?.intent,context:meta?.context})
      evalStore.recordSpeech(current.sessionId,entry.gameId,mode,clipCategory)
    }
    const activeGames=displays.read(performance.now())
      .filter(d=>d.kind==='game' && (d.status==='healthy' || d.status==='waiting'))
    let ownerDisplayId:string|undefined
    if(activeGames.length>=2){
      activeGames.sort((a,b)=>(a.status==='healthy'?0:1)-(b.status==='healthy'?0:1) || a.ageMs-b.ageMs)
      ownerDisplayId=activeGames[0].displayId
    }
    const animTag = ` | anim=${resolveAnimId(current)}`
    const roleLabel = entry.gameId === 'panjat-pinang'
      ? (ttsClip.role === 'chef' ? 'MC 17-an' : 'Warga')
      : (ttsClip.role === 'chef' ? 'Koki' : 'Pelanggan')
    const shortUid = ttsClip.utteranceId?.startsWith(current.sessionId + '-')
      ? ttsClip.utteranceId.slice(current.sessionId.length + 1)
      : ttsClip.utteranceId
    const dbTag = clipCategory
      ? ` | ${clipCategory}${meta?.intent ? ':' + meta.intent : ''}${animTag}${shortUid ? ' | ' + shortUid : ''}`
      : shortUid ? `${animTag} | ${shortUid}` : animTag
    report?.(ttsClip.engine==='browser'?'[TTS] Ucapan browser dikirim ('+roleLabel+')'+dbTag:'[TTS] Klip neural siap ('+roleLabel+', 48kHz)'+dbTag)
    sendWs({...withServerMeta(current),ttsClip:ownerDisplayId?{...ttsClip,ownerDisplayId}:ttsClip})
  }
  const serverTts=createServerTts(ttsRouter,{onClip:emitTtsClip,onError:(error,_text,role)=>report?.(`[TTS] Sintesis ${role} gagal: ${error.message}`)})
  const panjatDialogueStore=createPanjatDialogueStore(db)
  const panjatTts=createPanjatServerTts(ttsRouter,{onClip:emitTtsClip,dialogueStore:panjatDialogueStore})
  const geminiSetup=registerGeminiSetupRoutes({app,userDataDir:appDataDir,repoRoot,report})
  const panjatMcQa=createPanjatMcQaBridge({app,db,synthesizeQaClip:panjatTts.synthesizeQaClip,emitTtsClip,report,getTtsEngine:()=>String((preset as {ttsEngine?:unknown})?.ttsEngine??'neural-edge'),onAutoResumeBreak:id=>{if(entry.gameId==='panjat-pinang'&&game.hostAction?.(`pp-resume-${id}`,`mcqa-${id}`,game.snapshot().sessionId)==='accepted')broadcast()},onTriggerReadyQaBreak:()=>{if(entry.gameId==='panjat-pinang'&&game.hostAction?.('pp-trigger-ready-qa',`mcqa-auto-${Date.now()}`,game.snapshot().sessionId)==='accepted')broadcast()},onReactiveAutoHeal:()=>geminiSetup.triggerHeadlessSync(),onIdleFallback:()=>panjatTts.emitLocalEntertain()})
  function activeServerTtsEngine(): ServerTtsEngine {
    const raw = (preset as {ttsEngine?: unknown})?.ttsEngine
    return raw === 'azure-tts' ? 'azure-tts' : 'neural-edge'
  }
  registerAudioRoutes({
    app,
    secrets: secretStore,
    profiles: voiceProfiles,
    ttsRouter,
    previewClips,
    getActiveGameId: () => entry.gameId,
    getActiveTtsEngine: activeServerTtsEngine,
    onAzureKeyDeleted: () => {
      if ((preset as {ttsEngine?: unknown})?.ttsEngine === 'azure-tts') {
        const nextPreset = {...(preset as Record<string, unknown>), ttsEngine: 'neural-edge'}
        if (entry.isPreset(nextPreset)) {
          preset = nextPreset
          db.prepare('INSERT OR REPLACE INTO presets VALUES(?,?)').run(presetKey, JSON.stringify(preset))
        }
        const livePatch = {ttsEngine: 'neural-edge'}
        if (entry.isLiveRules(livePatch)) game.configure(livePatch)
        broadcast()
      }
    },
    report
  })
  function broadcast() {
    const snapshot = game.snapshot()
    if(snapshot.gameId===dialogueStore.gameId){
      if(lastV5Session!==snapshot.sessionId){recentSpeech.clear();lastV5Session=snapshot.sessionId;lastV5Dialogue=0;lastV5Drama=0;lastV5Responded=0;lastV5Sample=-1}
      const v5=snapshot.state as {dialogue?:{id:number;text:string;category:string;eventId?:string;ctaIntent?:'gift'|'follow'|'free';ctaContext?:'hype'|'interaction'|'periodic'};director?:{overload:number};dramaStats?:{ended:number;responded:number};liveSession?:{elapsedSec:number}}|null
      if(v5?.dialogue && v5.dialogue.id>lastV5Dialogue){
        lastV5Dialogue=v5.dialogue.id
        chatEval.recordV5({kind:'dialogue',text:v5.dialogue.text})
        const {text,category,ctaIntent,ctaContext}=v5.dialogue
        const utteranceId=snapshot.sessionId+'-'+v5.dialogue.id
        recentSpeech.set(utteranceId,{id:v5.dialogue.id,text,category,intent:ctaIntent,context:ctaContext,selectedAt:performance.now()})
        if(recentSpeech.size>128) recentSpeech.delete(recentSpeech.keys().next().value!)
        chatEval.recordSpeech({sessionId:snapshot.sessionId,stage:'selected',mode,role:'chef',text,category,utteranceId,intent:ctaIntent,context:ctaContext})
        if(evalChatEnabled && category==='SOFT_CTA' && ctaIntent && ctaContext && !v5.dialogue.eventId){
          try {viewerStore.recordAutomaticCta(entry.gameId,mode,utteranceId,ctaIntent,ctaContext,text)}
          catch {report?.('[Viewer] Penyimpanan ajakan otomatis gagal.')}
        }
        if(evalChatEnabled && v5.dialogue.eventId){
          try {viewerStore.recordSpeechForEvent(entry.gameId,mode,v5.dialogue.eventId,'selected',v5.dialogue.text,v5.dialogue.category)}
          catch {report?.('[Viewer] Penyimpanan ucapan terkait penonton gagal.')}
        }
      }
      if(v5?.dramaStats && v5.dramaStats.ended>lastV5Drama){
        chatEval.recordV5({kind:'drama-end',responded:v5.dramaStats.responded>lastV5Responded})
        lastV5Drama=v5.dramaStats.ended
        lastV5Responded=v5.dramaStats.responded
      }
      const minute=Math.floor((v5?.liveSession?.elapsedSec??0)/60)
      if(v5?.director && minute>lastV5Sample){lastV5Sample=minute;chatEval.recordV5({kind:'overload',overload:v5.director.overload})}
    }
    const state = snapshot.state as {
      ambience?:Mix & {scene:Scene}
      customers?:Parameters<NonNullable<typeof log>['activity']>[0]
      liveSession?:{phase:'open'|'closing'|'closed'}
    } | null
    const sound=state?.ambience
    if(sound && report){
      const text=snapshot.status==='running' && sound.mode!=='off' && sound.volume>0
        ? sound.scene+' | volume '+sound.volume+'% | mode '+sound.mode : 'senyap'
      if(lastSound!==text) report('[Suasana] '+text)
      lastSound=text
    }
    if (snapshot.status === 'running') {
      const animId = resolveAnimId(snapshot)
      const isActionAnim = animId !== 'idle' && !animId.startsWith('chef:')
      if (isActionAnim && animId !== lastAnimKey) {
        lastAnimKey = animId
        report?.(`[Animasi] ${animId} | cam=${cameraMode}`)
        chatEval.recordAnim({sessionId: snapshot.sessionId, mode, animId, cameraMode})
        evalStore.recordAnim(snapshot.sessionId, entry.gameId, mode)
      } else if (!isActionAnim && lastAnimKey) {
        lastAnimKey = ''
      }
    }
    if (
      state?.liveSession?.phase === 'closed' &&
      (preset as {autoKillLiveStudio?:boolean}).autoKillLiveStudio === true &&
      !liveCycle?.ownsSession(snapshot.sessionId) &&
      autoKillSessionId !== snapshot.sessionId
    ) {
      autoKillSessionId = snapshot.sessionId
      cancelAutoKill()
      const sid = snapshot.sessionId
      report?.(`[LIVE Studio] Sesi ${entry.title} selesai — mengakhiri siaran saja dalam ${Math.round(liveStudioGraceMs / 1000)} detik; aplikasi Studio tetap terbuka…`)
      autoKillTimer = setTimeout(() => {
        autoKillTimer = undefined
        if (game.snapshot().sessionId !== sid) return
        void Promise.resolve().then(() => liveStudio.endStream?.()).then(res => {
          if (!res) {
            report?.('[LIVE Studio] End LIVE saja tidak tersedia; Studio tidak disentuh.')
            return
          }
          lastLiveStudioResult = {
            ok: res.ok,
            status: res.ok ? 'stopped' : 'error',
            method: 'streamdeck-only',
            streamStatus: res.streamStatus,
            detail: res.detail
          }
          report?.('[LIVE Studio] ' + res.detail)
        }).catch(() => report?.('[LIVE Studio] End LIVE saja gagal; Studio tidak disentuh. Periksa status sebelum mencoba lagi.'))
      }, liveStudioGraceMs).unref()
    }
    if(state?.liveSession) liveCycle?.observe({
      status:snapshot.status,
      sessionId:snapshot.sessionId,
      livePhase:state.liveSession.phase
    })
    if (snapshot.gameId === 'panjat-pinang') {
      const ps = state as {heightM?: number; oilLevel?: number; queue?: unknown[]; totalWins?: number} | undefined
      log?.game?.('panjat-pinang')
      log?.panjatActivity?.({
        heightM: Number(ps?.heightM ?? 0),
        oilLevel: Number(ps?.oilLevel ?? 0),
        queueCount: Array.isArray(ps?.queue) ? ps.queue.length : 0,
        wins: Number(ps?.totalWins ?? 0)
      })
    } else {
      log?.game?.(snapshot.gameId)
      log?.activity(state?.customers??[])
    }
    sendWs(withServerMeta(snapshot))
    if (snapshot.gameId === 'panjat-pinang') {
      void panjatTts.inspect(snapshot as Parameters<typeof panjatTts.inspect>[0])
      panjatMcQa.onSnapshot(snapshot)
    } else {
      void serverTts.inspect(snapshot as Parameters<typeof serverTts.inspect>[0])
    }
  }

  function recordDelivery(utteranceId:string,evidence:SpeechEvidence,stage:'shown'|'playback_started'|'playback_finished'){
    if(stage!=='playback_finished') game.acknowledgeDialogue(evidence.id)
    if(!evalChatEnabled) return
    chatEval.recordSpeech({stage,mode,role:'chef',text:evidence.text,category:evidence.category,
      utteranceId,intent:evidence.intent,context:evidence.context})
    if(evidence.category==='SOFT_CTA'){
      try {
        if(stage==='shown') viewerStore.markAutomaticCtaShown(entry.gameId,mode,utteranceId)
        else viewerStore.recordAutomaticCtaPlayback(entry.gameId,mode,utteranceId,stage)
      } catch {report?.('[Viewer] Penyimpanan bukti ucapan gagal.')}
    }
  }

  app.post('/api/display',{bodyLimit:1024},async (req,reply)=>{
    if(!isDisplayReport(req.body)) { displayDiag.rejected(400,'invalid'); return reply.code(400).send({result:'invalid'}) }
    const {sessionId,status}=game.snapshot()
    const body=req.body
    const now=performance.now()
    if(body.sessionId!==sessionId) { displayDiag.rejected(409,'stale'); return reply.code(409).send({result:'stale'}) }
    if(!displays.record(body,now)) { displayDiag.rejected(429,'limited'); return reply.code(429).send({result:'limited'}) }
    displayDiag.accepted()
    if(body.kind!=='game') displayDiag.dropped('preview')
    else if(!body.connected) displayDiag.dropped('disconnected')
    else if(body.hidden) displayDiag.dropped('hidden')
    if(entry.gameId===dialogueStore.gameId && status==='running' && body.kind==='game' && body.connected){
      if(!body.hidden && body.frames>0 && body.shownDialogueId!==undefined){
        const utteranceId=sessionId+'-'+body.shownDialogueId
        const evidence=recentSpeech.get(utteranceId)
        if(evidence && !evidence.shown && now-evidence.selectedAt<=25000){
          evidence.shown=true
          recordDelivery(utteranceId,evidence,'shown')
        } else if(evidence && !evidence.shown && now-evidence.selectedAt>25000){
          displayDiag.dropped('stale')
        }
      }
      for(const item of body.playback??[]){
        const {utteranceId,stage}=item
        if(!utteranceId.startsWith(sessionId+'-')) continue
        const evidence=recentSpeech.get(utteranceId)
        if(!evidence || now-evidence.selectedAt>60000) continue
        if(stage==='playback_failed'){
          if(!evidence.finished && (!evidence.playbackDisplay || evidence.playbackDisplay===body.displayId)){
            evidence.finished=true
            chatEval.recordSpeech({sessionId,stage:'playback_failed',mode,role:'chef',text:evidence.text,category:evidence.category,
              utteranceId,intent:evidence.intent,context:evidence.context,reason:item.reason})
            report?.(`[TTS] Pemutaran gagal | ${item.reason} | ${utteranceId}`)
          }
        } else if(stage==='playback_started' && !evidence.playbackDisplay){
          evidence.playbackDisplay=body.displayId
          recordDelivery(utteranceId,evidence,stage)
        } else if(stage==='playback_finished' && evidence.playbackDisplay===body.displayId && !evidence.finished){
          evidence.finished=true
          recordDelivery(utteranceId,evidence,stage)
        }
      }
    }
    return reply.code(204).send()
  })
  app.post<{Body:{sessionId?:unknown,requestId?:unknown,action?:unknown}}>('/api/host',async(req,reply)=>{
    const body=req.body
    const id=(value:unknown):value is string=>typeof value==='string' && /^[a-zA-Z0-9_-]{1,64}$/.test(value)
    if(!body || Object.keys(body).length!==3 || !id(body.sessionId) || !id(body.requestId) ||
       (body.action!=='cook' && body.action!=='clean' && body.action!=='clear-gifts' && !(typeof body.action==='string' && /^pp-(?:resume|extend)-\d+$|^pp-read-\d+-\d+$/.test(body.action)))) return reply.code(400).send({result:'invalid'})
    const result=game.hostAction(body.action,body.requestId,body.sessionId)
    if(result!=='accepted') return reply.code(409).send({result})
    report?.(String(body.action).startsWith('pp-') ? '[Panjat] Kontrol sesi istirahat diterapkan' : body.action==='clear-gifts' ? '[Gift] Antrean gift dihentikan operator' : '[Koki] '+(body.action==='cook'?'Mulai memasak':'Membersihkan meja'))
    broadcast()
    return {result}
  })
  app.post('/api/operator',async ()=>{
    if(!accessReported) report?.('[Operator] Akses dashboard aktif')
    accessReported=true
    return {
      result:'accepted',
      engineVersion:ENGINE_VERSION,
      gameId:entry.gameId,
      gameTitle:entry.title,
      ...(entry.version ? {gameVersion:entry.version} : {}),
      games:registry.listGames(),
      mode,
      connection,
      tikPort:currentTikPort,
      tikfinityDiagnostics,
      preset,
      sessionId:game.snapshot().sessionId,
      displays:displays.read(performance.now()),
      displayReports:displayDiag.read(),
      tunnel:tunnel.status(),
      localHttpsEnabled:httpsCfg.enabled,
      localHttps:localHttpsController.status(),
      linkMode:tunnelConfig?(tunnelConfig.publicStatus().source!=='none'?tunnelConfig.publicStatus().mode:(httpsCfg.enabled?'local-https':'quick')):(httpsCfg.enabled?'local-https':'quick'),
      dailyCoins:dailyCoins.todaySummary(mode),
      totalLikesRoom:tikfinityDiagnostics.totalLikeCount,
      cameraMode,
      ...(tunnelConfig?{tunnelConfig:tunnelConfig.publicStatus()}:{}),
      ttsAudio:ttsRouter.getStatus(entry.gameId),
      ...(lastLiveStudioResult ? {liveStudio: lastLiveStudioResult} : {})
    }
  })
  localHttpsController.register(app)
  registerDialogueRoutes(app, {
    db,
    stores: {
      'warung-bakso': adaptWarungDialogueStore(dialogueStore),
      'panjat-pinang': adaptPanjatDialogueStore(panjatDialogueStore)
    },
    getActiveGameId: () => entry.gameId
  })
  registerLiveRoutes(app, {
    getLiveCycle: () => liveCycle, liveStudio, getSessionSnapshot: () => game.snapshot(), cancelAutoKill,
    setLastResult: result => { lastLiveStudioResult = result }, db, report
  })
  registerDatabaseRoutes(app,db,registry,()=>game.snapshot().status!=='ready')
  app.post<{Body:{action?:unknown;mode?:unknown;url?:unknown;token?:unknown}}>('/api/tunnel/config',async(req,reply)=>{
    if(!tunnelConfig) return reply.code(404).send({result:'unavailable'})
    const action=req.body?.action
    if(action==='status' || !action) return {result:'accepted',tunnelConfig:tunnelConfig.publicStatus()}
    if(action==='clear') return {result:'accepted',tunnelConfig:tunnelConfig.clear()}
    if(action!=='save') return reply.code(400).send({result:'invalid'})
    try {
      const next=tunnelConfig.save({mode:req.body.mode,url:req.body.url,token:req.body.token} as SaveTunnelConfigInput)
      return {result:'accepted',tunnelConfig:next}
    } catch (error) {
      return reply.code(400).send({result:'invalid',error:error instanceof Error?error.message:'Konfigurasi tidak valid'})
    }
  })
  app.post<{Body:{action?:unknown}}>('/api/tunnel',async(req,reply)=>{
    const action=req.body?.action
    if(action!=='start' && action!=='stop') return reply.code(400).send({result:'invalid'})
    if(!tunnel.control(action)) return reply.code(409).send({result:'unavailable'})
    return {result:'accepted',tunnel:tunnel.status()}
  })
  app.post('/api/eval-chat',async()=>{
    return {result:'accepted',...chatEval.insights()}
  })
  function performGameSwitch(targetId: string): boolean {
    const nextEntry = registry.getGame(targetId); if (!nextEntry) return false
    if (nextEntry.gameId === entry.gameId) return true
    cancelAutoKill(); autoKillSessionId = ''; bridge.stop(); serverTts.reset(); panjatTts.reset(); displays.clear(); game.destroy()
    loadActiveGame(nextEntry); voiceRuleEngine.ensureGameSeeded(entry.gameId); log?.game?.(entry.gameId); log?.session('ready')
    report?.(`[Game] Beralih ke ${entry.title} (${entry.gameId}) | Sumber: ${mode}`)
    if (mode === 'tikfinity') bridge.start(); broadcast(); return true
  }
  portal = attachServerPortal(app, {
    db, getActiveGameId: () => entry.gameId, getGameTitle: id => registry.getGame(id)?.title, hasGame: id => registry.has(id),
    getLiveCyclePhase: () => liveCycle?.status().phase ?? 'idle', broadcast, report, replayEvent: dispatch,
    isAuthorized: req => req.headers.authorization === 'Bearer ' + currentToken,
    announce: text => { if ((preset as {tts?:boolean}).tts) serverTts.enqueue(text, 'chef'); report?.(`[Portal] TTS: ${text}`) },
    executeHotSwap: (req, summon) => {
      const next = registry.getGame(req.targetGameId); if (!next) return {ok: false}
      const prevE = entry, prevG = game
      try {
        cancelAutoKill(); autoKillSessionId = ''; serverTts.reset(); panjatTts.reset(); displays.clear()
        loadActiveGame(next); voiceRuleEngine.ensureGameSeeded(entry.gameId)
        const sw = liveCycle?.notifyHotSwap(entry.gameId, game.snapshot().sessionId)
        if (sw?.ok && sw.remainingMs) game.configure({sessionDurationSec: Math.ceil(sw.remainingMs / 1000)})
        game.start(); (game as {onSummon?:(c:typeof summon)=>void}).onSummon?.(summon)
        viewerWatchdog.rebindSession(game.snapshot().sessionId); prevG.destroy()
        log?.game?.(entry.gameId); log?.session('running'); return {ok: true, sessionId: game.snapshot().sessionId}
      } catch (e) { entry = prevE; game = prevG; throw e }
    }
  })
  app.post<{Body:{gameId?:unknown,force?:unknown}}>('/api/game/switch',async(req,reply)=>{
    if (liveCycle?.isActive()) return reply.code(409).send({result:'cycle_active',message:'Hentikan siklus LIVE terlebih dahulu sebelum mengganti game.'})
    const targetId = req.body?.gameId
    const force = req.body?.force === true
    if (typeof targetId !== 'string') return reply.code(400).send({result:'invalid'})
    const nextEntry = registry.getGame(targetId)
    if (!nextEntry) return reply.code(400).send({result:'invalid'})
    if (nextEntry.gameId === entry.gameId) return {result:'accepted', gameId:entry.gameId, gameTitle:entry.title, switched:false}
    if (game.snapshot().status === 'running' && !force) return reply.code(409).send({result:'busy', gameId:entry.gameId})
    performGameSwitch(nextEntry.gameId)
    return {result:'accepted', gameId:entry.gameId, gameTitle:entry.title, switched:true}
  })
  app.post<{Body:{mode?:string,tikPort?:unknown,preset?:unknown}}>('/api/config',async(req,reply)=>{
    if (liveCycle?.isActive()) return reply.code(409).send({result:'cycle_active',message:'Hentikan siklus LIVE terlebih dahulu sebelum mengubah sumber.'})
    const next=req.body
    if(!next || !entry.isPreset(next.preset) || (next.mode!=='simulator' && next.mode!=='tikfinity')){
      report?.(`[Config] Pengaturan ditolak untuk ${entry.gameId} (skema preset/mode tidak valid)`)
      return reply.code(400).send({result:'invalid'})
    }
    if(next.tikPort!==undefined && !isValidTikFinityPort(next.tikPort)){
      report?.(`[Config] Port TikFinity ditolak untuk ${entry.gameId} (gunakan angka 1024-65535)`)
      return reply.code(400).send({result:'invalid'})
    }
    const sessionStatus=game.snapshot().status
    if(sessionStatus!=='ready') return reply.code(409).send({result:'busy',message:`Sumber belum diubah: sesi masih ${sessionStatus}. Jeda atau reset sesi hingga Siap, lalu simpan sumber lagi.`})
    db.prepare('INSERT OR REPLACE INTO presets VALUES(?,?)').run(presetKey,JSON.stringify(next.preset))
    bridge.stop()
    tikfinityDiagnostics={framesReceived:0,eventsMapped:0,lastFrameAt:null,lastEventAt:null,viewerCount:null,lastViewerAt:null,totalLikeCount:null,lastLikeAt:null,lastInvalidFrame:null}
    if(next.tikPort!==undefined){
      currentTikPort=next.tikPort
      db.prepare('INSERT OR REPLACE INTO presets VALUES(?,?)').run(tikKey,JSON.stringify({port:currentTikPort}))
      bridge.setPort(currentTikPort)
      log?.tikfinityPort(currentTikPort)
    }
    preset=next.preset
    mode=next.mode
    game.reset()
    displays.clear()
    log?.source(mode==='tikfinity')
    log?.session('ready')
    if(mode==='tikfinity') bridge.start()
    broadcast()
    return {result:'accepted', tikPort:currentTikPort}
  })

  function controlSession(action:'start'|'pause'|'resume'|'reset'):boolean {
    if(liveCycle?.isActive() && !cycleInternalControl) return false
    if (!game[action]()) return false
    if(action==='start') {
      const rotated = voiceProfiles.onNewSessionStart(entry.gameId, ttsRouter.getCachedVoices(), activeServerTtsEngine())
      if (rotated) report?.(`[Audio] Profil suara sesi baru diacak otomatis (${entry.gameId})`)
    }
    if(action==='reset') { cancelAutoKill(); autoKillSessionId=''; displays.clear(); serverTts.reset(); panjatTts.reset(); chatEval.resetV5() }
    log?.session(game.snapshot().status)
    if (action==='reset' && mode==='tikfinity') { bridge.stop(); bridge.start() }
    broadcast()
    return true
  }
  app.decorate('controlSession',controlSession)

  liveCycle=createLiveCycle({
    getGame:()=>{
      const snapshot=game.snapshot()
      const state=snapshot.state as {liveSession?:{phase?:'open'|'closing'|'closed'}}|null
      return {status:snapshot.status,sessionId:snapshot.sessionId,livePhase:state?.liveSession?.phase,gameId:entry.gameId}
    },
    hasGame:id=>Boolean(registry.getGame(id)),
    switchGame:id=>performGameSwitch(id),
    resetGame:()=>{
      cycleInternalControl=true
      try{return controlSession('reset')}finally{cycleInternalControl=false}
    },
    configureGame:liveMinutes=>game.configure({sessionDurationSec:liveMinutes*60,autoKillLiveStudio:false}),
    startGame:()=>{
      cycleInternalControl=true
      try{return controlSession('start')}finally{cycleInternalControl=false}
    },
    getTunnel:()=>tunnel.status(),
    getLocalHttps:()=>({enabled:httpsCfg.enabled,url:httpsCfg.enabled?'https://127.0.0.1:'+((app.server.address() as {port?:number}|null)?.port??3210)+'/game.html':undefined}),
    getStreamStatus:async()=>{
      const current=await liveStudio.status?.()
      return {label:current?.available?current.label:'unknown'}
    },
    startLive:async()=>liveStudio.start?await liveStudio.start():{ok:false,detail:'Start LIVE tidak tersedia.'},
    endLive:async()=>liveStudio.endStream?await liveStudio.endStream():{ok:false,detail:'End LIVE saja tidak tersedia.'},
    onLiveStarted:(sessionId,_round,policy)=>{viewerWatchdog.configure(policy);viewerWatchdog.startSession(sessionId)},
    onLiveEnded:()=>{viewerWatchdog.stopSession()},
    getWatchdogStatus:()=>viewerWatchdog.status(),
    onChange:state=>report?.(`[Siklus LIVE] ${state.phase} — ${state.detail}`)
  })

  registerSessionApiRoutes(app, {
    controlSession, getGame: () => game, getMode: () => mode, getGameId: () => entry.gameId, dispatch,
    mapTikFinity, mapTikFinityViewerCount, onViewerCount: recordViewerSample, isWebmBuffer,
    saveEvaluationRecording, recordingsDir, broadcast, report, resetViewerQuota: () => viewerStore.resetSessionQuota(entry.gameId, mode)
  })
  const timer = clock ? setInterval(()=>{ if(game.tick(100)) broadcast() },100).unref() : undefined
  const watchdogTimer = clock ? startWatchdogLoop(viewerWatchdog, {
    getSnapshot: () => game.snapshot(), isCycleLive: () => liveCycle?.status().phase === 'live', getGameId: () => entry.gameId,
    synthesize: text => ttsRouter.synthesize(text, 'chef', AbortSignal.timeout(10000), {engine: activeServerTtsEngine(), gameId: entry.gameId}),
    storeClip: audio => previewClips.store(audio), emitClip: clip => emitTtsClip(clip), report,
    onEndSession: sid => { const cur = game.snapshot(); if (cur.sessionId === sid && cur.status === 'running') { liveCycle?.markLowViewerEnd(sid); game.hostAction('close-soon', 'wd-close-' + Date.now(), sid); broadcast() } }
  }) : undefined
  let summary:ReturnType<typeof setInterval>|undefined
  app.addHook('onListen',async()=>{
    if(mode==='tikfinity') bridge.start()
    if(!log) return
    log.source(mode==='tikfinity')
    log.session(game.snapshot().status)
    summary=setInterval(log.summary,15000).unref()
  })
  app.addHook('onClose',async ()=>{ portal?.dispose(); geminiSetup.stop(); panjatMcQa.stop(); liveCycle?.stop(); viewerWatchdog.stopSession(); cancelAutoKill(); clearInterval(summary); clearInterval(timer); clearInterval(watchdogTimer); bridge.stop(); displays.clear(); previewClips.clear(); serverTts.dispose(); panjatTts.dispose(); game.destroy(); db.close() })
  return app
}
