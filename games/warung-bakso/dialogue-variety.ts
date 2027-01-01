import type {BuiltInTone, DialogueCategory, DialogueEntry} from './dialogue-seed.ts'

type Tone = BuiltInTone
const leads: Record<Tone, readonly string[]> = {
  warm: ['Nah,', 'Baik,', 'Siap,', 'Begini,', 'Oke,'],
  flattery: ['Wah,', 'Salut,', 'Hebat,', 'Keren,', 'Istimewa,'],
  comedy: ['Eh,', 'Wih,', 'Nih,', 'Yuk,', 'Sip,'],
  hype: ['Wuih,', 'Mantap,', 'Asyik,', 'Gas,', 'Hore,']
}
const tones = Object.keys(leads) as Tone[]
const sensitiveLeads: Record<Tone, readonly string[]> = {
  warm: ['Sebentar,', 'Hmm,', 'Baiklah,', 'Begini,', 'Oke,'],
  flattery: ['Wah,', 'Ya ampun,', 'Eh,', 'Aduhai,', 'Rupanya,'],
  comedy: ['Eits,', 'Waduh,', 'Woi,', 'Aduh,', 'Lho,'],
  hype: ['Wuih,', 'Astaga,', 'Heboh,', 'Gawat,', 'Ramai,']
}
const sensitiveCategories = new Set<DialogueCategory>(['DINE_AND_DASH','BURONAN_RETURN','BAKSO_FOLLOW_REQUIRED','VIP_EXIT','ORDER_ACTIVE'])

/** Exact seed sentences retired from the simulator; custom operator entries stay untouched. */
export const retiredDialogueVarietyTemplates = [
  'Mantap, rebutan takhta Sultan dimulai di warung.',
  'Wuih, cerita rebutan takhta Sultan selesai dulu.'
] as const
const retiredDialogueVarietyTemplateSet = new Set<string>(retiredDialogueVarietyTemplates)

// Inti kalimat ditulis per kejadian; awalan memberi empat pembawaan koki tanpa mengubah fakta game.
const cores: Partial<Record<DialogueCategory, readonly string[]>> = {
  OTHER_OFF_MENU: ['{name}, menu itu belum tersedia.', 'Warung ini menyajikan bakso, {name}.', '{name}, coba lihat Buku Menu warung.', 'Pilihan itu belum ada di sini, {name}.', 'Koki baru menyiapkan bakso, {name}.'],
  OTHER_HOW_TO: ['{name}, ketik BAKSO untuk pesan.', 'Cara mainnya mudah, {name}: ketik BAKSO.', '{name}, lihat perintah di Buku Menu.', 'Mau ikut, {name}? Ketik BAKSO.', 'Koki siap menerima pesanan {name}.'],
  OTHER_GREET_BYE: ['Halo {name}, selamat mampir.', 'Hai {name}, senang bertemu.', 'Sampai jumpa lagi, {name}.', 'Terima kasih sudah datang, {name}.', '{name}, semoga harimu menyenangkan.'],
  OTHER_PRAISE: ['Terima kasih, {name}.', 'Senang kamu suka suasananya, {name}.', 'Koki menghargai kata baikmu, {name}.', 'Makasih sudah menemani, {name}.', 'Wah, {name} ikut tersenyum hari ini.'],
  OTHER_RANDOM_SAFE: ['Koki mendengar kamu, {name}.', 'Warung ramai obrolan hari ini, {name}.', 'Seru juga ceritamu, {name}.', 'Koki ikut tersenyum, {name}.', 'Asyik, {name} mampir di sini.'],
  JOIN: ['{name} datang, kursi dekat panci sudah siap.', '{name} mampir, koki langsung menyapa.', 'Warung makin hangat sejak {name} tiba.', '{name} hadir pas kuah baru mengepul.', 'Ada {name} di pintu, silakan masuk.'],
  JOIN_RETURN: ['{name} kembali, koki ingat wajahmu.', 'Kursi langganan {name} sudah menunggu.', '{name} mampir lagi, senang bertemu.', 'Panci menyambut kedatangan {name} lagi.', 'Warung terasa akrab saat {name} kembali.'],
  ORDER_ACTIVE: ['{name}, pesananmu masih dalam antrean.', 'Koki sedang menyiapkan mangkuk {name}.', '{name}, kuahnya sedang kami panaskan.', 'Pesanan {name} sudah tercatat, tunggu ya.', 'Sebentar {name}, baksonya sedang disiapkan.'],
  ORDER_ONE: ['Satu mangkuk untuk {name} masuk.', 'Koki siapkan satu porsi buat {name}.', '{name}, satu pesanan sudah tercatat.', 'Mangkuk pertama {name} segera disiapkan.', 'Satu bakso hangat buat {name}, siap.'],
  LIKE: ['Jempol {name} bikin koki tersenyum.', 'Makasih {name}, satu tap terasa hangat.', '{name} ikut meramaikan meja warung.', 'Ada like dari {name}, uap ikut menari.', 'Koki melihat dukungan {name}, terima kasih.'],
  LIKE_STREAK: ['Tap {name} berturut-turut, koki semangat.', 'Jempol {name} ramai, panci ikut riang.', '{name} memberi like lagi, terima kasih.', 'Deretan tap {name} bikin warung ceria.', 'Koki salut pada semangat {name} hari ini.'],
  SERVE: ['{menu} untuk {name} sudah hangat.', 'Mangkuk {menu} tiba di meja {name}.', '{name}, {menu} pesananmu sudah siap.', 'Kuah {menu} buat {name} masih mengepul.', 'Koki antar {menu} untuk {name}.'],
  SERVE_LOYAL: ['{name}, {menu} langgananmu sudah siap.', 'Koki ingat selera {name}: {menu}.', '{menu} buat {name} tiba lagi.', 'Mangkuk kesukaan {name} sudah hangat.', 'Pelanggan setia {name} dapat {menu} hangat.'],
  FOLLOW: ['{name} jadi teman warung, selamat datang.', 'Koki senang {name} ikut menyapa lagi.', '{name} kini mengikuti kabar warung.', 'Salam hangat buat teman baru, {name}.', 'Kursi warung selalu terbuka untuk {name}.'],
  SHARE: ['{name} mengajak teman mampir, makasih.', 'Kabar warung dibawa {name} ke teman.', 'Terima kasih {name} sudah berbagi.', 'Warung terasa akrab berkat {name}.', 'Koki titip salam buat teman {name}.'],
  GIFT_SMALL: ['Hadiah {gift} dari {name} kami terima.', '{name} mengirim {gift}, koki tersenyum.', 'Terima kasih {name} atas {gift}.', '{gift} tiba, salam hangat untuk {name}.', 'Koki mengangguk senang pada {name}.'],
  GIFT_MID: ['{gift} dari {name} bikin meja ramai.', 'Koki beri salam untuk {name} dan {gift}.', '{name} membawa {gift}, panggung menyala.', 'Hadiah {gift} tiba, terima kasih {name}.', 'Warung meriah setelah {gift} dari {name}.'],
  GIFT_SULTAN: ['{gift} dari {name} hadir di tengah warung.', 'Panggung bersinar untuk {name} dan {gift}.', '{name} mengirim {gift}, koki terpana.', 'Terima kasih {name}, {gift} jadi sorotan.', 'Warung bersorak menyambut {gift} dari {name}.'],
  EGO_SPARK: ['FEVER aktif, koki memasak lebih cepat.', 'Poin ganda menyala, panci ikut riang.', 'Warung masuk FEVER, kuah tetap hangat.', 'Koki melihat FEVER, gerak jadi cepat.', 'Sesi FEVER membuat meja tambah meriah.'],
  CROWN_COUP: ['{name} naik jadi Sultan, koki menyimak.', '{name} memimpin papan warung sekarang.', 'Papan bergerak, {name} jadi pemimpin.', 'Gelar Sultan kini milik {name}.', 'Koki beri hormat pada Sultan {name}.'],
  SNIPING: ['Papan Sultan bergerak di saat terakhir.', 'Peringkat berubah tipis, koki terkejut.', 'Akhir sesi membawa kejutan di papan.', 'Pemimpin baru muncul menjelang akhir.', 'Koki melihat selisih makin tipis.'],
  RANDOM_EVENT: ['Ada kejadian kecil di dekat panci.', 'Warung punya cerita baru sore ini.', 'Koki melihat sesuatu bergerak di meja.', 'Suasana warung mendadak berubah lucu.', 'Hari ini panci membawa kejutan.'],
  IDLE_FUN: ['Kursi kosong siap untuk tamu baru.', 'Kuah masih hangat, koki menunggu.', 'Ada meja santai di dekat panci.', 'Koki merapikan mangkuk sambil menyapa.', 'Warung tenang, uap bakso tetap naik.'],
  PANTUN: ['Kuah hangat di atas meja, {name} mampir hati ceria.', 'Beli bakso dekat jendela, {name} datang membawa tawa.', 'Panci mengepul menjelang senja, salam hangat untuk {name}.', 'Mangkuk diisi kuah merona, {name} hadir suasana ceria.', 'Duduk santai di kursi kayu, {name} disapa koki dulu.'],
  PAY_HONEST: ['{name} sudah bayar, koki berterima kasih.', 'Pembayaran {name} beres, salam hangat.', 'Mangkuk {name} lunas, sampai bertemu.', 'Terima kasih {name}, catatan sudah lunas.', 'Koki menerima bayaran {name} dengan senyum.'],
  DINE_AND_DASH: ['{name} kabur, koki mengangkat centong.', 'Mangkuk {name} belum dibayar, koki mengejar.', '{name} lari, sandal tertinggal di meja.', 'Koki memanggil {name} dari depan warung.', 'Catatan {name} belum lunas, koki menyusul.'],
  DASH_RESCUE: ['{rescuer} melunasi mangkuk {name}.', 'Koki berterima kasih pada {rescuer}.', '{name} ditraktir {rescuer}, catatan beres.', '{rescuer} membantu {name} kembali tenang.', 'Berkat {rescuer}, mangkuk {name} lunas.'],
  BURONAN_RETURN: ['{name} kembali, koki masih ingat catatan.', 'Kursi {name} ada, urusan lama belum beres.', '{name} mampir lagi, koki mengangkat alis.', 'Panci mengenali {name} dari kunjungan lalu.', 'Koki menyapa {name}, semoga hari ini lunas.'],
  BURONAN_REDEEM: ['Catatan {name} lunas, koki lega.', '{name} menebus tagihan, statusnya bersih.', 'Koki berterima kasih pada {name} yang lunas.', 'Nama {name} kembali bersih di buku warung.', 'Urusan {name} beres, selamat datang lagi.'],
  BAKSO_FOLLOW_REQUIRED: ['{name}, dua order awal habis; ikuti dulu ya.', '{name}, lanjut pesan setelah follow warung.', 'Dua porsi awal tercatat, {name}; follow dulu.', '{name}, jatah awal selesai; ikuti lalu pesan.', 'Koki tunggu status follow {name} untuk lanjut.'],
  VIP_ACCESS_EXPLAIN: ['{name}, meja VIP opsional lewat gift unggulan.', 'Gift dari Daftar 6 membuka meja VIP untuk {name}.', '{name}, main gratis tetap ada; VIP itu pilihan.', 'Meja VIP bisa dibuka gift unggulan, {name}.', 'Kalau ingin VIP, {name} bisa pilih salah satu gift unggulan.']
}

const intentSpecific = new Set<DialogueCategory>(['ROUTINE_SUMMARY','CHAT_GIMMICK','SOFT_CTA','VIP_ACCESS','VIP_ORDER','VIP_EXIT','MICRO_CHALLENGE','DRAMA_EVENT','INTERACTION_RESULT'])

function eventCores(category: DialogueCategory, intent: string): readonly string[] {
  if (category === 'ROUTINE_SUMMARY') {
    if (intent === 'likes_only') return ['{count} like masuk, terima kasih semua.', 'Koki mencatat {count} like hari ini.', '{count} tap membuat warung ramai.', 'Terima kasih untuk {count} like.', 'Panci ikut riang melihat {count} like.']
    if (intent === 'orders_only') return ['{orders} porsi tersaji untuk {namesBatch}.', 'Koki mengantar {orders} mangkuk.', '{namesBatch} menikmati {orders} porsi.', 'Sebanyak {orders} sajian sudah siap.', 'Terima kasih {namesBatch}, {orders} porsi selesai.']
    return ['{count} like dan {orders} sajian tercatat.', '{count} like menyertai {orders} sajian hari ini.', '{count} like dan {orders} sajian untuk {namesBatch}.', 'Koki senang: {count} like, {orders} sajian.', 'Terima kasih: {count} like, {orders} sajian.']
  }
  if (category === 'SOFT_CTA') {
    if (intent === 'gift') return ['Meja VIP opsional lewat gift unggulan.', 'Gift dari Daftar 6 membuka kursi VIP.', 'Kalau ingin VIP, cek pilihan gift unggulan.', 'Main gratis tetap bisa tanpa gift.', 'Kursi VIP adalah pilihan tambahan.']
    if (intent === 'follow') return ['Ikuti warung kalau ingin kabar berikutnya.', 'Mau jadi teman warung? Silakan follow.', 'Dua order awal gratis, lanjut setelah follow.', 'Follow warung kalau ingin kembali pesan.', 'Koki senang menyambut teman baru.']
    return ['Ketik BAKSO untuk pesan gratis.', 'Ada kursi kosong, ketik BAKSO ya.', 'Mau suasana baru? Pilih cuaca di chat.', 'Koki siap melayani pesanan berikutnya.', 'Tap layar kalau suka suasana warung.']
  }
  if (category === 'CHAT_GIMMICK') {
    if (intent === 'ngutang') return ['{name} bercanda soal kasbon, koki tertawa.', 'Buku kasbon koki ikut menoleh ke {name}.', '{name}, centong koki siap mengingatkan.', 'Koki dengar gurauan {name} soal utang.', 'Panci tertawa mendengar kasbon {name}.']
    if (intent === 'mie_ayam') return ['{name}, menu kami bakso hangat.', 'Koki dengar {name} mencari mie ayam.', 'Bakso urat tersedia untuk {name}.', '{name}, mau coba bakso mercon?', 'Mie ayam sebelah, bakso di sini ya {name}.']
    return ['{name}, menu bakso ada angka 1 sampai 4.', 'Ketik 1-4 untuk pilih bakso, {name}.', 'Menu urat, mercon, jumbo, komplit siap.', '{name}, lihat buku menu di atas warung.', 'Koki bantu {name} memilih bakso hari ini.']
  }
  if (category === 'VIP_ACCESS') return intent === 'opened'
    ? ['{name}, {seconds} detik VIP mulai saat duduk.', 'Kursi VIP {name} siap selama {seconds} detik.', '{seconds} detik VIP untuk {name} siap.', 'Akses VIP {name} tercatat {seconds} detik.', 'Koki siapkan {seconds} detik VIP {name}.']
    : ['Waktu VIP {name} bertambah {seconds} detik.', '{name}, kursi VIP bertambah {seconds} detik.', 'Waktu VIP {name} bertambah {seconds} detik lagi.', 'Koki perpanjang {seconds} detik untuk {name}.', 'Sesi VIP {name} bertambah {seconds} detik.']
  if (category === 'VIP_ORDER') return intent === 'received'
    ? ['Pesanan {menu} dari {name} masuk.', '{name}, koki siapkan {menu}.', 'Meja VIP {name} memesan {menu}.', '{menu} untuk {name} sedang disiapkan.', 'Koki mencatat {menu} pesanan {name}.']
    : ['{menu} untuk {name} sudah sampai.', '{name}, sajian VIP selesai diantar.', 'Koki mengantar {menu} ke {name}.', 'Mangkuk {name} selesai diantar.', '{menu} sampai di meja VIP {name}.']
  if (category === 'VIP_EXIT') return intent === 'manual'
    ? ['{name} pamit dari meja VIP.', 'Koki mengantar salam untuk {name}.', 'Kursi {name} kembali kosong.', 'Terima kasih sudah mampir, {name}.', '{name} keluar, sampai jumpa lagi.']
    : ['Waktu VIP {name} selesai.', 'Sesi meja {name} sudah berakhir.', 'Koki berterima kasih pada {name}.', 'Kursi VIP {name} siap berganti tamu.', '{name}, waktu duduk sudah usai.']
  if (category === 'INTERACTION_RESULT') return intent === 'clean_done'
    ? ['{name} membantu meja jadi bersih.', 'Mangkuk bersih berkat {name}.', 'Koki berterima kasih pada {name}.', 'Meja kinclong, bantuan {name} terasa.', 'Panci siap lagi setelah {name} membantu.']
    : ['Cuaca pilihan {name} kini {weatherNow}.', '{name} mengubah suasana jadi {weatherNow}.', 'Warung sekarang {weatherNow}, terima kasih {name}.', 'Pilihan cuaca {name} sudah aktif.', 'Koki melihat cuaca berubah: {weatherNow}.']
  const [kind, phase] = intent.match(/^(.*)_(open|progress|won|expired|success|ending)$/)?.slice(1) ?? [intent, 'open']
  const eventLabels: Record<string, string> = {
    sultan_rivalry: 'rebutan takhta Sultan',
    tap_wake: 'lomba tap layar',
    weather: 'voting cuaca',
    chef_sleepy: 'abang ngantuk',
    pedas: 'bakso pedas',
    joget: 'joget warung',
    clean: 'bersih meja',
    treat_warung: 'traktir warung',
    rush_hour: 'jam ramai',
    power_outage: 'lampu kedip'
  }
  const normalizedKind = kind.replaceAll('-', '_')
  const label = eventLabels[normalizedKind] ?? kind.replaceAll('_',' ').replaceAll('-',' ')
  if (phase === 'progress') return [`Tantangan ${label} tinggal {left} langkah.`, `Koki mencatat kemajuan ${label}.`, `{name} membantu tantangan ${label}.`, `${label} makin dekat selesai.`, `Terima kasih {name} sudah ikut ${label}.`]
  if (phase === 'won' || phase === 'success') return [`${label} berhasil, warung bersorak.`, `Tantangan ${label} sudah tuntas.`, `Koki senang melihat ${label} berhasil.`, `${label} selesai berkat teman warung.`, `Panci ikut merayakan ${label}.`]
  if (phase === 'expired' || phase === 'ending') return [`Cerita ${label} selesai dulu.`, `Koki menutup sesi ${label}.`, `Terima kasih sudah menemani ${label}.`, `${label} berakhir, panci tetap hangat.`, `Warung siap untuk cerita berikutnya.`]
  return [`${label} dimulai di warung.`, `Koki membuka cerita ${label}.`, `Panci bersiap untuk ${label}.`, `Ada kejadian ${label} hari ini.`, `Warung menyambut ${label}.`]
}

export function expandDialogueVariety(base: readonly DialogueEntry[]): DialogueEntry[] {
  const additions: DialogueEntry[] = []
  for (const category of [...new Set(base.map(entry => entry.category))]) {
    const originals = base.filter(entry => entry.category === category)
    const counts = Object.fromEntries(tones.map(tone => [tone, originals.filter(entry => entry.tone === tone).length])) as Record<Tone, number>
    const unique = new Set(originals.map(entry => entry.template))
    const core = cores[category]
    const keys = intentSpecific.has(category)
      ? [...new Set(originals.map(entry => category === 'SOFT_CTA' ? entry.ctaIntent ?? 'free' : entry.subIntent))]
        .filter(key => category !== 'ROUTINE_SUMMARY' || ['likes_only','orders_only','mixed'].includes(key))
      : []
    const usedByKeyTone = new Map<string,number>()
    for (let index = 0; unique.size < 100 || tones.some(tone => counts[tone] < 25); index++) {
      if (index > 1000) throw new Error(`Tidak cukup variasi untuk ${category}`)
      const key = keys[index % keys.length]
      const round = keys.length ? Math.floor(index / keys.length) : index
      const matching = key === undefined ? originals : originals.filter(entry => (category === 'SOFT_CTA' ? entry.ctaIntent ?? 'free' : entry.subIntent) === key)
      const selected = matching[round % matching.length]
      const missing = tones.filter(tone => !matching.some(entry => entry.tone === tone) && !usedByKeyTone.has(`${key}/${tone}`))
      const available = key === undefined ? tones : missing.length ? missing : tones
      const tone = [...available].sort((a,b) => counts[a] - counts[b] || tones.indexOf(a) - tones.indexOf(b))[0]
      const ordinalKey = `${key ?? category}/${tone}`
      const ordinal = usedByKeyTone.get(ordinalKey) ?? 0
      usedByKeyTone.set(ordinalKey,ordinal + 1)
      const lead = (sensitiveCategories.has(category) ? sensitiveLeads : leads)[tone][ordinal % 5]
      const messages = key === undefined ? core ?? [selected.template] : eventCores(category,key)
      const message = messages[Math.floor(ordinal / 5) % messages.length]
      const template = `${lead} ${message.replace(/^([A-Z][a-z])/u, first => first.toLowerCase())}`
      if (unique.has(template) || retiredDialogueVarietyTemplateSet.has(template)) continue
      unique.add(template)
      counts[tone]++
      additions.push({
        ...selected,
        id: `variety_${category.toLowerCase()}_${String(index + 1).padStart(3,'0')}`,
        subIntent: key === undefined ? category === 'EGO_SPARK' ? 'fever_active' : 'variety' : selected.subIntent,
        template,
        tone,
        weight: 18,
        cooldownSec: 45,
        source: 'seed'
      })
    }
  }
  return additions
}
