type OperatorTab = {
  location:Pick<Location,'pathname'|'hash'>
  history:Pick<History,'replaceState'>
  sessionStorage:Pick<Storage,'getItem'|'setItem'|'removeItem'>
}

export function operatorToken(tab:OperatorTab) {
  const incoming = new URLSearchParams(tab.location.hash.slice(1)).get('token')
  if (incoming !== null) tab.history.replaceState(null,'',tab.location.pathname)
  try {
    if (incoming === null) return tab.sessionStorage.getItem('operator')
    if (incoming) tab.sessionStorage.setItem('operator',incoming)
    else tab.sessionStorage.removeItem('operator')
  } catch {
    // Storage can be disabled. A fresh private URL still works until reload.
  }
  return incoming || null
}

export function resolveIssue(status:number) {
  if (status === 401) return 'expired'
  if (status === 403) return 'forbidden'
  return 'network'
}
