/** Bank V5 Fase 1. Data ini hanya dipakai oleh Warung Bakso; belum mengubah ucapan LIVE. */
export const dialogueCategories = [
  'JOIN', 'LIKE', 'LIKE_STREAK', 'SERVE', 'SERVE_LOYAL',
  'FOLLOW', 'SHARE', 'GIFT_SMALL', 'GIFT_MID', 'GIFT_SULTAN'
] as const
export type DialogueCategory = typeof dialogueCategories[number]
export type DialogueSlot = 'A' | 'B' | 'C' | 'D'

export type DialogueEntry = {
  id: string
  category: DialogueCategory
  subIntent: string
  template: string
  replyTemplate?: string
  speaker: 'chef' | 'customer' | 'duet'
  tone: 'warm' | 'flattery' | 'comedy' | 'hype'
  roomBand: 'any' | 'quiet' | 'normal' | 'hype'
  weight: number
  cooldownSec: number
  enabled: boolean
  source: 'seed' | 'custom'
}
export type DialogueFragment = {
  id: string
  category: DialogueCategory
  slot: DialogueSlot
  text: string
  compatTag: 'warm' | 'hype'
  enabled: boolean
}

type Spec = {
  category: DialogueCategory
  tone: DialogueEntry['tone']
  tag: DialogueFragment['compatTag']
  openings: readonly string[]
  closings: readonly string[]
  praise?: readonly string[]
  scene?: readonly string[]
}

const specs: readonly Spec[] = [
  {category:'JOIN',tone:'warm',tag:'warm',
    openings:['Halo Kak {name},','Eh Kak {name} datang,','Selamat mampir {name},','Wih {name} hadir,','Merapat Kak {name},'],
    closings:['warung jadi hangat!','senang kamu di sini!','duduk santai dulu ya!'],
    praise:['{name} bawa aura cerah,','{name} bikin kami senyum,','{name} tamu istimewa,','{name} datang pas waktu,','{name} teman baru kami,'],
    scene:['panci ikut riang.','suasana tambah akrab.','kursi terasa hangat.','koki menyambut ramah.','warung jadi ceria.']},
  {category:'LIKE',tone:'flattery',tag:'warm',
    openings:['Mantap Kak {name},','Wih {name},','Terima kasih {name},','Hebat {name},','Salut Kak {name},'],
    closings:['jempolmu bikin ramai!','uap bakso ikut naik!','warung makin ceria!'],
    praise:['{name} jempol sakti,','{name} bikin warung hidup,','{name} paling semangat,','{name} rajin tap layar,','{name} teman baik kami,'],
    scene:['uap ikut menari.','koki ikut tersenyum.','lampu terasa terang.','meja jadi meriah.','panci makin hangat.']},
  {category:'LIKE_STREAK',tone:'hype',tag:'hype',
    openings:['Wah {name},','Gokil Kak {name},','Jempol sakti {name},','Heboh banget {name},','Luar biasa {name},'],
    closings:['tap-tapnya mantap!','warung ikut bersorak!','energinya menular!'],
    praise:['{name} jempol sakti,','{name} kuat tap-tap,','{name} bikin heboh,','{name} penuh energi,','{name} juara tap,'],
    scene:['panci ikut goyang.','koki ikut semangat.','warung bersorak.','uap makin tinggi.','meja jadi ramai.']},
  {category:'SERVE',tone:'warm',tag:'warm',
    openings:['Siap {name},','Nah Kak {name},','Untuk {name},','Pesanan {name},','Monggo {name},'],
    closings:['{menu} hangat siap!','{menu} baru matang!','{menu} spesial datang!'],
    praise:['{name} seleranya mantap,','{name} pilihannya pas,','{name} tamu kesayangan,','{name} bikin koki semangat,','{name} siap makan enak,'],
    scene:['{menu} sudah siap.','kuahnya masih hangat.','porsinya pas sekali.','koki tersenyum lebar.','meja menyambutmu.']},
  {category:'SERVE_LOYAL',tone:'flattery',tag:'warm',
    openings:['Balik lagi {name},','Langganan {name},','Wih {name} datang,','Kak {name} setia,','Kursi {name} siap,'],
    closings:['makasih sudah kembali!','warung selalu menunggu!','{menu} spesial menanti!'],
    praise:['{name} pelanggan setia,','{name} teman lama kami,','{name} selalu dinanti,','{name} tahu rasa enak,','{name} bikin koki senang,'],
    scene:['kursi sudah siap.','kuah masih hangat.','panci ikut senang.','meja menyambutmu.','koki tersenyum.']},
  {category:'FOLLOW',tone:'warm',tag:'warm',
    openings:['Hore {name},','Makasih Kak {name},','Selamat datang {name},','Wih {name} follow,','Salam hangat {name},'],
    closings:['resmi Warga Warung!','lampu ikut menyala!','senang jadi temanmu!'],
    praise:['{name} resmi teman kami,','{name} bikin kami senang,','{name} Warga Warung baru,','{name} bawa kabar baik,','{name} hadir lebih dekat,'],
    scene:['lampu ikut menyala.','suasana tambah akrab.','koki melambaikan tangan.','panci ikut bersinar.','warung tambah hangat.']},
  {category:'SHARE',tone:'flattery',tag:'warm',
    openings:['Makasih {name},','Wih Kak {name},','Baik sekali {name},','Salut buat {name},','Hore {name},'],
    closings:['sudah ajak teman!','warung jadi ramai!','berbagi senyum hari ini!'],
    praise:['{name} suka berbagi,','{name} teman baik,','{name} bawa kabar,','{name} ajak teman,','{name} bikin akrab,'],
    scene:['warung makin ramai.','koki ikut senyum.','panci ikut hangat.','semua menyapa.','meja jadi ceria.']},
  {category:'GIFT_SMALL',tone:'flattery',tag:'warm',
    openings:['Makasih {name},','Wih Kak {name},','Hormat buat {name},','Salut {name},','Terharu nih {name},'],
    closings:['{gift} bikin kami senyum!','{gift} terasa istimewa!','{gift} disambut hangat!'],
    praise:['{name} baik sekali,','{name} bikin koki senyum,','{name} membawa kejutan,','{name} teman istimewa,','{name} murah hati,'],
    scene:['{gift} bikin meriah.','panci ikut berdansa.','warung mengucap makasih.','koki menunduk hormat.','semua ikut bersorak.']},
  {category:'GIFT_MID',tone:'hype',tag:'hype',
    openings:['Wah {name},','Hebat Kak {name},','Meriah nih {name},','Hormat {name},','Gokil {name},'],
    closings:['{gift} bikin heboh!','warung ikut bersorak!','aksinya keren sekali!'],
    praise:['{name} keren sekali,','{name} bikin heboh,','{name} tamu hebat,','{name} bawa kejutan,','{name} bikin meriah,'],
    scene:['panci ikut joget.','semua bersorak.','warung berkilau.','koki terpukau.','meja ikut riang.']},
  {category:'GIFT_SULTAN',tone:'hype',tag:'hype',
    openings:['Sultan {name} hadir,','Hormat Kak {name},','Luar biasa {name},','Heboh banget {name},','Panggung buat {name},'],
    closings:['warung meriah sekali!','{gift} disambut megah!','semua ikut bersorak!'],
    praise:['{name} tamu utama,','{name} penuh wibawa,','{name} bintang warung,','{name} sultan hebat,','{name} bikin takjub,'],
    scene:['semua bersorak.','koki memberi hormat.','warung berkilau.','panci ikut menari.','meja jadi panggung.']}
]

/** 10 kategori × (5 pembuka × 3 penutup) = 150 kalimat terkurasi. */
export const seedDialogueEntries: readonly DialogueEntry[] = specs.flatMap(spec =>
  spec.openings.flatMap((opening, i) => spec.closings.map((closing, j) => ({
    id: `${spec.category.toLowerCase()}_${String(i * 3 + j + 1).padStart(3, '0')}`,
    category: spec.category,
    subIntent: `p${i}_c${j}`,
    template: `${opening} ${closing}`,
    speaker: 'chef' as const,
    tone: spec.tone,
    roomBand: 'any' as const,
    weight: 10,
    cooldownSec: 180,
    enabled: true,
    source: 'seed' as const
  })))
)

/** Empat slot pada setiap kategori; setiap frasa punya tag keserasian. */
export const seedDialogueFragments: readonly DialogueFragment[] = specs.flatMap(spec => {
  const slots: readonly [DialogueSlot, readonly string[]][] = [
    ['A', ['Wih,','Nah,','Asyik,','Hore,']],
    ['B', spec.praise ?? []],
    ['C', spec.scene ?? []],
    ['D', spec.category === 'SERVE' ? ['Selamat makan!','Monggo, Kak!','Semoga suka!']
      : spec.category === 'JOIN' ? ['Selamat datang!','Monggo, Kak!','Betah ya!']
      : spec.category === 'GIFT_SMALL' ? ['Terima kasih!','Hormat kami!','Hangat sekali!']
      : ['Makasih ya!','Senang sekali!','Salam hangat!']]
  ]
  return slots.flatMap(([slot, texts]) => texts.map((value, i) => ({
    id: `${spec.category.toLowerCase()}_${slot.toLowerCase()}_${i+1}`,
    category: spec.category,
    slot,
    text: value,
    compatTag: spec.tag,
    enabled: true
  })))
})
