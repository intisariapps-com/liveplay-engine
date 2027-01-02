export type RawCookie = {
  name: string
  value: string
  domain?: string
  path?: string
  secure?: boolean
  httpOnly?: boolean
  expires?: number
}

export type FilteredCookie = {
  name: string
  value: string
  domain: string
  path: string
  secure: boolean
  httpOnly: boolean
  expires: number
}

export function isGeminiPageAuthenticated(domState: {hasAccountChip?: boolean; hasSignInBtn?: boolean} | null | undefined): boolean
export function filterGeminiCookies(rawCookies?: RawCookie[], nowSeconds?: number): FilteredCookie[]
export function hasRequiredGeminiCookies(cookies?: FilteredCookie[]): boolean
export function formatNetscapeCookieTxt(cookies?: FilteredCookie[], options?: {includeHttpOnlyPrefix?: boolean}): string
export function writeNetscapeCookiesAtomically(cookieDir: string, profileId: string, cookies: FilteredCookie[]): {fileName: string; finalPath: string}
