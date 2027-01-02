// Clones retain the same geometry and material until the entire renderer closes.
export function disposeAssets(assets: Iterable<{dispose():void}>) {
  for (const asset of new Set(assets)) asset.dispose()
}
