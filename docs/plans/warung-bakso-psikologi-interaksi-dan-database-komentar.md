# Blueprint Psikologi Interaksi, Database Komentar Segar & Rencana Evolusi Hiburan — Warung Bakso Nusantara (Usulan V5)

> **Status dokumen:** Rancangan riset & rencana implementasi bertahap (belum mengubah runtime `warung-bakso v4.2.1` / `engine v0.9.0-beta.7.10`).
> **Tujuan:** Menggeser Warung Bakso Nusantara dari game *transaksi mekanis* ("tap layar / ketik BAKSO → makan → poin") menjadi **panggung hiburan interaktif berbasis psikologi sosial, sanjungan personal, drama acak, dan sentuhan ego sehat** yang secara organik meningkatkan retensi, *follow*, dan *gift* sukarela penonton.

---

## 1. Diagnosis Kritis Kondisi Saat Ini (`warung-bakso v4.2.1`)

Berdasarkan audit langsung terhadap kode aktual (`games/warung-bakso/phrases.ts`, `games/warung-bakso/play.ts`, `games/warung-bakso/hype-tank.ts`, `apps/server/tts.ts`, `apps/renderer/hud.ts`, dan `packages/connectors/tikfinity/index.ts`), ditemukan **6 celah utama** mengapa interaksi terasa masih terlalu fokus ke aksi beli bakso & tap-tap:

| No | Area | Fakta Kode Aktual (`v4.2.1`) | Dampak Psikologis ke Penonton |
|---|---|---|---|
| 1 | **Ucapan Koki Saat Sepi (`CHEF_CALLS`)** | Hanya **6 kalimat** di `phrases.ts`, seluruhnya instruksional beli bakso (*"Ketik BAKSO!"*, *"Ketik BAKSO JUMBO!"*). **0 kalimat sanjungan**, **0 ajakan follow hangat**, **0 pancingan gift berbasis hiburan acak**. | Terasa seperti mesin otomatis / papan petunjuk, bukan tuan rumah yang menghibur. |
| 2 | **Variasi Terima Kasih (`follow/gift/like/sharePhrases`)** | Masing-masing hanya **10 kalimat** formal generik berurutan (`variant % 10`) dan `formatServeSpeech()` hanya punya **2 pola kalimat**. | Dalam 5–10 menit penonton langsung hafal pola kalimat → *perceived sincerity* (rasa diperhatikan secara tulus) jatuh drastis. |
| 3 | **Suara Pelanggan (`CUSTOMER_PRAISES`)** | Hanya **6 kalimat** yang memuji koki (*"Enak banget baksonya, Pak!"*), **tidak pernah memuji, menyapa, atau menyoraki penonton**. | Aset 2 suara Neural TTS (`Ardi` + `Gadis`) yang sudah ada belum dimanfaatkan untuk membangun *social proof* dan hiburan dua arah. |
| 4 | **Penonton Baru Masuk (`JOIN` / `member`)** | `packages/connectors/tikfinity/index.ts` baru memetakan `chat`, `follow`, `share`, `like`, `gift` — event `member` (`JOIN`) **belum dimanfaatkan**. | Kehilangan *golden 5 seconds* untuk menyapa dan memuji penonton baru sebelum mereka scroll pergi. |
| 5 | **Tidak Ada Kejutan / Event Acak Hiburan** | Selain cuaca otomatis dan antrean bakso, **tidak ada drama/tantangan acak** yang memunculkan alasan organik & lucu untuk *follow*, nge-*gift*, atau pamer gengsi. | Penonton pasif tidak punya momen *plot twist* atau pemicu impulsif untuk ikut meramaikan. |
| 6 | **HUD Tips (`IDLE_TIPS` & `pickCallHint`)** | Hanya 4 kartu tip teknis dan 4–5 hint perintah ketik; belum ada *storytelling*, *ego spark*, atau *micro-challenge* kolektif. | Fokus otak penonton terkunci pada "cara main" (*utilitarian*), bukan "seru-seruan & panggung status" (*hedonic & symbolic*). |

### Posisi Diferensiasi Warung Bakso vs Live Game Lain

| Dimensi | Live Game Umum (Kompetitor) | Warung Bakso `v4.2.1` (Sekarang) | Warung Bakso **Target V5 ("Panggung Hiburan & Ego")** |
|---|---|---|---|
| **Fokus Utama** | Spam tap-tap / adu angka koin kaku | Pesan bakso gratis + Tangki Hype V4.1 + 13 efek 3D | **Hiburan spontan + Sanjungan personal + Drama warung acak + Panggung ego** |
| **Gaya Ajakan Gift** | Mengemis / menagih target koin | Pasif (hanya menu gift & Hype bar) | **Organik & jenaka**: dipicu oleh kejadian acak, pujian ego, & momen sosial |
| **Kesegaran Kalimat** | 5–10 template diulang terus | 10 kalimat/event + 6 idle calls | **Database komentar + generator kombinatorial (ribuan variasi segar, anti-repeat LRU)** |
| **Interaksi Suara** | 1 suara robot / musik looping | 1 suara dominan (`chef`) + 6 pujian pasif (`customer`) | **Duet komedi 2 suara (`Koki Ardi` + `Warga Gadis`)** yang saling menimpali memuji penonton |
| **Psikologi Penonton** | Transaksional cepat bosan | Asyik main gratis, lemah pemicu gift | **Reciprocity → Liking → Ego Spotlight → Social Contagion** (siklus berkelanjutan) |

---

## 2. Landasan Riset Ilmiah & Psikologi Live Gifting

Rumus dan desain di dokumen ini disusun dari sintesis riset empiris live streaming, ekonomi perilaku (*behavioral economics*), dan kebijakan resmi TikTok LIVE:

1. **Social Exchange Theory & Parasocial Interaction (Zhang & Liu, 2024, *PLOS One*, N=325 pengguna TikTok)**
   - Niat memberi gift (*gift-giving intention*) dipengaruhi signifikan oleh:
     - **Self-Presentation / Citra Diri Penonton** ($\beta = 0.212, p = 0.003$) — keinginan tampil keren, dermawan, dan dipandang tinggi di hadapan penonton lain.
     - **Parasocial Interaction / Rasa Dekat** ($\beta = 0.209, p = 0.004$) — perasaan disapa langsung dan diperlakukan sebagai "orang dekat / langganan spesial".
     - **Keahlian & Nilai Hiburan** ($\beta = 0.209, p = 0.004$) — semakin menghibur dan hidup pertunjukannya, semakin rela penonton membalas.
     - **Daya Tarik Persona** ($\beta = 0.161, p = 0.021$).
2. **Social Presence, Verbal Intimacy & Efek Negatif *Information Overload* (Cao et al., 2022, *Frontiers in Psychology*)**
   - Tiga pendorong utama pergeseran dari **gift murah → gift lebih besar**:
     - *Verbal Intimacy* (sapaan akrab, panggilan gelar, pujian spesifik).
     - *Virtual Physical Intimacy* (reaksi visual/kamera/avatar langsung mengarah ke penonton).
     - *Immediate Interaction Anxiety* (kompetisi perhatian/takhta saat suasana sedang hangat).
   - **Temuan krusial (rem pengaman):** *Information Overload* (terlalu sering menagih gift, layar penuh teks menekan, atau suara nonstop tanpa jeda) **memoderasi secara negatif** — membuat penonton lelah, curiga, lalu *scroll* pergi.
   - **Fakta Pareto:** ~20% pemberi gift menyumbang mayoritas volume gift, dan mayoritas pengguna memulai dari gift paling murah (1–10 koin). Artinya, **menyanjung gift 1 koin secara berkesan adalah gerbang terpenting** (*foot-in-the-door*).
3. **Online Visibility & Self-Esteem (MDPI *Sustainability*, 2020; Studi PLS-SEM Indonesia N=392, 2026)**
   - Visibilitas publik atas aksi penonton (nama disebut lantang, gelar tampil di kepala avatar, seluruh warung bersorak) langsung menaikkan **self-esteem** (*ego boost*) dan memicu ikatan emosional (*emotional attachment*) yang menjembatani aksi hiburan → dukungan sukarela.
4. **Prinsip Persuasi Cialdini (*Liking*, *Reciprocity*, *Social Proof*, *Unity*, *Scarcity*)**
   - ***Liking & Flattery*:** Pujian yang terasa spesifik dan hangat (bukan klise kosong) menciptakan efek halo; orang jauh lebih senang memberi kepada pihak yang membuat mereka merasa hebat.
   - ***Reciprocity* (Timbal Balik):** Beri hiburan, tawa, dan sanjungan **lebih dulu tanpa syarat**. Penonton yang sudah merasa terhibur mengalami dorongan batin untuk "membalas budi" lewat Follow, Like, atau Gift.
   - ***Unity* (Identitas Kelompok):** Mengangkat penonton dari "orang asing" menjadi bagian suku (*"Warga Warung"*, *"Pasukan Pedas"*, *"Keluarga Besar Bakso Nusantara"*) mendorong *follow* organik.
   - ***Social Proof & Contagion*:** Ketika satu penonton dipuji heboh sampai seluruh warung bersorak, penonton lain melihat bukti nyata betapa serunya menjadi pusat perhatian (*vicarious reward*).
5. **Variable Ratio Reinforcement & Random Reward Mechanisms (Grabarczyk, 2018; PMC, 2026)**
   - Hadiah/kejadian yang 100% terprediksi cepat menurunkan dopamin. Kejutan acak (*random micro-events*, reaksi komedi bonus, pantun spontan) memperpanjang *average watch time* dan menjaga rasa penasaran ("Habis ini bakal kejadian lucu apa lagi ya?").
6. **Fogg Behavior Model ($B = M \cdot A \cdot P$) & Efek Zeigarnik**
   - Aksi terjadi hanya jika **Motivasi ($M$)** tinggi (ego/hiburan), **Kemudahan ($A$)** tinggi (mulai dari ketik 1 kata / tap / 1 mawar), dan **Pemicu ($P$)** muncul tepat waktu (saat emosi hangat atau progress tinggal sedikit — misal Hype 85% / misi 30 detik).

---

## 3. Rumus Psikologis Inti Warung Bakso: Model `S.A.N.J.U.N.G.`

Agar tidak sekadar teori di atas kertas, psikologi di atas diterjemahkan menjadi **Rumus Matematis & Mesin Skor Keputusan (*Interaction Director*)** yang dapat berjalan *real-time* di sisi server game (`games/warung-bakso/director.ts`).

### 3.1 Persamaan Konversi Hiburan → Aksi Penonton

Probabilitas seorang penonton beralih dari **pasif → aktif (Follow / Chat / Like / Gift)** pada momen $t$ dimodelkan sebagai:

$$P_{\text{aksi}}(t) = \sigma\!\left(\alpha \cdot \frac{\left(w_e E_{\text{ego}}(t) + w_h H_{\text{hibur}}(t) + w_r R_{\text{timbal}}(t)\right) \cdot K_{\text{kejutan}}(t) \cdot S_{\text{sosial}}(t)}{1 + \lambda \cdot O_{\text{jenuh}}(t)}\right)$$

Dengan $\sigma(x) = \frac{1}{1 + e^{-x}}$, bobot awal rekomendasi $w_e = 0.35$, $w_h = 0.35$, $w_r = 0.30$, skala sensitivitas $\alpha = 1.4$, dan penalti kejenuhan $\lambda = 1.8$.

### 3.2 Definisi Operasional Tiap Variabel (Siap Dikodekan)

| Variabel | Nama & Makna Psikologis | Rumus Operasional di Engine | Target Nilai Optimal |
|---|---|---|---|
| **$E_{\text{ego}}(t)$** | **Ego & Status Elevation** (pengakuan nama, pangkat, sorotan publik, gengsi takhta) | $E_{\text{ego}} = 0.4 \cdot I_{\text{nama}} + 0.3 \cdot G_{\text{gelar}} + 0.3 \cdot T_{\text{takhta}}$<br>• $I_{\text{nama}} \in [0,1]$: rasio momen menyebut nama penonton nyata.<br>• $G_{\text{gelar}} \in [0,1]$: ada kenaikan gelar / badge aktif.<br>• $T_{\text{takhta}} \in [0,1]$: kedekatan skor Top-3 atau peluang kudeta #1. | `0.65 – 0.90` |
| **$H_{\text{hibur}}(t)$** | **Entertainment & Comedy Quotient** (hiburan murni: drama warung, celetukan 2 suara, reaksi koki lucu) | $H_{\text{hibur}} = \frac{\text{Momen Hiburan Murni (3 mnt)}}{\text{Total Momen Bicara (3 mnt)}}$ | `>= 0.70` *(minimal 70% isi adalah hiburan & sanjungan, BUKAN jualan!)* |
| **$R_{\text{timbal}}(t)$** | **Reciprocity Warmth** (utang senyum: memberi pujian/doa/sambutan *sebelum* mengajak apa pun) | $R_{\text{timbal}} = \min\!\left(1,\; \frac{N_{\text{pujian\_gratis}}}{3 \cdot \max(1, N_{\text{ajakan\_gift}})}\right)$<br>Aturan Emas **Rasio 3:1** — minimal 3 momen hiburan/pujian sebelum 1 ajakan gift halus. | `0.80 – 1.00` |
| **$K_{\text{kejutan}}(t)$** | **Novelty & Randomness Multiplier** (kesegaran kalimat + kejadian acak tak terduga) | $K_{\text{kejutan}} = 0.5 + 0.5 \cdot F_{\text{fresh}} + 0.35 \cdot I_{\text{event\_acak}}$<br>• $F_{\text{fresh}} \in [0,1]$: skor kesegaran kalimat (0 jika baru diulang, 1 jika belum muncul dalam 50 ucapan terakhir).<br>• $I_{\text{event\_acak}} \in \{0,1\}$: apakah Drama Acak sedang berlangsung. | `1.00 – 1.35` |
| **$S_{\text{sosial}}(t)$** | **Social Proof & Contagion** (efek menular: sorakan Gadis, reaksi kerumunan, Hype 85%+) | $S_{\text{sosial}} = 1.0 + 0.25 \cdot I_{\text{duet\_gadis}} + 0.25 \cdot I_{\text{sniping\_85}} + 0.20 \cdot I_{\text{domino\_gift}}$<br>• $I_{\text{domino\_gift}}$: ada gift/follow dalam 45 detik terakhir (efek menular *bandwagon*). | `1.00 – 1.70` |
| **$O_{\text{jenuh}}(t)$** | **Overload & Annoyance Penalty** (rem anti-spam & anti-mengemis — dari studi Cao et al., 2022) | $O_{\text{jenuh}} = 0.45 \cdot \max(0, C_{\text{cta\_3m}} - 2) + 0.35 \cdot R_{\text{ulang}} + 0.20 \cdot D_{\text{tts\_padat}}$<br>• $C_{\text{cta\_3m}}$: jumlah ajakan gift dalam 3 menit terakhir.<br>• $R_{\text{ulang}}$: rasio pengulangan pola frasa.<br>• $D_{\text{tts\_padat}}$: rasio waktu bicara TTS > 55% dalam 1 menit. | **`< 0.25`** *(jika $\ge 0.50$, Director otomatis KUNCI ajakan gift selama 90 dtk & putar hiburan murni!)* |

### 3.3 Makna Akronim `S.A.N.J.U.N.G.` (Pedoman Desain Setiap Kalimat & Fitur)

Setiap interaksi yang dibuat untuk Warung Bakso wajib memenuhi minimal 3 dari 7 pilar `S.A.N.J.U.N.G.`:

1. **S — Sambut Hangat (*Immediate Recognition*)**: Penonton baru masuk (`JOIN`), tap-tap (`LIKE`), atau komentar langsung merasa *"Eh, aku dilihat!"*.
2. **A — Angkat Ego (*Status & Pride Boost*)**: Beri julukan keren, pujian aura/selera/kedermawanan, dan gelar kehormatan yang terlihat seluruh ruangan.
3. **N — Narasi Acak (*Spontaneous Drama*)**: Selalu ada kejadian warung tak terduga (Koki kepedasan, Corgi ngintip, tantangan traktir, ramalan kuah) agar tidak monoton.
4. **J — Jembatan Halus (*Soft Escalation*)**: Arahkan penonton bertahap dari gratis → follow → gift receh → gift sultan tanpa paksaan (*Foot-in-the-Door*).
5. **U — Unik & Segar (*Zero-Bot Freshness*)**: Kalimat berasal dari database + komposisi fragmen dinamis sehingga jarang terdengar sama dua kali dalam satu jam.
6. **N — Nular Sosial (*Crowd Contagion*)**: Gunakan sahutan 2 suara (`Koki Ardi` + `Warga Gadis`) dan reaksi avatar 3D seluruh warung agar penonton lain ikut terpicu.
7. **G — Gembira Tanpa Mengemis (*Joy Over Begging*)**: Rasio hiburan/sanjungan : ajakan gift minimal **3:1**, selalu bercanda hangat, nol tekanan negatif.

### 3.4 Siklus Emosi 5-Fase (*The Golden Loop*, 3–5 Menit Berulang)

```mermaid
flowchart LR
  F1["1. Sambut & Puji\n(Warm Hook · 0-20 dtk)\nSapa JOIN / LIKE / BAKSO\ndengan sanjungan spesifik"]
  F2["2. Drama & Hiburan Acak\n(Playful Chaos · 20-90 dtk)\nEvent lucu spontan + duet\nKoki Ardi & Warga Gadis"]
  F3["3. Sentuh Ego & Tantangan\n(Ego Spark · 90-150 dtk)\nGelar, jarak Top-1 tipis,\natau misi acak 30 dtk"]
  F4["4. Panggung Kemuliaan\n(Royal Spotlight · Saat Follow/Gift)\nReaksi heboh seluruh warung +\nsahutan Gadis + gelar naik"]
  F5["5. Pendinginan & Ikatan\n(Cool-down & Unity · 30-60 dtk)\nDoa tulus, ajakan Follow\nWarga Warung, reset jenuh"]

  F1 --> F2 --> F3 --> F4 --> F5 --> F1
```

---

## 4. Delapan Mekanik Baru Pembeda dari Live Game Lain

Berikut 8 mekanik konkret yang membuat Warung Bakso Nusantara **jauh lebih hidup, lucu, personal, dan memicu gift/follow secara alami** dibanding live game tap-tap biasa:

### Mekanik 1 — "Drama Warung Acak" (*Random Micro-Events*, Tiap 60–120 Detik)
Setiap 60–120 detik (hanya saat sesi `running`, tidak bentrok dengan adegan gift aktif, dan $O_{\text{jenuh}} < 0.45$), Director memicu **1 dari 6 kejadian acak** berdurasi 25–35 detik dengan pancingan interaksi unik:

| Event Acak | Cerita / Adegan Lucu di Layar | Pemicu Interaksi (Gratis + Gift) | Efek Psikologis Utama |
|---|---|---|---|
| **1. Koki Ngantuk / Butuh Booster** | Koki menguap/lemas di depan dandang, uap mengecil sesaat. Ardi curhat kocak, Gadis meledek. | **Gratis:** 30 tap-tap rame-rame membangunkan koki.<br>**Gift (1 koin / Kopi / Mawar):** langsung bikin Koki melek Turbo + disanjung *"Penyelamat Warung!"* | *Reciprocity + Hero Syndrome* (penonton jadi pahlawan penyelamat koki). |
| **2. Intipan Corgi Lapar** | Corgi muncul mengintip di pinggir teras selama 25 dtk (*tease* komedi). | **Gift receh apa pun (atau Corgi):** Koki lempar bakso spesial, Corgi joget gembira sambil sebut nama si pahlawan.<br>**Jika tidak ada:** Corgi nyengir kabur bawa 1 mangkuk NPC (tetap lucu!). | *Playful Urgency + Variable Delight* (menghibur bahkan jika tidak ada yang gift!). |
| **3. Momen "Traktir Satu Warung"** | Ardi mengumumkan *Jam Traktiran*: siapa pun yang kirim gift dalam 30 dtk berikutnya dinobatkan jadi **"Bos Traktir"**. | Semua pelanggan yang sedang duduk otomatis emote `thumb`/`dance` bareng + Gadis bersorak *"Makasih traktirannya Bos {name}!"* + bonus `+10⚡` Hype. | *Ego Elevation + Vicarious Social Reward* (merasa mentraktir seluruh ruangan). |
| **4. Ramalan Kuah & Sanjungan Acak** | Ardi mengambil sendok kuah dan "meramal" nasib baik salah satu penonton aktif/komentator terbaru secara kocak & positif. | Murni hiburan + pujian personal (0 tagihan gift!). Di akhir, ajakan sangat halus: *"Yang mau hokinya nempel, pencet Follow dulu yuk!"* | *Barnum Effect + Liking + Reciprocity* (penonton merasa spesial & tersenyum). |
| **5. Panas-Panasin Takhta Sultan** | Aktif hanya bila sudah ada minimal 2 pemain di leaderboard & selisih Top #1 vs #2 tipis (≤15 poin) atau #1 tak tergoyahkan >3 menit. | Ardi & Gadis memanaskan rivalitas sehat: *"Wah Kak {leader} masih santai ngopi di puncak nih... ada yang berani salip nggak?"* | *Immediate Interaction Anxiety + Ego Competition* (kudeta sehat). |
| **6. Flash Misi Kolektif 30 Detik** | Tantangan kilat acak sesuai tingkat keramaian (mis. *"Kumpulin 80 tap + 1 Follow dalam 30 detik biar warung masuk Mode Pesta Lampu!"*). | Gabungan aksi gratis (tap/follow/chat) + jalan pintas 1 gift apa pun langsung menuntaskan misi dengan gelar *"Penentu Kemenangan!"*. | *Zeigarnik Effect + Collective Unity* (kerja sama tim + peluang jadi pahlawan *finisher*). |

### Mekanik 2 — Sistem Gelar Ego Dinamis Per Sesi (*Dynamic Ego Ladder*)
Selama satu sesi berlangsung (di memori sesi saja, 100% reset saat sesi baru, tidak menyimpan data permanen penonton ke repo), setiap penonton otomatis naik pangkat berdasarkan gabungan partisipasi gratis + dukungan:

| Tingkat | Gelar Kehormatan | Syarat Ringan (Sesi Berjalan) | Hadiah Pengakuan (Visual + Suara) |
|---|---|---|---|
| Tier 0 | `Tamu Baru` | Baru `JOIN` / komentar pertama | Sapaan hangat penyambutan |
| Tier 1 | `Warga Warung` | `FOLLOW` atau 2× pesan `BAKSO` | Pujian resmi masuk keluarga warung |
| Tier 2 | `Jempol Sakti` / `Pelanggan Setia` | 50+ tap `LIKE` atau 3+ porsi | Pengakuan khusus di balon koki |
| Tier 3 | `Juragan Kuah` | Total kontribusi ≥ 10 koin atau ≥ 8 porsi | Badge warna cerah + sanjungan Ardi |
| Tier 4 | `Bos Muda` | Total kontribusi ≥ 50 koin atau Top #2/#3 | Duet sanjungan **Ardi + Gadis** |
| Tier 5 | `Sultan Warung` | Peringkat #1 / kontribusi ≥ 199 koin | **Mahkota 3D** + julukan *Yang Mulia / Sultan* + reaksi seluruh pelanggan |

> **Kunci Psikologis:** Penonton gratis pun bisa naik sampai Tier 1–3! Jadi tidak ada tembok *pay-to-win* yang mematikan penonton gratis, sementara penonton yang nge-*gift* merasakan lonjakan status instan yang terasa sangat terhormat.

### Mekanik 3 — Duet 2-Suara "Koki Ardi + Warga Gadis" (Stand-up Comedy Mini)
Memanfaatkan provider Edge Neural TTS yang **sudah tersedia di `apps/server/tts.ts`** (`role: 'chef'` dan `role: 'customer'`):
- Saat terjadi momen penting (Gift menengah/besar, Follow beruntun, Kudeta Sultan, atau Drama Acak), sistem memutar **pasangan dialog 2 baris berurutan** (jeda alami 0.4–0.7 detik):
  - **Ardi (`chef`):** *"Wihh, Kak {name} kirim {gift}! Auranya beneran Sultan sejati nih!"*
  - **Gadis (`customer`):** *"Iya Pak! Keren banget Kak {name}, aku auto ngefans nih!"*
- **Mengapa ini *game-changer*?** Hampir semua game TikTok LIVE lain hanya punya 1 suara robot/SFX. Mendengar **dua karakter saling memuji nama penonton** menciptakan ilusi kerumunan sosial (*multi-source social validation*) — jauh lebih kuat menyentuh ego!

### Mekanik 4 — Sambutan Penonton Masuk (`JOIN` / `member`) Ber-Cooldown Pintar
- Menambahkan dukungan event opsional `JOIN` dari TikFinity (`event: 'member'`) dengan:
  - Filter ketat `blocked` + `normalizeViewerText`.
  - **Cooldown 18–25 detik** (agar saat 100 orang masuk bersamaan tidak banjir; cukup ambil 1 penonton sampel sebagai wakil sambutan) + langsung mati sementara bila ada `GIFT`/`FOLLOW`/antrean ramai.
  - Gaya sapaan **memuji sebelum meminta**: *"Eh ada Kak {name} baru mampir! Wajah-wajah orang baik nih, sini duduk santai dulu!"*

### Mekanik 5 — Tangga Eskalasi Mikro (*Micro-Commitment Ladder*)
Mengubah penonton dari "sekadar tap-tap" menjadi "follow" lalu "berani kirim gift pertama" lewat transisi natural:

```mermaid
flowchart LR
  S0["Penonton Lewat FYP\n(JOIN)"] -->|"Sapaan hangat + sanjungan aura"| S1["Penonton Gratis\n(Tap LIKE / Ketik BAKSO)"]
  S1 -->|"Pujian spesifik Jempol Sakti +\najakan gabung Warga Warung"| S2["Pengikut Setia\n(FOLLOW / SHARE)"]
  S2 -->|"Lampu nyala + sambutan VIP +\nDrama Acak butuh 1 Mawar/Kopi"| S3["Gifter Pertama\n(1-9 Koin / Receh)"]
  S3 -->|"Pujian over-the-top + efek 3D +\nsahutan Gadis + naik Gelar"| S4["Gifter Berulang / Sultan\n(Kudeta Takhta & Traktir Warung)"]
```

### Mekanik 6 — Kejutan Reaksi Bonus Acak pada Gift (*Variable Delight, Non-Gambling*)
- Setiap gift **selalu** menjalankan efek visual 3D + energi Hype yang jujur dan konsisten sesuai kontrak.
- **Ditambah** *Variable Delight* (peluang 25%–35% acak): muncul reaksi hiburan ekstra tak terduga — misalnya **Pantun Spontan Ardi buat `{name}`**, **Sorakan Kompak Pelanggan**, atau **Gadis Minta Tanda Tangan `{name}`**.
- **100% Aman Kebijakan TikTok:** Hadiahnya murni hiburan/reaksi visual-suara di layar (bukan uang, bukan barang, bukan *spin wheel* judi).

### Mekanik 7 — Pengakuan Khusus untuk *Tap-Tap* & Komentator Aktif
- Penonton yang mengirim `LIKE` beruntun atau pesan `BAKSO` berkali-kali tidak lagi hanya diberi kalimat *"Makasih {name} atas 15 like"*.
- Engine mendeteksi *repeat actor* dalam sesi (`likeTotal >= 30`, `orderCount >= 2`) dan langsung mengubah nada pujian menjadi **sanjungan personal berlevel** (*"Jempolnya Kak {name} anti-kram ya! Energi warung naik gara-gara Kak {name}!"*), lalu di titik tertentu menyisipkan jembatan ramah (*"Udah sekeren ini, tinggal Follow biar resmi jadi Warga Warung nih!"*).

### Mekanik 8 — *Adaptive Room Pacing* (Sepi · Normal · Ramai)
Director mengukur kecepatan interaksi nyata dalam 60 detik terakhir (`eventsPerMin`):

| Kondisi Room | `eventsPerMin` | Perilaku Director & Database Komentar |
|---|---|---|
| **Sepi (`quiet`)** | `0 – 3` | Fokus *Warm Hook*, sambut `JOIN`, humor acak Koki tiap 28–38 dtk, ramalan kuah kocak, ajakan gratis (`BAKSO`/tap) + 1 ajakan follow/gift receh sangat lembut per 2–3 menit. |
| **Normal (`normal`)** | `4 – 15` | Aktifkan penuh *Drama Warung Acak* tiap 75–105 dtk, duet Ardi-Gadis, rivalitas Top #1/#2, pengakuan *repeat liker/buyer*. |
| **Ramai (`hype`)** | `> 15` | Matikan idle chatter & sambutan `JOIN`; fokus total pada **Spotlight Gift/Follow kilat**, **Sniping Hype 85%**, **Kudeta Sultan**, dan kalimat super singkat (`<= 55` karakter) agar tidak terjadi *information overload*. |

---

## 5. Arsitektur Database Komentar & Mesin Kalimat "Selalu Segar" (*Fresh Dialogue Engine*)

Untuk memenuhi kebutuhan **"banyak kalimat sanjungan & pujian yang selalu fresh dan database komentar yang bisa terus dikembangkan"**, kita **tidak boleh** lagi menaruh 10 string statis di satu array. Kita merancang arsitektur **3 Lapis**:

### 5.1 Skema Database Komentar (SQLite + Seed Pack JSON)

Database disimpan di SQLite lokal yang sudah dipakai LivePlay (`<gameId>/dialogue-v1` atau tabel terpisah `dialogue_entries` & `dialogue_fragments` agar mudah di-query dan di-backup), dengan **seed bawaan terkurasi** di `games/warung-bakso/dialogue-seed.ts` (atau JSON pack) yang otomatis dimuat saat pertama kali jalan dan dapat ditambah/edit/nonaktifkan oleh operator melalui Dashboard tanpa menyentuh kode.

#### A. Tabel `dialogue_entries` (Kalimat Utuh Terkurasi & Duet)

| Kolom | Tipe | Penjelasan |
|---|---|---|
| `id` | `TEXT PRIMARY KEY` | ID unik (mis. `fl_warm_001`, `gf_sultan_014`). |
| `game_id` | `TEXT NOT NULL` | `warung-bakso` (siap multi-game untuk Panjat Pinang dkk.). |
| `category` | `TEXT NOT NULL` | `JOIN` \| `LIKE` \| `LIKE_STREAK` \| `SERVE` \| `SERVE_LOYAL` \| `FOLLOW` \| `SHARE` \| `GIFT_SMALL` \| `GIFT_MID` \| `GIFT_SULTAN` \| `EGO_SPARK` \| `CROWN_COUP` \| `SNIPING` \| `RANDOM_EVENT` \| `IDLE_FUN` \| `SOFT_CTA` \| `PANTUN`. |
| `sub_intent` | `TEXT NOT NULL` | Sub-tema untuk anti-pengulangan semantik (mis. `aura_baik`, `jempol_sakti`, `traktir`, `pantun_cinta`, `kudeta`). |
| `speaker` | `TEXT NOT NULL` | `chef` (Ardi) \| `customer` (Gadis) \| `duet` (Ardi lalu Gadis). |
| `tone` | `TEXT NOT NULL` | `warm` \| `flattery` \| `playful_ego` \| `comedy` \| `hype` \| `soft_cta`. |
| `room_band` | `TEXT NOT NULL` | `any` \| `quiet` \| `normal` \| `hype`. |
| `template` | `TEXT NOT NULL` | Teks utama dengan slot variabel (`{name}`, `{gift}`, `{count}`, `{title}`, `{leader}`, `{rival}`, `{gap}`, `{energyLeft}`, `{menu}`). Wajib `<= 82` karakter setelah substitusi agar patuh `S20`! |
| `reply_template` | `TEXT` | Opsional baris balasan `customer` (Gadis) untuk mode `duet` (`<= 68` karakter). |
| `weight` | `INTEGER DEFAULT 10` | Bobot probabilitas dasar (`1–100`). |
| `cooldown_sec` | `INTEGER DEFAULT 180` | Jeda minimal sebelum kalimat yang sama boleh muncul lagi. |
| `enabled` | `INTEGER DEFAULT 1` | Operator bisa mematikan/mengaktifkan kapan saja. |
| `source` | `TEXT DEFAULT 'seed'` | `'seed'` (bawaan) \| `'custom'` (tambahan operator). |

#### B. Tabel `dialogue_fragments` (Mesin Komposisi Kombinatorial — Ribuan Variasi!)

Selain kalimat utuh terkurasi (untuk pantun & komedi yang butuh ritme pas), kategori berfrekuensi tinggi (`LIKE`, `SERVE`, `JOIN`, `FOLLOW`, `GIFT_SMALL`) menggunakan **4 slot fragmen modular**:

```text
[A: Pembuka] + [B: Sanjungan/Pujian ke {name}] + [C: Konteks/Reaksi Warung] + [D: Penutup/Hook Halus (opsional)]
```

**Daya Ledak Variasi Matematis:**
- 12 Pembuka × 15 Sanjungan × 12 Konteks × 8 Penutup = **17.280 kombinasi unik** hanya untuk 1 kategori!
- **Aturan Keserasian (*Tag Matching*):** Setiap fragmen memiliki `compat_tags` (mis. `['warm','santai']` atau `['hype','sultan']`) agar gabungan antarslot selalu luwes, alami, dan enak dibaca TTS Bahasa Indonesia.
- **Guard Panjang `S20`:** Sebelum dikirim ke HUD/TTS, generator mengecek panjang akhir (jika > 78 karakter, otomatis menghilangkan slot `[D]` atau memilih fragmen lebih ringkas).

### 5.2 Algoritma Pemilihan Anti-Bosan (*Weighted LRU + Semantic Diversity*)

```text
Skor(entry) = entry.weight
            × CooldownMask(entry.id)        // 0 jika dipakai < entry.cooldown_sec
            × IntentDecay(entry.sub_intent) // 0.15 jika sub_intent sama baru dipakai dalam 3 ucapan terakhir
            × ToneFit(entry.tone, directorGoal)
            × RoomFit(entry.room_band, currentRoomBand)
```

1. Memori *rolling window* menyimpan **50 `entry_id` terakhir** dan **20 `fragment_id` terakhir** (hanya di RAM sesi).
2. Jika seluruh kandidat kena cooldown (mis. sesi sangat panjang & ramai), sistem melonggarkan mask dengan memilih yang **paling lama tidak dipakai** (*Least Recently Used*), bukan kembali ke indeks `0`.
3. **Strategi Efisiensi & Cache TTS:**
   - Frasa tanpa nama (`IDLE_FUN`, `RANDOM_EVENT`, `SOFT_CTA`, balasan Gadis generik) sangat ramah cache LRU di `apps/server/tts.ts` → hemat latensi & kuota Edge TTS.
   - Untuk frasa dengan `{name}`, gunakan batasan panjang 8–12 kata agar durasi audio TTS tetap 2,0–3,5 detik (gesit, tidak menumpuk antrean).

### 5.3 Alur Data Database Komentar → Director → HUD & TTS

```mermaid
flowchart TD
  EV["Event Masuk\n(JOIN / COMMENT / LIKE / FOLLOW / SHARE / GIFT / Tick)"]
  DIR["Interaction Director\n(Rumus S.A.N.J.U.N.G.\n+ Pacing + Anti-Overload)"]
  DB["Dialogue Engine\n(SQLite Custom + Seed Pack\n+ Combinatorial Slots + LRU)"]
  MOD["Safety & Guardrails\n(Filter blocked + Unicode norm\n+ Batas <=78 char S20)"]
  OUT1["Renderer HUD 9:16\n(Spotlight / Balon Koki / Subtitle)"]
  OUT2["Server Neural TTS\n(Ardi + Duet Gadis + Ducking)"]

  EV --> DIR --> DB --> MOD
  MOD --> OUT1
  MOD --> OUT2
```

---

## 6. Bank Kalimat Awal Siap Pakai (100+ Contoh Terkurasi dalam 10 Kategori)

Contoh di bawah dirancang khusus untuk audiens TikTok LIVE Indonesia: **hangat, jenaka, memuji dengan cerdas, menyentuh ego secara positif, dan patuh kebijakan TikTok (nol mengemis, nol menghina)**.

### Kategori 1 — Sambutan Penonton Masuk (`JOIN` · Warm Hook)
1. *"Eh ada Kak {name} baru mampir! Auranya wangi banget, sini duduk santai!"*
2. *"Selamat datang Kak {name}! Wajah-wajah orang baik nih, betah ya di sini!"*
3. *"Wah Kak {name} lewat FYP! Pas banget baksonya baru mateng nih!"*
4. *"Halo Kak {name}! Masuk warung langsung bikin suasana makin adem!"*
5. *"Eits, Kak {name} mampir! Pantesan kuahnya mendadak makin wangi!"*
6. *"Sini merapat Kak {name}, nonton santai gratis, mau main tinggal ketik bakso!"*
7. *"Wih Kak {name} hadir! Semoga hari ini rezekinya selancar kuah bakso ya!"*
8. *"Halo bosku Kak {name}, mampir sebentar aja dulu, dijamin kebawa senyum!"*

### Kategori 2 — Sanjungan Tap-Tap Layar (`LIKE` & `LIKE_STREAK`)
1. *"Gokil Kak {name}, {count} tap layar! Jempolnya lulusan kecepatan cahaya ya!"*
2. *"MasyaAllah Kak {name}, rajin banget tap-tapnya! Semoga rezekinya ikutan deras!"*
3. *"Layar makin hangat berkat Kak {name}! Emang beda kalau orang tulus mendukung!"*
4. *"Jempol sakti Kak {name} beraksi! Warung langsung ngebul gara-gara kamu!"*
5. *"Waduh Kak {name} nggak capek tap layar terus? Keren banget semangatnya!"*
6. *"Salut buat Kak {name}! Cuma tap-tap aja auranya udah kayak bos besar!"*
7. *(Streak ≥ 50)* *"Kak {name} resmi dapat gelar Jempol Sakti hari ini! Tinggal follow biar makin sah!"*
8. *(Duet)* Ardi: *"Liat tuh Kak {name} tap layarnya kenceng banget!"* → Gadis: *"Iya Pak, orang baik emang jarinya nggak bisa diem buat support!"*

### Kategori 3 — Sanjungan Pesan Bakso & Pelanggan Langganan (`SERVE` & `SERVE_LOYAL`)
1. *"Siap Kak {name}! {menu} spesial diracik penuh cinta khusus orang keren!"*
2. *"Ini dia {menu} buat Kak {name}, porsi paling kinclong buat pelanggan paling kece!"*
3. *"Wah selera Kak {name} berkelas banget, langsung pesan {menu}!"*
4. *"Meluncur {menu} buat Kak {name}! Habis makan ini semoga mood-nya naik 100%!"*
5. *(Langganan ≥ 3)* *"Wah langganan VVIP Kak {name} balik lagi! Kursi paling enak siap buat kamu!"*
6. *(Langganan ≥ 5)* *"Gila, Kak {name} udah {points} porsi! Bentar lagi warung ini aku kasih atas nama kamu!"*
7. *(Duet)* Ardi: *"Pesanan {menu} buat Kak {name} siap!"* → Gadis: *"Kak {name} udah sering mampir nih, pantesan makin akrab!"*

### Kategori 4 — Sanjungan Follow & Identitas Suku (`FOLLOW` · Unity)
1. *"Yeay! Kak {name} resmi jadi Warga Warung! Lampu langsung nyala menyambutmu!"*
2. *"Terima kasih Kak {name} sudah follow! Orang-orang keren emang ngumpulnya di sini!"*
3. *"Wih Kak {name} pencet follow! Fix hari ini kamu masuk daftar orang paling ramah!"*
4. *"Selamat bergabung di keluarga besar Warung Bakso, Kak {name}! Sehat & lancar terus ya!"*
5. *"Lampu warung langsung terang benderang gara-gara Kak {name} follow! Berkah selalu!"*
6. *"Makasih Kak {name} sudah follow! Besok kalau live lagi, kuah spesial buat kamu!"*
7. *(Duet)* Ardi: *"Wih Kak {name} baru aja follow!"* → Gadis: *"Horeee! Tambah satu lagi orang keren di warung kita!"*

### Kategori 5 — Sanjungan Share (`SHARE` · Pembawa Rezeki)
1. *"MasyaAllah Kak {name} bantu share! Pembawa rezeki warung nih, sehat selalu!"*
2. *"Keren banget Kak {name} ajak teman nonton bareng! Hati seluas samudra nih!"*
3. *"Berkat share dari Kak {name}, warung makin ramai! Doa terbaik buat kamu ya!"*
4. *"Nggak semua orang mau bantu share, tapi Kak {name} beda kelas! Salut banget!"*

### Kategori 6 — Pujian Gift Receh / 1–9 Koin (`GIFT_SMALL` · Foot-in-the-Door)
> *Prinsip: Jangan pernah meremehkan 1 koin! Buat pengirim 1 Mawar merasa jadi bintang utama selama 4 detik.*
1. *"Wihh Kak {name} kirim {gift}! Nggak kaleng-kaleng, langsung bikin warung heboh!"*
2. *"Asyik! {gift} dari Kak {name}! Orang dermawan tuh auranya langsung kelihatan!"*
3. *"Mantap betul Kak {name}! {count}x {gift} bikin koki langsung semangat 45!"*
4. *"Waduh Kak {name} baik banget kirim {gift}! Semoga dibalas rezeki berlipat ganda!"*
5. *"Kecil bagi Kak {name}, tapi bikin senyum satu warung! Makasih {gift}-nya ya!"*
6. *"Ciee Kak {name} bikin panggung rame lewat {gift}! Emang selera hiburannya top!"*
7. *(Duet)* Ardi: *"Makasih {gift}-nya Kak {name}, warung langsung goyang!"* → Gadis: *"Ih makasih Kak {name}, jadi makin seru nontonnya!"*

### Kategori 7 — Pujian Gift Menengah / 10–99 Koin (`GIFT_MID`)
1. *"WHOA! Bos Muda Kak {name} turun gunung bawa {count}x {gift}! Semua minggir dulu!"*
2. *"Gokil parah Kak {name}! {gift}-nya bikin satu warung langsung berdiri tepuk tangan!"*
3. *"Bukan main kelasnya Kak {name}! Kirim {gift} langsung bikin tangki energi meledak!"*
4. *"Luar biasa Kak {name}! Kedermawananmu bikin penonton lain ikut senyum-senyum!"*
5. *(Duet)* Ardi: *"Gila, Bos {name} kirim {count}x {gift}!"* → Gadis: *"Keren parah Kak {name}, auto jadi idola satu warung nih!"*

### Kategori 8 — Pujian Gift Sultan / 100+ Koin (`GIFT_SULTAN`)
1. *"HORMAT GRAK! Yang Mulia Sultan {name} hadir dengan {count}x {gift}! Warung ini milikmu!"*
2. *"Pecahhh! Sultan {name} bikin langit warung menyala lewat {gift}! Berkah berlimpah Bos!"*
3. *"Sumpah merinding! Kak {name} kirim {gift}, level dermawannya udah tembus galaksi!"*
4. *(Pantun)* *"Makan bakso kuahnya hangat, ditambah sambal makin nikmat. Sultan {name} emang paling hebat, rezekinya lancar dunia akhirat!"*
5. *(Duet)* Ardi: *"Awas semua, Sultan {name} baru aja mengguncang warung dengan {gift}!"* → Gadis: *"Ya ampun Sultan {name}, kerennya nggak ada obat! Sehat selalu ya Bos!"*

### Kategori 9 — Sentuhan Ego Sehat & Rivalitas Kocak (`EGO_SPARK` / `CROWN_COUP` / `SNIPING`)
1. *(Saat #1 lama nyaman)* *"Wah, Sultan {leader} santai banget duduk di puncak ya... belum ada penantang nih?"*
2. *(Saat jarak #1 vs #2 tipis)* *"Eits panas! Kak {rival} cuma butuh {gap} porsi lagi buat rebut mahkota dari {leader}!"*
3. *(Saat Kudeta terjadi)* *"KUDETA TERJADI! {name} resmi merebut Mahkota Emas dari {prevLeader}! Panas banget!"*
4. *(Saat Hype ≥ 85% / Sniping)* *"Dikit lagi meledak! Kurang {energyLeft} energi lagi, siapa yang mau jadi pahlawan penutupnya?"*
5. *(Playful Ego)* *"Katanya di room ini banyak orang keren... mana nih yang auranya paling Sultan hari ini?"*
6. *(Duet)* Ardi: *"Kayaknya mahkota {leader} udah nempel pakai lem deh..."* → Gadis: *"Belum tentu Pak, siapa tau tiba-tiba ada yang nyalip nih!"*

### Kategori 10 — Hiburan Acak & Ajakan Sangat Halus (`RANDOM_EVENT` / `IDLE_FUN` / `SOFT_CTA`)
1. *(Drama Koki Ngantuk)* *"Aduh koki mulai ngantuk nih... ada yang mau bangunin pakai tap-tap atau secangkir Kopi?"*
2. *(Drama Corgi)* *"Eh awas, Corgi udah ngintip panci bakso tuh! Kasih 1 sinyal biar nggak nyuri mangkuk!"*
3. *(Drama Traktir)* *"Jam Traktiran 30 detik dimulai! Siapa yang mau namanya disoraki satu warung?"*
4. *(Ramalan Kuah — Murni Hiburan)* *"Ramalan kuah bakso hari ini: yang lagi senyum nonton live ini bakal dapat kabar baik!"*
5. *(Ramalan Kuah — Murni Hiburan)* *"Menurut asap dandang, yang rajin tap layar hari ini cintanya makin lancar. Aamiin!"*
6. *(Ajakan Follow Lembut)* *"Kalau warung ini bikin kamu senyum, boleh banget pencet Follow biar besok ketemu lagi!"*
7. *(Ajakan Gift Sangat Halus)* *"Pengen liat koki kepedasan atau kamera muter 360? Coba lempar Cabai atau Mawar, seru lho!"*
8. *(Duet Humor)* Ardi: *"Kira-kira penonton hari ini paling suka bakso pedas apa jumbo ya?"* → Gadis: *"Paling suka yang gratis sambil ketawa-ketawa Pak, haha!"*

---

## 7. Guardrails Etika, Kebijakan TikTok LIVE & Arsitektur LivePlay

Agar peningkatan interaksi ini **aman untuk akun LIVE jangka panjang** dan **bersih secara teknis**:

### 7.1 Kepatuhan Kebijakan TikTok LIVE (2025/2026)
- **✅ DIPERBOLEHKAN & DIDORONG:**
  - Mengaitkan gift dengan reaksi hiburan di layar (*"Kirim Mawar biar koki joget / sapa namamu!"* — selaras panduan resmi *Small Gift Guidance* TikTok LIVE Studio).
  - Pujian tulus, doa kebaikan, humor dua arah, gelar visual non-tunai, dan target hiburan bersama (*Flash Mission*).
- **❌ DILARANG KERAS (Wajib Diblokir di Validasi Database):**
  - *Begging / Guilt-Tripping / Shaming*: melarang kalimat seperti *"Pelit amat nggak ada yang gift"*, *"Kalau nggak gift live ditutup"*, atau menyindir kondisi ekonomi penonton.
  - *Incentivized Engagement / Follow-for-Gift*: dilarang menjanjikan *"Kirim gift pasti aku follow back / transfer uang / kasih hadiah fisik"*.
  - *Gambling / Raffle*: tidak boleh ada undian acak berhadiah uang/barang/kupon dari gift; elemen acak **hanya** berupa reaksi hiburan visual/komedi.
  - *Moderasi TTS Wajib*: sesuai pembaruan Community Guidelines TikTok LIVE (Sept 2025), kreator bertanggung jawab atas teks yang dibacakan voice-to-text. Maka **setiap username & input penonton wajib melewati filter `blocked` + sanitasi panjang (`<= 14` char)** sebelum dibacakan TTS.
  - *Presence Reminder*: tetap sertakan pengingat di Dashboard bahwa sistem audio/AI membantu meramaikan, dan kehadiran/interaksi host tetap direkomendasikan TikTok.

### 7.2 Kepatuhan Arsitektur LivePlay Engine
1. **Isolasi Game:** Seluruh rumus `S.A.N.J.U.N.G.`, database komentar Warung Bakso, dan *Random Micro-Events* ditempatkan di `games/warung-bakso/` — **nol hardcode di `apps/server/`** (cukup kontrak opsional generik bila perlu baca `speechEvents` dari snapshot).
2. **Batas `< 1.000` Baris per Berkas:** Pecah modular sejak awal:
   - `games/warung-bakso/dialogue-seed.ts` (~350–450 baris: bank seed 150+ kalimat + fragmen kombinatorial).
   - `games/warung-bakso/dialogue-engine.ts` (~220 baris: mesin komposisi + anti-repeat LRU + filter panjang `S20`).
   - `games/warung-bakso/director.ts` (~250 baris: rumus `S.A.N.J.U.N.G.`, *room pacing*, rasio 3:1, anti-overload $O_{\text{jenuh}}$).
   - `games/warung-bakso/random-events.ts` (~240 baris: 6 Drama Warung Acak + Gelar Ego sesi).
3. **Kepatuhan Tata Teks `S20`:** Semua teks yang tampil di overlay global tetap tunduk pada batas lebar kanopi toko `+ 16px` (`apps/renderer/shop-text-bounds.ts`), maksimal 2 baris singkat (`<= 78` karakter), dan teks TTS aktif **100% cocok** dengan subtitle yang tampil.
4. **Privasi & Anonimitas (ketentuan V5 awal):** Log komentar umum tetap anonim dan data penonton tidak masuk Git. **Revisi P16 oleh pemilik, 28 Desember 2026:** username dan ID penonton kini disimpan secara lokal pada tabel profil/riwayat terpisah ketika evaluasi aktif untuk sapaan lintas sesi. Retensi 90 hari, backup lokal privat, dan penghapusan profil dijelaskan dalam S24. Gelar ego sesi tetap hidup di RAM dan bersih saat Reset.

---

## 8. Rencana Implementasi Bertahap (6 Fase · TDD-Ready)

**Arahan eksekusi terbaru, 28 Desember 2026:** pemilik meminta kelanjutan seluruh kode V5 pada branch kerja S.A.N.J.U.N.G. yang sudah ada, dengan pemeriksaan integrasi dirangkum di akhir. Arahan ini menggantikan aturan branch terpisah per fase pada paragraf lama di bawah untuk pekerjaan lanjutan ini. Branch tidak digabung atau dihapus sebelum keputusan pemilik. UAT TikFinity/LIVE nyata dan angka peningkatan KPI tetap membutuhkan sesi yang dipimpin pemilik; tes simulator hanya membuktikan mekanisme kode.

**Status implementasi kode lanjutan:** Fase 2–5 sudah memiliki modul runtime, kontrak opsional, kontrol Dashboard, dan tes sintetis; Fase 6 sudah memiliki penghitung agregat anonim per sesi. Enam drama mempunyai banner/teks dan aksen 3D ringan; koreografi filmik penuh, hasil suara pada perangkat pemilik, respons penonton TikTok nyata, dan perbandingan KPI A/B 60 menit belum diverifikasi. Rekaman `--sanjung-v5` berdurasi 30 detik adalah video visual tanpa audio; tidak dapat membuktikan kualitas duet TTS. Status UAT tetap terbuka.

Setiap fase wajib dijalankan pada branch terpisah dari `origin/main` terbaru (`feat/warung-bakso-psikologi-v5-*`), diawali **tes gagal (TDD Red)**, diuji penuh di Windows lokal (`pnpm check`, `pnpm build`, `pnpm test`, `pnpm run e2e`, `node scripts/check-ui-symmetry.mjs`, `npm run audit:interactions warung-bakso`), dan tidak merusak perilaku lama saat opsi baru dimatikan. **Kebijakan branch (arahan pemilik):** pertahankan seluruh branch kerja (jangan dihapus lokal maupun di `origin`) sampai pemilik selesai melakukan UAT dan memberikan persetujuan eksplisit untuk merge/penghapusan.

### Fase 0 — Penyelarasan Persona & Baseline Metrik (Keputusan Terkunci · 27 Desember 2026)
- **Keputusan pemilik yang sudah dikunci:**
  1. **Gaya bahasa bawaan koki:** **`Heboh-Sultan`** (penuh semangat, menyanjung tinggi, meriah saat follow/gift, tetap bebas mengemis; preset lain seperti *Hangat-Ramah*, *Lucu-Tongkrongan*, dan *Tenang* tetap tersedia di Dashboard agar bisa diubah kapan saja).
  2. **Sambutan penonton baru masuk (`JOIN` / `member`):** **Opsional & dapat dimodifikasi langsung dari Dashboard** (toggle ON/OFF + pengaturan cooldown, sehingga operator bebas menyalakan saat room butuh pancingan atau mematikan saat sangat ramai).
  3. **Interval bawaan Drama Warung Acak:** **Ideal setiap `2 menit` (`120 detik`)** (dapat disesuaikan di Dashboard; otomatis tertunda jika ada adegan gift aktif atau skor kejenuhan $O_{\text{jenuh}} \ge 0.50$).
  4. **Arsitektur Audio & TTS Multi-Provider (Azure API Key + Edge + Browser):** Dirancang terpisah pada [rancangan audio TTS multi-provider & API Key Azure](rancangan-audio-tts-multi-provider-dan-apikey-azure.md) agar setiap sesi LIVE dapat menggunakan variasi suara/karakter berbeda.
- **Baseline:** Ambil 1–2 sesi sampel dari `logs/chat-eval-warung-bakso.jsonl` (`eval` CLI) untuk mencatat angka dasar: *chat/menit*, *follow/jam*, *gift events/jam*, *coins/jam*.

### Fase 1 — Database Komentar & *Fresh Dialogue Engine* (`dialogue-seed.ts`, `dialogue-engine.ts`, SQLite)
- **Riwayat Fase 1 pada commit `2669abb`:** fondasi saat itu belum terhubung ke ucapan LIVE dan memiliki 150 seed/10 kategori. Commit lanjutan `170899b` menghubungkan mode V5 opt-in dan menaikkan bank menjadi 255 seed/17 kategori; daftar pekerjaan yang belum selesai ada di §8A.
- Bangun skema penyimpanan komentar custom SQLite (`warung-bakso/dialogue-v1`) + seed awal 150+ kalimat terkurasi + fragmen kombinatorial 4-slot untuk 10 kategori.
- Implementasikan algoritma *Weighted LRU + Semantic Cooldown* + validator panjang `<= 78` karakter + validator anti-frasa terlarang (anti-begging).
- Pertahankan ekspor lama di `games/warung-bakso/phrases.ts` sebagai *wrapper* agar 322 unit test eksisting tetap lulus 100%.
- **Syarat Lulus Fase 1:** Tes unit membuktikan 50 pemanggilan beruntun pada kategori `LIKE`/`SERVE`/`GIFT_SMALL` menghasilkan **≥ 90% kalimat unik** (tidak ada pengulangan berdekatan), panjang selalu `<= 78` karakter, dan kata terlarang selalu lolos blokir.

### Fase 2 — *Interaction Director* & Rumus `S.A.N.J.U.N.G.` (`director.ts` + `JOIN` TikFinity)
- Implementasikan kalkulasi real-time $E_{\text{ego}}, H_{\text{hibur}}, R_{\text{timbal}}, K_{\text{kejutan}}, S_{\text{sosial}}, O_{\text{jenuh}}$, dan *Adaptive Room Pacing* (`quiet` / `normal` / `hype`).
- Tambahkan dukungan event `JOIN` (`member`) opsional di `packages/connectors/tikfinity/index.ts` (ber-cooldown ketat 20 dtk & nonaktif otomatis saat `hype`/gift aktif).
- Terapkan **Aturan Emas Rasio 3:1** dan **Rem Anti-Overload** (jika $O_{\text{jenuh}} \ge 0.50$, paksa mode hiburan murni 90 dtk).
- **Syarat Lulus Fase 2:** Tes simulasi 10 menit membuktikan rasio ajakan gift tidak pernah melanggar batas 3:1, saat spam masuk `O_jenuh` otomatis menahan ajakan, dan mode `quiet`/`normal`/`hype` berganti mulus.

### Fase 3 — *Random Micro-Events* & Sistem Gelar Ego Sesi (`random-events.ts` + `play.ts`)
- Implementasikan 6 Drama Warung Acak (*Koki Ngantuk*, *Intipan Corgi*, *Traktir Satu Warung*, *Ramalan Kuah*, *Panas-Panasin Takhta*, *Flash Misi 30 dtk*) lengkap dengan resolusi saat berhasil maupun saat lewat (tetap lucu!).
- Tambahkan pelacakan **6 Tingkat Gelar Ego Sesi** (`Tamu Baru` → `Sultan Warung`) di `play.ts` dan sematkan gelar pada snapshot pelanggan tanpa mengubah aturan skor porsi inti.
- **Syarat Lulus Fase 3:** Tes unit memverifikasi seluruh 6 drama acak berhenti saat `paused`, bersih saat `reset`, tidak pernah menimpa `giftActive`, dan gelar naik tepat sekali per ambang.

### Fase 4 — Duet Suara Ardi + Gadis & Visual Spotlight `S20` (`apps/server/tts.ts`, `apps/renderer/hud.ts`)
- Perluas antrean TTS server untuk mendukung tipe `duet` (`chef` → jeda 500 ms → `customer`) dengan deduplikasi & pembatalan bersih saat jeda/putus/gift baru masuk.
- Tampilkan banner *Drama Acak*, badge gelar ego mini, dan subtitle duet yang **100% sinkron dengan suara aktif** serta lolos audit batas lebar kanopi `S20` pada `270 / 591 / 1080 px`.
- **Syarat Lulus Fase 4:** `node scripts/check-ui-symmetry.mjs` dan `npm run audit:interactions warung-bakso` lulus **0 overlap**, **0 page error**, dan rekaman 30 detik (`pnpm record:eval warung-bakso --mock-tikfinity --duration=30`) membuktikan duet Ardi + Gadis terdengar jelas & natural.

### Fase 5 — Panel Editor Database Komentar & Preset Gaya di Dashboard (`apps/dashboard/`)
- Tambahkan kontrol live (tanpa reset sesi) di Dashboard:
  - **Gaya Interaksi:** `Heboh-Sultan (Bawaan)` | `Hangat-Ramah` | `Lucu-Tongkrongan` | `Tenang`.
  - **Sakelar:** `Drama Acak ON/OFF`, `Sambut Penonton Masuk (JOIN) ON/OFF`, `Duet Gadis ON/OFF`.
- Tambahkan tab/modal ringkas **Bank Komentar**: operator bisa melihat statistik variasi, menambah kalimat sanjungan/pantun baru, mematikan kalimat tertentu, serta impor/ekspor pack JSON lokal.
- **Syarat Lulus Fase 5:** Zero-scroll dashboard tetap terjaga di `1440×900` & `1366×768`; perubahan kalimat langsung terpakai pada ucapan berikutnya tanpa restart server.

### Fase 6 — Pengukuran KPI & Iterasi A/B di Sesi LIVE Nyata
Tambahkan metrik anonim di `apps/server/chat-eval.ts` untuk mengukur dampak nyata sebelum vs sesudah V5:

| KPI (100% Anonim) | Cara Ukur | Target Peningkatan vs Baseline `v4.2.1` |
|---|---|---|
| **Keunikan Ucapan (*Freshness Rate*)** | `% kalimat unik dalam sesi 60 menit` | **≥ 92%** (naik dari < 30% di array 10 kalimat) |
| **Interaksi Sosial / Jam** | `(FOLLOW + SHARE + LIKE batch) / jam` | **+40% s/d +80%** |
| **Konversi Gifter Unik** | `% penonton aktif yang mengirim minimal 1 gift (termasuk 1 koin)` | **+35% s/d +75%** |
| **Respon Terhadap Drama Acak** | `% Drama Acak yang memicu ≥ 1 aksi chat/like/follow/gift` | **≥ 60%** |
| **Rasio Retensi Komentar Ulang** | `% pemain yang pesan ≥ 2 kali dalam sesi` | **+30%** |
| **Skor Kejenuhan ($O_{\text{jenuh}}$ Rata-rata)** | Log internal Director per menit | **Selalu `< 0.25`** (nol spam / nol keluhan) |

## 8A. Backlog implementasi terverifikasi untuk agen berikutnya (branch V5 aktif)

**Titik awal yang sudah di-commit:** `feat/warung-bakso-psikologi-v5-dialogue` pada `170899b6d1fa89b1e08a6c0144c6f45899d5fb3f` berisi fondasi `S22`, runtime opt-in `S23`, Dashboard, 346 tes lulus, serta audit visual 270/591/1080 px. Commit fondasi sebelumnya `2669abb` juga sudah berada di branch ini. `main` belum menerima V5. Video mock 30 detik ada hanya di `recordings/` lokal dan tidak masuk Git. Bagian `S23` di STATUS menyatakan kemampuan yang sudah ada pada kode; itu **bukan** bukti bahwa seluruh narasi §3–6 atau syarat UAT §8 telah terpenuhi.

**Cara mengambil pekerjaan:** lanjutkan branch aktif ini dari `origin` (`git fetch origin`, lalu `git switch feat/warung-bakso-psikologi-v5-dialogue` bila sudah ada lokal, atau `git switch --track origin/feat/warung-bakso-psikologi-v5-dialogue` bila belum). Jangan membuat implementasi V5 kedua dari `main`, mencampur perubahan workspace lain, merge, atau menghapus branch tanpa keputusan pemilik. Setiap perubahan kode mengikuti TDD dan aturan commit/push/cek SHA di `AGENTS.md`; build dan tes tetap Windows lokal, tanpa `gh run`. Gunakan simulator/mock untuk tes; jangan commit `logs/`, `recordings/`, kredensial, atau data penonton nyata. Versi/SRS/tes kontrak diubah hanya jika kontrak runtime berubah.

### Pekerjaan tersisa, menurut dependensi

| Urutan | Bukti perilaku saat ini | Selisih terhadap plan | Berkas utama | Syarat lulus untuk agen berikutnya |
|---|---|---|---|---|
| **R1 — Ajakan gift dan pacing yang benar** (`P15/S23`) | `play.ts` mencoba `SOFT_CTA` setiap ≥180 dtk; `director.ts` menghitung semua `SOFT_CTA` sebagai ajakan gift. Bank `SOFT_CTA` mencampur follow, kunjungan ulang, dan Mawar. | Ajakan belum dipilih berdasarkan Hype 85%, drama yang relevan, atau penonton yang kembali; rasio 3:1 belum membedakan *gift CTA* dari follow/gratis. Rumus kejenuhan masih proksi jumlah ucapan, bukan kepadatan durasi TTS yang ditulis di §2. | `games/warung-bakso/{play,director,dialogue-seed,dialogue-engine}.ts`, `apps/server/tts.ts`, tes baru/fokus | Tes waktu game 10 menit membuktikan urutan hiburan → ajakan halus, batas ≥3 hiburan per ajakan **gift yang benar-benar diucapkan**, jeda 90 dtk saat jenuh, pemicu Hype/ulang pesan tanpa membanjiri layar, dan mode V5 OFF tetap identik. Teks ajakan menjelaskan reaksi hiburan tanpa janji hadiah/tekanan. |
| **R2 — Enam drama, gelar, dan naskah kontekstual** (`P15/S23`) | `random-events.ts` menampilkan keenam judul selama 30 dtk; satu LIKE/GIFT/COMMENT sering langsung menutup cerita. `play.ts` memberi gelar, tetapi kategori `EGO_SPARK`, `CROWN_COUP`, `SNIPING` belum dipanggil. Aksen visual lima drama bersifat sederhana; Corgi memakai rig lama. | Target seperti 30 tap untuk Koki Ngantuk, misi gabungan 80 tap + follow, jalan pintas gift, atribusi nama pahlawan, dan resolusi per cerita belum ada. Badge naik tanpa sanjungan khusus; contoh naskah §6 dan sasaran fragmen kombinatorial belum seluruhnya tercermin di bank. | `games/warung-bakso/{random-events,play,dialogue-seed}.ts`, `apps/renderer/{random-events-visual,hud,index}.ts`, `tests/sanjung-v5.test.ts` | Tes deterministik untuk keenam jenis: syarat gratis dan gift masing-masing, ambang kumulatif, satu penutupan saja, teks keberhasilan/kedaluwarsa, identitas penyumbang yang aman, pause/reset/gift aktif, serta sanjungan gelar/kudeta/snip yang tidak menggandakan skor. Audit visual tetap lolos. Kembangkan bank secukupnya agar variasi dan naskah §6 nyata, bukan hanya angka kombinasi teoretis. |
| **R3 — Kontrol, editor, dan bukti audiovisual** (`P13/P15/S20/S23`) | Dashboard bisa menyalakan V5, gaya, JOIN, drama, duet, jeda drama, dan mengelola entri. JOIN memakai cooldown tetap 20 dtk. Video mock 30 dtk `--sanjung-v5` hanya video, sedangkan tes duet memakai provider TTS tiruan. | §8 meminta cooldown JOIN dapat diubah operator, statistik variasi bank, zero-scroll pada 1440×900 dan 1366×768, dan rekaman yang benar-benar memperdengarkan Ardi/Gadis. Belum ada bukti subtitle 100% sinkron dengan suara pada perangkat target atau pemunculan drama di video 30 dtk. | `apps/dashboard/games/warung-bakso/sanjung-panel.tsx`, `games/warung-bakso/preset.ts`, `apps/{renderer,server}/tts.ts`, `scripts/{record-eval,check-ui-symmetry}.mjs`, tes Dashboard/TTS | Kontrol JOIN dan statistik bank diuji tanpa restart; audit Dashboard dua ukuran serta layar game 270/591/1080 px lulus tanpa overlap. Rekaman evaluasi lokal berdurasi 30 dtk dengan audio dua peran dan satu drama yang dipercepat khusus simulator memperlihatkan teks sesuai ujaran. Validasi suara Azure/Edge/Browser asli serta OBS dilabeli UAT bila belum tersedia. |
| **R4 — Baseline, UAT LIVE, dan keputusan rilis** (`P15/S23/U09`) | `chat-eval.ts` mengumpulkan agregat V5 dalam RAM; tes lokal 346/346 lulus. Belum ada sesi LIVE V5, payload `member` asli, baseline V4 yang sebanding, atau A/B 60 menit. | Target KPI §8 Fase 6 dan kompatibilitas TikFinity/LIVE Studio belum dapat diklaim lulus. Agregat saat ini belum merupakan laporan perbandingan yang dapat ditinjau pemilik; penggunaan ID untuk hitung pengguna unik tetap hanya RAM. | `apps/server/chat-eval.ts`, `docs/{STATUS,MANUAL_TESTING,PERFORMANCE}.md`, hasil uji lokal di luar Git | Pemilik menjalankan baseline V4 dan V5 dengan durasi/kondisi terdokumentasi, memeriksa JOIN/gift/duet/teks/30 FPS di Windows LIVE Studio, lalu meninjau enam KPI 60 menit dan masalahnya. Jika target tak tercapai, ulangi fase terkait; jangan menulis “100%” atau merge dari tes simulator saja. |

**Rincian eksekusi per fase:**

1. **R1:** tulis tes gagal untuk empat keadaan: momen Hype mendekati penuh, pelanggan pesan kedua, drama yang menawarkan aksi gratis/gift, serta ruangan yang sudah jenuh. Pisahkan intent `gift`, `follow`, dan `free` pada pemilihan naskah dan penghitungan Director; jangan menghitung kalimat “temani kami lagi” sebagai permintaan gift. Tentukan prioritas satu ucapan saat beberapa pemicu datang bersamaan, cek jeda global dan batas panjang 55/78 karakter, lalu ulang simulasi 10 menit. Jangan mengubah skor atau menjanjikan hadiah.
2. **R2:** uji per drama dengan sumber random tetap. Simpan progres dan kontribusi sesuai cerita (misalnya 30 tap, 80 tap + follow, atau gift sebagai jalan pintas ketika memang disebut dalam naskah); satu event tidak boleh menyelesaikan ambang kumulatif besar. Tampilkan penutup sukses/timeout serta sorotan nama hanya untuk event yang valid. Panggil kategori `EGO_SPARK`, `CROWN_COUP`, `SNIPING` pada transisi yang nyata; jelaskan di tes kapan sanjungan ditahan oleh prioritas gift/TTS. Pastikan animasi/bendera efek dilepas ketika drama selesai, pause, reset, atau V5 dimatikan.
3. **R3:** tambahkan kontrol cooldown JOIN sesuai batas produk yang disetujui pemilik dan statistik bank yang berasal dari data nyata, bukan angka dekoratif. Tes penyimpanan serta perubahan live tanpa reset; cek Dashboard 1440×900 dan 1366×768. Untuk bukti suara, rekam playback lokal yang benar-benar memiliki stream audio, cek metadata dengan `ffprobe`, dengarkan potongan koki/Gadis, dan cocokkan teks yang aktif dengan ujaran. Jangan menyebut mock TTS atau WebM senyap sebagai bukti kualitas suara OBS.
4. **R4:** tetapkan definisi pembilang/penyebut enam KPI sebelum membandingkan dua sesi. Simpan hanya agregat anonim yang diizinkan; catat waktu sesi, mode, versi/commit, jumlah event diterima/ditolak, FPS/RAM, dan gangguan koneksi di luar Git. Baseline V4 dikumpulkan sebelum menilai V5; jalankan UAT 60 menit pada kondisi sebanding. Tandai setiap KPI lulus/gagal/belum terukur secara terpisah; hasil di bawah target memicu perbaikan dan uji ulang, bukan klaim keberhasilan.

**Urutan kerja:** R1 → R2 → R3 → R4. R1 dan R2 boleh dipisah menjadi commit kecil dengan tes perilaku sebelum implementasi; R3 mengintegrasikan hasilnya sebelum rekaman. Siapkan daftar UAT R4 sejak awal, tetapi kumpulkan baseline sebelum menilai dampak V5. Setelah setiap commit, perbarui `docs/STATUS.md` dengan ID kebutuhan, berkas, perintah/hasil tes, batasan dan satu langkah berikutnya. Jalankan gerbang akhir Windows lokal: `pnpm check`, `pnpm test`, `pnpm build`, `pnpm run e2e`, `node scripts/check-ui-symmetry.mjs`, `npm run audit:interactions warung-bakso`; rekam video hanya di `recordings/`.

**Keputusan yang tetap pada pemilik:** pengaktifan V5/JOIN pada LIVE, penggunaan provider TTS/OBS, jadwal dan kondisi sesi A/B, penerimaan kualitas artistik, dan merge ke `main`. Agen boleh menyelesaikan R1–R3 secara lokal berdasarkan target naskah §3–6 tanpa menunggu izin rutin. Bila dua target dalam MD saling bertentangan atau perlu mengubah janji produk, catat pilihan serta dampaknya di PRD/SRS dan minta keputusan pemilik sebelum menetapkan kontrak baru.

**Instruksi siap kirim ke agen berikutnya:** “Buka `README.md`, bagian terbaru `docs/STATUS.md`, lalu §8A dari `docs/plans/warung-bakso-psikologi-interaksi-dan-database-komentar.md` pada branch `feat/warung-bakso-psikologi-v5-dialogue`. Kerjakan R1 sampai syarat lulusnya terbukti; jangan mengulang fondasi `S22/S23` atau mengambil R2 sebelum R1 stabil. Patuhi `AGENTS.md`: tes perilaku dahulu, build/tes Windows lokal, review diff, perbarui STATUS, commit/push ke branch yang sama, cocokkan SHA origin, dan jangan merge ke main. Laporkan selisih aktual, teks ajakan yang tampil, tes dan batasan. Semua keputusan LIVE/merge saya tentukan.”

---

## 9. Referensi Riset & Sumber Internet

1. **Zhang, Z., & Liu, F. (2024).** *Gift-giving intentions in pan-entertainment live streaming: Based on social exchange theory.* PLOS One, 19(1): e0296908. [PMC10793923](https://pmc.ncbi.nlm.nih.gov/articles/PMC10793923/) — Membuktikan pengaruh signifikan *viewer self-presentation* ($\beta=0.212$), *parasocial interaction* ($\beta=0.209$), *expertise/hiburan* ($\beta=0.209$), dan *attractiveness* ($\beta=0.161$) pada pengguna TikTok.
2. **Cao, J., Zhang, G., Liu, D., & Shang, M. (2022).** *Influencing factors of users' shift to buying expensive virtual gifts in live streaming: Empirical evidence from China.* Frontiers in Psychology, 13: 997651. [Frontiers](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2022.997651/full) — Membuktikan peran *verbal intimacy*, *virtual physical intimacy*, *immediate interaction anxiety*, serta efek moderasi negatif dari *information overload*.
3. **MDPI Sustainability (2020).** *Using Virtual Gifts on Live Streaming Platforms as a Sustainable Engagement Mechanism.* [MDPI 2071-1050/12/9/3783](https://www.mdpi.com/2071-1050/12/9/3783) — Membuktikan bahwa *online visibility* pemberian gift secara langsung meningkatkan *self-esteem* penonton dan loyalitas terhadap arahan host.
4. **Emotional Attachment and Virtual Gift-Giving in Live-Streaming (2026).** *PLS-SEM pada 392 pengguna live streaming Indonesia.* [ESJ / ResearchGate](https://www.researchgate.net/publication/415274316_Beyond_Transactions_Emotional_Attachment_and_Virtual_Gift-Giving_in_Live-Streaming) — Menunjukkan bahwa interaksi sosial tidak langsung memicu gift secara mekanis, melainkan dimediasi oleh *emotional attachment* (ikatan emosional & rasa dihargai).
5. **Cialdini, R. B. (2021).** *Seven Principles of Persuasion (Liking, Reciprocity, Social Proof, Unity, Scarcity, Authority, Consistency).* [Influence at Work](https://www.influenceatwork.com/7-principles-of-persuasion/) — Dasar hukum timbal balik (*Reciprocity*), pujian (*Liking*), dan identitas suku (*Unity*).
6. **Psychological Mechanisms in Video Game Monetization & Random Reward Mechanisms (Grabarczyk 2018; PMC 2026).** [PMC13371737](https://pmc.ncbi.nlm.nih.gov/articles/PMC13371737/) — Dampak unsur acak (*randomness*) terhadap motivasi jangka panjang, *arousal*, dan durasi sesi.
7. **TikTok LIVE Gift Games: What TikTok's Rules Say (Nov 2026) & Pembaruan Community Guidelines (Sept 2025/2026).** [TikLive Games](https://tiklivegames.io/articles/tiktok-live-gift-game-rules) · [Mashable](https://mashable.com/article/tiktok-community-guidelines-update-september-2025) — Batas aman ajakan gift ramah, larangan *gambling/raffle*, tanggung jawab moderasi *voice-to-text*, dan pentingnya kehadiran host.
8. **Interactive Live Stream Games Engagement Guide (2025/2026).** [VideoSDK](https://www.videosdk.live/developer-hub/ils/interactive-live-stream-games) — Best practice jalur gratis + berbayar yang sinkron dan *real-time feedback loop* untuk memperpanjang *watch time*.
