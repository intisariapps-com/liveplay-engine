type ApiResponse = Pick<Response, 'ok' | 'status' | 'json'>
type ApiRequest = (path: string, body: unknown) => Promise<ApiResponse>

export async function setupLocalHttps(request: ApiRequest, refreshToken: () => Promise<boolean>, refreshOperator: () => Promise<void>) {
  try {
    let response = await request('local-https/setup', {})
    if (response.status === 401 && await refreshToken()) response = await request('local-https/setup', {})
    const body = await response.json().catch(() => ({})) as {state?: string; message?: string}
    if (response.ok) await refreshOperator()
    return {ok: response.ok, state: body.state, message: body.message ?? (response.ok ? 'Setup HTTPS selesai.' : 'Setup HTTPS gagal.')}
  } catch {
    return {ok: false, state: 'failed', message: 'Server lokal tidak merespons. Pastikan LivePlay masih berjalan lalu coba lagi.'}
  }
}
