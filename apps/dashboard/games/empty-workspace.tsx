export function EmptyGameWorkspace({title, gameId}: {title: string; gameId: string}) {
  return (
    <section className="panel empty-game-panel">
      <div className="empty-game-badge">🧩 Slot Modular Multi-Game</div>
      <h2>{title}</h2>
      <p>
        Workspace untuk game ini sengaja dibiarkan <strong>kosong &amp; terpisah penuh</strong> dari{' '}
        <em>Warung Bakso Nusantara</em>, karena setiap game memiliki layout, tombol aksi, aturan Live,
        dan daftar gift sendiri.
      </p>
      <div className="empty-game-guide">
        <h3>Cara menambahkan game baru ke LivePlay:</h3>
        <ol>
          <li>Daftarkan logika &amp; katalog gift game baru pada <code>games/registry.ts</code> dengan <code>gameId</code> unik.</li>
          <li>Buat komponen workspace khusus di <code>apps/dashboard/games/&lt;gameId&gt;/workspace.tsx</code> (dapat memakai ulang <code>GiftSequencePanel</code>).</li>
          <li>Hubungkan <code>gameId</code> tersebut di <code>apps/dashboard/games/registry.tsx</code> — menu Dashboard akan otomatis menampilkan game baru tanpa mengganggu game lama.</li>
        </ol>
      </div>
      <p className="empty-game-meta">ID slot aktif: <code>{gameId}</code></p>
    </section>
  )
}
