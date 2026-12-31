const key = process.env.LIVEPLAY_DASHBOARD_DEV_RELOAD_KEY
if (key) {
  const events = new EventSource('/api/dev/dashboard-events?key=' + encodeURIComponent(key))
  events.addEventListener('reload', () => window.location.reload())
  window.addEventListener('pagehide', () => events.close(), {once: true})
}
