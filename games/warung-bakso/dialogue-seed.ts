import {expandDialogueVariety} from './dialogue-variety.ts'

/** Bank V5 Fase 1. Data ini hanya dipakai oleh Warung Bakso; belum mengubah ucapan LIVE. */
export const dialogueCategories = [
  'JOIN', 'JOIN_RETURN', 'ROUTINE_SUMMARY', 'ORDER_ACTIVE', 'ORDER_ONE', 'LIKE', 'LIKE_STREAK', 'SERVE', 'SERVE_LOYAL',
  'FOLLOW', 'SHARE', 'GIFT_SMALL', 'GIFT_MID', 'GIFT_SULTAN',
  'EGO_SPARK','CROWN_COUP','SNIPING','RANDOM_EVENT','IDLE_FUN','SOFT_CTA','PANTUN','CHAT_GIMMICK',
  'PAY_HONEST','DINE_AND_DASH','DASH_RESCUE','BURONAN_RETURN','BURONAN_REDEEM',
  'VIP_ACCESS','VIP_ORDER','VIP_EXIT','MICRO_CHALLENGE','DRAMA_EVENT','INTERACTION_RESULT',
  'BAKSO_FOLLOW_REQUIRED','VIP_ACCESS_EXPLAIN',
  'OTHER_OFF_MENU','OTHER_HOW_TO','OTHER_GREET_BYE','OTHER_PRAISE','OTHER_RANDOM_SAFE'
] as const
export type DialogueCategory = typeof dialogueCategories[number]
export type DialogueSlot = 'A' | 'B' | 'C' | 'D'
export type BuiltInTone = 'warm' | 'flattery' | 'comedy' | 'hype'
export type DialogueTone = BuiltInTone | (string & {})

export type DialogueEntry = {
  id: string
  category: DialogueCategory
  subIntent: string
  ctaIntent?: 'gift'|'follow'|'free'
  template: string
  replyTemplate?: string
  speaker: 'chef' | 'customer' | 'duet'
  tone: DialogueTone
  roomBand: 'any' | 'quiet' | 'normal' | 'hype'
  weight: number
  cooldownSec: number
  enabled: boolean
  source: 'seed' | 'custom'
  allowBanned?: boolean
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
  {category:'JOIN_RETURN',tone:'warm',tag:'warm',
    openings:['Kak {name} balik lagi,','Wah {name} mampir lagi,','Selamat datang lagi {name},'],
    closings:['senang ketemu lagi!','kursimu sudah menunggu!','warung kangen kamu!'],
    praise:['{name} teman lama warung,','{name} datang lagi,'],
    scene:['panci ikut senang.','koki menyapa hangat.']},
  {category:'ORDER_ACTIVE',tone:'warm',tag:'warm',
    openings:['Kak {name},','Sabar ya {name},','Tenang Kak {name},'],
    closings:['pesananmu masih diproses.','baksonya masih dalam antrean.','koki sedang siapkan kuahnya.'],
    praise:['Pesanan Kak {name} sudah masuk,'],
    scene:['tunggu sebentar ya.']},
  {category:'ORDER_ONE',tone:'warm',tag:'warm',
    openings:['Siap Kak {name},','Oke {name},','Baik Kak {name},'],
    closings:['satu mangkuk dulu ya!','koki siapkan satu porsi!','pesanan satu porsi masuk!'],
    praise:['Untuk Kak {name},'],
    scene:['satu mangkuk dulu ya.']},
  {category:'ROUTINE_SUMMARY',tone:'warm',tag:'warm',
    openings:['Mantap! {orders} porsi siap,'],closings:['buat {namesBatch}!'],
    praise:['{count} like,'],scene:['{orders} sajian.']},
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
    scene:['semua bersorak.','koki memberi hormat.','warung berkilau.','panci ikut menari.','meja jadi panggung.']},
  {category:'EGO_SPARK',tone:'flattery',tag:'warm',openings:['Kak {name},','Wih {name},','Salut {name},','Hebat {name},','Nah {name},'],
    closings:['auranya bikin cerah!','koki ikut bangga!','jadi bintang warung!'],praise:['{name} makin hebat,','{name} bawa semangat,','{name} bikin ceria,','{name} tampil keren,','{name} teman juara,'],scene:['koki ikut bangga.','semua ikut senyum.','meja jadi ceria.','panci makin hangat.','warung meriah.']},
  {category:'CROWN_COUP',tone:'hype',tag:'hype',openings:['Takhta berganti,','Wah {name},','Heboh sekali,','Hormat {name},','Panggung berubah,'],
    closings:['{name} memimpin!','warung ikut riang!','semua bersorak!'],praise:['{name} naik takhta,','{name} tampil hebat,','{name} pemimpin baru,','{name} jadi bintang,','{name} bikin kagum,'],scene:['semua bersorak.','lampu berkilau.','koki memberi hormat.','panci ikut menari.','warung meriah.']},
  {category:'SNIPING',tone:'hype',tag:'hype',openings:['Wah, tipis sekali!','Lihat takhta,','Koki penasaran,','Dua jagoan seru,','Suasana memanas,'],
    closings:['siapa unggul nanti?','tetap sportif ya!','warung ikut heboh!'],praise:['dua jagoan hebat,','semua ikut semangat,','takhta makin seru,','persaingan sehat,','warung bergemuruh,'],scene:['koki ikut kagum.','meja jadi panggung.','semua bersorak.','lampu berkilau.','panci ikut goyang.']},
  {category:'RANDOM_EVENT',tone:'comedy',tag:'warm',openings:['Ada cerita baru,','Koki punya kabar,','Wih, warung ramai,','Tunggu sebentar,','Nah, lihat ini,'],
    closings:['panci ikut menari!','hari jadi ceria!','semua tersenyum!'],praise:['koki punya kejutan,','warung bikin senyum,','panci sedang heboh,','semua ikut penasaran,','meja terasa hidup,'],scene:['cerita baru mulai.','semua ikut senyum.','koki tertawa.','uap bergoyang.','warung makin hangat.']},
  {category:'IDLE_FUN',tone:'comedy',tag:'warm',
    openings:['Ada {freeSeats} kursi kosong nih!','Cuaca lagi {weatherNow} nih!','Tersaji {servedTotal} mangkuk!'],
    closings:['Siapa duluan? Ketik bakso!','Mau beda? Ketik hujan/malam!','Gas pesan, ketik bakso pedas!'],
    praise:['warung masih seru,','kuah tetap panas,','meja siap dipakai,','kompor masih nyala,','aroma kuah sedap,'],
    scene:['uap masih mengepul.','meja tunggu tamu.','koki siap meracik.','kuah siap dituang.','antrean dibuka.']},
  {category:'SOFT_CTA',tone:'warm',tag:'warm',
    openings:['Lagi seru nih,','Bantu ramaikan yuk,','Coba cek warung,','Tantangan mini,','Ikut ramaikan yuk,'],
    closings:['Ikuti warung ya!','Ketik joget atau lompat!','Mawar kecil pun disambut!'],
    praise:['kamu bikin seru,','warung makin hidup,','penonton paling asyik,','komentarmu ditunggu,','koki siap goyang,'],
    scene:['panci makin semangat.','bakso siap diantar.','suasana makin panas.','meja siap meriah.','koki siap aksi.']},
  {category:'PANTUN',tone:'comedy',tag:'warm',openings:['Bakso hangat berkuah,','Jalan pagi bawa bunga,','Panci kecil mengepul,','Duduk santai di warung,','Sendok kecil berkilau,'],
    closings:['senyummu bikin cerah!','hari jadi riang!','koki ikut bahagia!'],praise:['{name} bawa senyum,','{name} teman hangat,','{name} bikin ceria,','{name} datang santai,','{name} tamu baik,'],scene:['uap ikut menari.','warung makin akrab.','koki tertawa.','kuah masih hangat.','semua tersenyum.']}
]

/** Bank utama + ajakan situasional/perintah game yang diucapkan koki. */
const commandPromptEntries: readonly DialogueEntry[] = [
  {id:'soft_cta_gift_var_001',category:'SOFT_CTA',subIntent:'gift_var_1',ctaIntent:'gift',template:'Ada yang ingin bikin panci berkilau? Rose kecil juga seru!',speaker:'chef',tone:'warm',roomBand:'any',weight:10,cooldownSec:180,enabled:true,source:'seed'},
  {id:'soft_cta_gift_var_002',category:'SOFT_CTA',subIntent:'gift_var_2',ctaIntent:'gift',template:'Kalau ingin ikut meramaikan, hadiah kecil bisa jadi kejutan koki!',speaker:'chef',tone:'warm',roomBand:'any',weight:10,cooldownSec:180,enabled:true,source:'seed'},
  {id:'soft_cta_gift_var_003',category:'SOFT_CTA',subIntent:'gift_var_3',ctaIntent:'gift',template:'Koki siap aksi lucu kalau ada hadiah singgah di warung!',speaker:'chef',tone:'comedy',roomBand:'any',weight:10,cooldownSec:180,enabled:true,source:'seed'},
  {id:'soft_cta_gift_var_004',category:'SOFT_CTA',subIntent:'gift_var_4',ctaIntent:'gift',template:'Panci penasaran, kejutan gift apa yang mampir berikutnya?',speaker:'chef',tone:'comedy',roomBand:'any',weight:10,cooldownSec:180,enabled:true,source:'seed'},
  {id:'soft_cta_gift_var_005',category:'SOFT_CTA',subIntent:'gift_var_5',ctaIntent:'gift',template:'Lagi ramai nih! Rose bisa bikin suasana tambah meriah!',speaker:'chef',tone:'hype',roomBand:'any',weight:10,cooldownSec:180,enabled:true,source:'seed'},
  {id:'soft_cta_gift_var_006',category:'SOFT_CTA',subIntent:'gift_var_6',ctaIntent:'gift',template:'Siap lihat kejutan koki? Hadiah yang datang ikut jadi cerita!',speaker:'chef',tone:'hype',roomBand:'any',weight:10,cooldownSec:180,enabled:true,source:'seed'},
  {id:'soft_cta_gift_var_007',category:'SOFT_CTA',subIntent:'gift_var_7',ctaIntent:'gift',template:'Terima kasih sudah menemani warung. Kalau mau, Rose juga disambut!',speaker:'chef',tone:'flattery',roomBand:'any',weight:10,cooldownSec:180,enabled:true,source:'seed'},
  {id:'soft_cta_gift_var_008',category:'SOFT_CTA',subIntent:'gift_var_8',ctaIntent:'gift',template:'Kehadiranmu sudah seru. Bila berkenan, gift menambah kejutan!',speaker:'chef',tone:'flattery',roomBand:'any',weight:10,cooldownSec:180,enabled:true,source:'seed'},
  {id:'soft_cta_cmd_001',category:'SOFT_CTA',subIntent:'cmd_bakso',ctaIntent:'free',template:'Ada {freeSeats} kursi kosong! Ketik bakso sekarang!',speaker:'chef',tone:'warm',roomBand:'any',weight:16,cooldownSec:75,enabled:true,source:'seed'},
  {id:'soft_cta_cmd_002',category:'SOFT_CTA',subIntent:'cmd_pedas',ctaIntent:'free',template:'Tantangan pedas! Siapa berani ketik bakso pedas?',speaker:'chef',tone:'hype',roomBand:'any',weight:14,cooldownSec:90,enabled:true,source:'seed'},
  {id:'soft_cta_cmd_003',category:'SOFT_CTA',subIntent:'cmd_jumbo',ctaIntent:'free',template:'Kurang {toMilestone} porsi ke {nextMilestone}! Ketik jumbo!',speaker:'chef',tone:'warm',roomBand:'any',weight:14,cooldownSec:90,enabled:true,source:'seed'},
  {id:'soft_cta_cmd_004',category:'SOFT_CTA',subIntent:'cmd_emote',ctaIntent:'free',template:'Bikin koki goyang! Ketik joget atau lompat di chat!',speaker:'chef',tone:'comedy',roomBand:'any',weight:14,cooldownSec:90,enabled:true,source:'seed'},
  {id:'idle_fun_cmd_001',category:'IDLE_FUN',subIntent:'free_seats',template:'Ada {freeSeats} kursi kosong! Siapa mau pesan bakso?',speaker:'chef',tone:'warm',roomBand:'any',weight:16,cooldownSec:70,enabled:true,source:'seed'},
  {id:'idle_fun_cmd_002',category:'IDLE_FUN',subIntent:'cmd_weather',template:'Lagi {weatherNow}! Mau ganti? Ketik hujan atau malam!',speaker:'chef',tone:'comedy',roomBand:'any',weight:14,cooldownSec:80,enabled:true,source:'seed'},
  {id:'idle_fun_cmd_003',category:'IDLE_FUN',subIntent:'milestone_chase',template:'Tinggal {toMilestone} porsi tembus {nextMilestone}! Ketik bakso!',speaker:'chef',tone:'hype',roomBand:'any',weight:14,cooldownSec:80,enabled:true,source:'seed'},
  {id:'idle_fun_cmd_004',category:'IDLE_FUN',subIntent:'dirty_bowls',template:'Ada {dirtyBowls} mangkuk kotor! Siapa cepat ketik bersih?',speaker:'chef',tone:'warm',roomBand:'any',weight:14,cooldownSec:75,enabled:true,source:'seed'},
  {id:'idle_fun_cmd_005',category:'IDLE_FUN',subIntent:'last_guest',template:'Habis {lastGuest}, giliran siapa? Ketik bakso ya!',speaker:'chef',tone:'warm',roomBand:'any',weight:12,cooldownSec:90,enabled:true,source:'seed'},
  {id:'gimmick_ngutang_001',category:'CHAT_GIMMICK',subIntent:'ngutang',template:'Waduh Kak {name}, kasbon lagi? Kuah belum balik modal nih!',replyTemplate:'Haha bayar pakai tap layar dulu deh Kak {name}!',speaker:'duet',tone:'comedy',roomBand:'any',weight:12,cooldownSec:60,enabled:true,source:'seed'},
  {id:'gimmick_ngutang_002',category:'CHAT_GIMMICK',subIntent:'ngutang',template:'Eh Kak {name}, buku kasbon sudah penuh sampai plafon!',replyTemplate:'Tenang Pak Koki, nanti Kak {name} bantu tap layar!',speaker:'duet',tone:'comedy',roomBand:'any',weight:12,cooldownSec:60,enabled:true,source:'seed'},
  {id:'gimmick_ngutang_003',category:'CHAT_GIMMICK',subIntent:'ngutang',template:'Aduh Kak {name}, mau ngutang? Sini bantu cuci piring dulu!',speaker:'chef',tone:'comedy',roomBand:'any',weight:12,cooldownSec:60,enabled:true,source:'seed'},
  {id:'gimmick_ngutang_004',category:'CHAT_GIMMICK',subIntent:'ngutang',template:'Wah Kak {name} minta bon! Panci langsung bunyi protes tuh!',speaker:'chef',tone:'comedy',roomBand:'any',weight:12,cooldownSec:60,enabled:true,source:'seed'},
  {id:'gimmick_ngutang_005',category:'CHAT_GIMMICK',subIntent:'ngutang',template:'Kak {name}, bayar besok? Besoknya koki lupa lagi deh!',replyTemplate:'Hahaha koki bisa aja, kasih senyum dulu Kak {name}!',speaker:'duet',tone:'comedy',roomBand:'any',weight:12,cooldownSec:60,enabled:true,source:'seed'},
  {id:'gimmick_ngutang_006',category:'CHAT_GIMMICK',subIntent:'ngutang',template:'Eits Kak {name}, warung ini gratis kok! Ketik angka 1-4 aja!',speaker:'chef',tone:'warm',roomBand:'any',weight:12,cooldownSec:60,enabled:true,source:'seed'},
  {id:'gimmick_ngutang_007',category:'CHAT_GIMMICK',subIntent:'ngutang',template:'Hayo Kak {name}, ketahuan mau kabur sebelum makan ya?',replyTemplate:'Ampun Pak Koki, Kak {name} cuma bercanda kok!',speaker:'duet',tone:'comedy',roomBand:'any',weight:12,cooldownSec:60,enabled:true,source:'seed'},
  {id:'gimmick_ngutang_008',category:'CHAT_GIMMICK',subIntent:'ngutang',template:'Kasbon ditolak manis, Kak {name}! Mending ketik 6 buat joget!',speaker:'chef',tone:'comedy',roomBand:'any',weight:12,cooldownSec:60,enabled:true,source:'seed'},
  {id:'gimmick_ngutang_009',category:'CHAT_GIMMICK',subIntent:'ngutang',template:'Walah Kak {name}, koki sampai melotot dengar kata hutang!',speaker:'chef',tone:'comedy',roomBand:'any',weight:12,cooldownSec:60,enabled:true,source:'seed'},
  {id:'gimmick_ngutang_010',category:'CHAT_GIMMICK',subIntent:'ngutang',template:'Kak {name} mau ngutang? Cukup tap layar biar warung rame!',speaker:'chef',tone:'warm',roomBand:'any',weight:12,cooldownSec:60,enabled:true,source:'seed'},
  {id:'gimmick_ngutang_011',category:'CHAT_GIMMICK',subIntent:'ngutang',template:'Wah Kak {name}, tukang bakso aja belum gajian nih!',replyTemplate:'Sabar Pak Koki, yang penting baksonya tetap enak!',speaker:'duet',tone:'comedy',roomBand:'any',weight:12,cooldownSec:60,enabled:true,source:'seed'},
  {id:'gimmick_ngutang_012',category:'CHAT_GIMMICK',subIntent:'ngutang',template:'Boleh kasbon, Kak {name}, syaratnya bantu ketik bersih ya!',speaker:'chef',tone:'comedy',roomBand:'any',weight:12,cooldownSec:60,enabled:true,source:'seed'},
  {id:'gimmick_mie_001',category:'CHAT_GIMMICK',subIntent:'mie_ayam',template:'Waduh Kak {name}, mie ayamnya lagi libur! Cobain bakso mercon yuk!',replyTemplate:'Iya Kak {name}, ketik angka 2 biar langsung dimasakin!',speaker:'duet',tone:'comedy',roomBand:'any',weight:14,cooldownSec:45,enabled:true,source:'seed'},
  {id:'gimmick_mie_002',category:'CHAT_GIMMICK',subIntent:'mie_ayam',template:'Eh Kak {name}, di sini spesialis bakso! Ketik angka 1 buat bakso urat!',speaker:'chef',tone:'comedy',roomBand:'any',weight:14,cooldownSec:45,enabled:true,source:'seed'},
  {id:'gimmick_mie_003',category:'CHAT_GIMMICK',subIntent:'mie_ayam',template:'Haha Kak {name} cari mie ayam! Tukang mie sebelah lagi tutup nih!',speaker:'chef',tone:'comedy',roomBand:'any',weight:14,cooldownSec:45,enabled:true,source:'seed'},
  {id:'gimmick_mie_004',category:'CHAT_GIMMICK',subIntent:'mie_ayam',template:'Mie ayam kosong Kak {name}, tapi bakso jumbo kami dijamin mantap!',speaker:'chef',tone:'warm',roomBand:'any',weight:14,cooldownSec:45,enabled:true,source:'seed'},
  {id:'gimmick_menu_001',category:'CHAT_GIMMICK',subIntent:'tanya_menu',template:'Kak {name}, ada Bakso Urat, Mercon, Jumbo, Komplit! Ketik angka 1-4 ya!',speaker:'chef',tone:'warm',roomBand:'any',weight:14,cooldownSec:45,enabled:true,source:'seed'},
  {id:'gimmick_menu_002',category:'CHAT_GIMMICK',subIntent:'tanya_menu',template:'Lihat buku menu di atas Kak {name}! Tinggal ketik 1, 2, 3, atau 4!',replyTemplate:'Gratis semua Kak {name}, bebas pilih!',speaker:'duet',tone:'warm',roomBand:'any',weight:14,cooldownSec:45,enabled:true,source:'seed'},
  {id:'gimmick_menu_003',category:'CHAT_GIMMICK',subIntent:'tanya_menu',template:'Menu andalan kami angka 1 sampai 4, Kak {name}! Mau pedas ketik 2!',speaker:'chef',tone:'hype',roomBand:'any',weight:14,cooldownSec:45,enabled:true,source:'seed'},
  {id:'hype_burst_001',category:'EGO_SPARK',subIntent:'hype_burst',template:'BOOM! Kak {name} meledakkan Lv.{level}! Warung langsung heboh!',speaker:'chef',tone:'hype',roomBand:'any',weight:16,cooldownSec:25,enabled:true,source:'seed'},
  {id:'hype_burst_002',category:'EGO_SPARK',subIntent:'hype_burst',template:'Gokil Kak {name}! Tembus Lv.{level} Wave {wave}, semua sorak!',replyTemplate:'Wah keren banget Kak {name}, panggung langsung meriah!',speaker:'duet',tone:'hype',roomBand:'any',weight:16,cooldownSec:25,enabled:true,source:'seed'},
  {id:'hype_burst_003',category:'EGO_SPARK',subIntent:'hype_burst',template:'Mantap Kak {name} jadi penentu ledakan Lv.{level} hari ini!',speaker:'chef',tone:'hype',roomBand:'any',weight:16,cooldownSec:25,enabled:true,source:'seed'},
  {id:'fever_active_001',category:'EGO_SPARK',subIntent:'fever_active',template:'FEVER 2 kali aktif! Poin & masakan warung ngebut ganda!',speaker:'chef',tone:'hype',roomBand:'any',weight:16,cooldownSec:30,enabled:true,source:'seed'},
  {id:'fever_active_002',category:'EGO_SPARK',subIntent:'fever_active',template:'Mode FEVER menyala! Poin jadi 2 kali lipat, gas terus!',replyTemplate:'Wih koki ngebut nih, ayo ramein terus!',speaker:'duet',tone:'hype',roomBand:'any',weight:16,cooldownSec:30,enabled:true,source:'seed'},
  // Modul 8: Bayar / Kabur (Single Source of Truth SQLite S.A.N.J.U.N.G.)
  {id:'pay_honest_001',category:'PAY_HONEST',subIntent:'bayar_jujur',template:'Mantap {name}, pelanggan teladan bayar tepat waktu! Makasih ya!',speaker:'chef',tone:'warm',roomBand:'any',weight:14,cooldownSec:35,enabled:true,source:'seed'},
  {id:'pay_honest_002',category:'PAY_HONEST',subIntent:'bayar_jujur',template:'Wih {name} lunas tanpa drama, koki kasih hormat dua jempol!',speaker:'chef',tone:'flattery',roomBand:'any',weight:14,cooldownSec:35,enabled:true,source:'seed'},
  {id:'pay_honest_003',category:'PAY_HONEST',subIntent:'bayar_jujur',template:'Lunas beres Kak {name}! Rezeki lancar, mampir lagi besok ya!',replyTemplate:'Siap koki, baksonya mantap!',speaker:'duet',tone:'warm',roomBand:'any',weight:14,cooldownSec:35,enabled:true,source:'seed'},
  {id:'pay_honest_004',category:'PAY_HONEST',subIntent:'bayar_jujur',template:'Keren {name} langsung ketik BAYAR! Contoh tamu teladan warung!',speaker:'chef',tone:'hype',roomBand:'any',weight:14,cooldownSec:35,enabled:true,source:'seed'},
  {id:'dine_dash_001',category:'DINE_AND_DASH',subIntent:'kabur_centong',template:'Waduh {name} kabur belum bayar! Koki langsung ngejar bawa centong!',speaker:'chef',tone:'comedy',roomBand:'any',weight:15,cooldownSec:25,enabled:true,source:'seed'},
  {id:'dine_dash_002',category:'DINE_AND_DASH',subIntent:'kabur_sorot',template:'Hahaha {name} kabur jinjit-jinjit, ketahuan lampu sorot warung!',speaker:'chef',tone:'comedy',roomBand:'any',weight:15,cooldownSec:25,enabled:true,source:'seed'},
  {id:'dine_dash_003',category:'DINE_AND_DASH',subIntent:'kabur_sandal',template:'Astaga {name} lupa bayar malah lari kenceng, sandalnya ketinggalan!',speaker:'chef',tone:'comedy',roomBand:'any',weight:15,cooldownSec:25,enabled:true,source:'seed'},
  {id:'dine_dash_004',category:'DINE_AND_DASH',subIntent:'kabur_heboh',template:'Woi {name} kok main kabur aja! Mangkoknya masih ngepul tuh!',replyTemplate:'Hahaha kejar terus koki!',speaker:'duet',tone:'hype',roomBand:'any',weight:15,cooldownSec:25,enabled:true,source:'seed'},
  {id:'dash_rescue_001',category:'DASH_RESCUE',subIntent:'traktir_kabur',template:'Wah {rescuer} baik banget traktir {name}! Kabur jadi pesta!',speaker:'chef',tone:'hype',roomBand:'any',weight:16,cooldownSec:25,enabled:true,source:'seed'},
  {id:'dash_rescue_002',category:'DASH_RESCUE',subIntent:'traktir_damai',template:'Hore! {name} diselamatkan {rescuer}, warung langsung aman damai!',speaker:'chef',tone:'flattery',roomBand:'any',weight:16,cooldownSec:25,enabled:true,source:'seed'},
  {id:'dash_rescue_003',category:'DASH_RESCUE',subIntent:'traktir_pahlawan',template:'Pahlawan warung! {rescuer} lunasi mangkok {name} biar gak dikejar!',speaker:'chef',tone:'warm',roomBand:'any',weight:16,cooldownSec:25,enabled:true,source:'seed'},
  {id:'buronan_ret_001',category:'BURONAN_RETURN',subIntent:'buronan_mampir',template:'Eh tamu legendaris {name} mampir lagi! Jangan lupa BAYAR ya!',speaker:'chef',tone:'comedy',roomBand:'any',weight:14,cooldownSec:45,enabled:true,source:'seed'},
  {id:'buronan_ret_002',category:'BURONAN_RETURN',subIntent:'buronan_sapa',template:'Waduh {name} balik ke warung! Koki siapin centong atau mangkok?',speaker:'chef',tone:'comedy',roomBand:'any',weight:14,cooldownSec:45,enabled:true,source:'seed'},
  {id:'buronan_ret_003',category:'BURONAN_RETURN',subIntent:'buronan_ramah',template:'Selamat datang lagi {name}! Hari ini mode teladan ya, haha!',speaker:'chef',tone:'warm',roomBand:'any',weight:14,cooldownSec:45,enabled:true,source:'seed'},
  {id:'buronan_red_001',category:'BURONAN_REDEEM',subIntent:'tebus_bersih',template:'Luar biasa {name}! Catatan warung bersih, kembali jadi teladan!',speaker:'chef',tone:'hype',roomBand:'any',weight:16,cooldownSec:30,enabled:true,source:'seed'},
  {id:'buronan_red_002',category:'BURONAN_REDEEM',subIntent:'tebus_salut',template:'Mantap {name} resmi bebas buronan! Warung kasih tepuk tangan!',speaker:'chef',tone:'flattery',roomBand:'any',weight:16,cooldownSec:30,enabled:true,source:'seed'},
  {id:'buronan_red_003',category:'BURONAN_REDEEM',subIntent:'tebus_damai',template:'Resmi lunas Kak {name}! Buku catatan bersih, makin berkah!',speaker:'chef',tone:'warm',roomBand:'any',weight:16,cooldownSec:30,enabled:true,source:'seed'}
]

const interactionDialogueSpecs: readonly {category:DialogueCategory;subIntent:string;tone:DialogueEntry['tone'];templates:readonly string[]}[] = [
  {category:'VIP_ACCESS',subIntent:'opened',tone:'flattery',templates:[
    'Selamat, {name}! Akses VIP {seconds} detik tercatat dan mulai saat kamu duduk.',
    'Kursi VIP siap untuk {name}! {seconds} detik mulai saat duduk.',
    'Makasih, {name}! Hak meja VIP {seconds} detik menunggu saat kamu duduk.'
  ]},
  {category:'VIP_ACCESS',subIntent:'extended',tone:'flattery',templates:[
    'Makasih {name}, waktu VIP bertambah {seconds} detik. Silakan lanjut pesan!',
    'Meja {name} tetap hangat! Akses VIP bertambah {seconds} detik.',
    'Kursimu aman, {name}! Koki tambah {seconds} detik lagi.'
  ]},
  {category:'VIP_ORDER',subIntent:'received',tone:'warm',templates:[
    'Pesanan meja VIP {name} masuk: {menu}. Koki segera antar!',
    'Siap, {name}! {menu} sedang disiapkan untuk meja VIP.',
    'Koki terima pesanan {menu} dari {name}. Tunggu sebentar ya!'
  ]},
  {category:'VIP_ORDER',subIntent:'served',tone:'flattery',templates:[
    'Monggo {name}, {menu} sudah sampai di mejamu. Selamat menikmati!',
    'Pesanan {menu} berhasil diantar untuk {name}. Masih hangat!',
    'Satu sajian VIP untuk {name} selesai! Silakan disantap.'
  ]},
  {category:'VIP_EXIT',subIntent:'manual',tone:'warm',templates:[
    'Terima kasih mampir, {name}! Sampai jumpa di warung lagi.',
    'Kursi VIP {name} sudah kosong. Hati-hati dan mampir lagi ya!',
    'Makasih sudah duduk di meja kami, {name}. Sampai ketemu lagi!'
  ]},
  {category:'VIP_EXIT',subIntent:'expired',tone:'warm',templates:[
    'Waktu VIP {name} sudah selesai. Terima kasih sudah mampir!',
    'Sesi meja VIP {name} berakhir. Koki senang melayanimu!',
    'Terima kasih, {name}! Waktu duduk VIP-mu selesai, sampai jumpa!'
  ]},
  {category:'INTERACTION_RESULT',subIntent:'weather_changed',tone:'hype',templates:[
    'Request {name} berhasil! Suasana warung berubah jadi {weatherNow}.',
    'Cuaca pilihan {name} aktif sekarang: {weatherNow}!'
  ]},
  {category:'INTERACTION_RESULT',subIntent:'clean_done',tone:'warm',templates:[
    'Meja sudah bersih! Terima kasih sudah bantu, {name}!',
    'Kinclong lagi berkat {name}! Koki lanjut melayani.'
  ]},
  ...([
    ['joget','KETIK JOGET'],['pedas','BAKSO PEDAS'],['clean','KETIK BERSIH'],['weather','PILIH CUACA'],['tap-wake','TAP / KOMENTAR'],['sultan','SALIP TAKHTA SULTAN']
  ] as const).flatMap(([kind,label]) => [
    {category:'MICRO_CHALLENGE' as const,subIntent:`${kind}_open`,tone:'hype' as const,templates:[
      ...(kind === 'sultan' ? ['Mantap, rebutan takhta Sultan dimulai di warung.'] : []),
      `${label}! Tantangan dimulai, siapa yang mau meramaikan warung?`,
      `Koki buka tantangan ${label}! Ayo ikut, waktunya terbatas!`
    ]},
    {category:'MICRO_CHALLENGE' as const,subIntent:`${kind}_progress`,tone:'warm' as const,templates:[
      'Makasih {name}! Tinggal {left} lagi untuk menyelesaikan tantangan!',
      'Bagus, {name}! Kurang {left} langkah lagi, ayo kita tuntaskan!'
    ]},
    {category:'MICRO_CHALLENGE' as const,subIntent:`${kind}_won`,tone:'hype' as const,templates:[
      'Berhasil! Terima kasih {lastGuest}, tantangan warung selesai!',
      'Tantangan tuntas berkat {lastGuest}! Warung ikut bersorak!'
    ]},
    {category:'MICRO_CHALLENGE' as const,subIntent:`${kind}_expired`,tone:'comedy' as const,templates:[
      ...(kind === 'sultan' ? ['Wuih, cerita rebutan takhta Sultan selesai dulu.'] : []),
      `Waktu tantangan ${label} habis. Koki coba lagi nanti ya!`,
      ...(kind === 'sultan' ? ['Papan Sultan kembali tenang, koki menunggu persaingan berikutnya.'] : [`Tantangan ${label} selesai dulu. Terima kasih sudah ikut meramaikan!`])
    ]}
  ])
  ,...([
    ['chef-sleepy','Koki hampir tidur, tap layar bareng yuk!','Koki kembali semangat berkat suasana warung!','Koki belum sempat bangun, kita coba lagi nanti.'],
    ['treat-warung','Warung mengadakan pesta kecil untuk semua!','Semua meja ikut bersorak bersama!','Pesta warung selesai, terima kasih sudah menemani.'],
    ['broth-fortune','Koki membaca ramalan dari kuah hangat!','Ramalan kuah disambut hangat oleh penonton!','Ramalan selesai, kuah kembali mengepul.'],
    ['flash-mission','Misi kilat dimulai, warung siap beraksi!','Misi kilat berhasil, lampu warung berpesta!','Waktu misi habis, koki siap coba lagi.']
  ] as const).flatMap(([kind,open,success,ending]) => [
    {category:'DRAMA_EVENT' as const,subIntent:`${kind.replaceAll('-','_')}_open`,tone:'comedy' as const,templates:[open,`Kejadian baru di warung: ${open}`]},
    {category:'DRAMA_EVENT' as const,subIntent:`${kind.replaceAll('-','_')}_success`,tone:'hype' as const,templates:[success,`Berhasil! ${success}`]},
    {category:'DRAMA_EVENT' as const,subIntent:`${kind.replaceAll('-','_')}_ending`,tone:'warm' as const,templates:[ending,`Cerita warung berakhir: ${ending}`]}
  ])
]
const interactionDialogueEntries: readonly DialogueEntry[] = interactionDialogueSpecs.flatMap(spec => spec.templates.map((template,index)=>({
  id:`${spec.category.toLowerCase()}_${spec.subIntent}_${String(index+1).padStart(2,'0')}`,
  category:spec.category,subIntent:spec.subIntent,template,speaker:'chef' as const,tone:spec.tone,
  roomBand:'any' as const,weight:12,cooldownSec:45,enabled:true,source:'seed' as const
})))
const routineSummaryEntries: readonly DialogueEntry[] = [
  {subIntent:'likes_only',templates:['Makasih! {count} like masuk, warung makin meriah.','Wih, {count} like dari kalian! Koki makin semangat.','Terima kasih untuk {count} like, teman-teman!']},
  {subIntent:'orders_only',templates:['Mantap! {orders} porsi berhasil disajikan untuk {namesBatch}.','Koki sudah mengantar {orders} porsi. Makasih {namesBatch}!','{orders} sajian selesai! Terima kasih sudah antre, {namesBatch}.']},
  {subIntent:'mixed',templates:['Makasih! {count} like dan {orders} sajian tersaji, {namesBatch}!','Warung ramai: {count} like, {orders} sajian. Makasih {namesBatch}!','Kalian hebat! {count} like dan {orders} sajian berhasil disajikan.']}
].flatMap(spec=>spec.templates.map((template,index)=>({
  id:`routine_summary_${spec.subIntent}_${String(index+1).padStart(2,'0')}`,category:'ROUTINE_SUMMARY' as const,subIntent:spec.subIntent,
  template,speaker:'chef' as const,tone:'warm' as const,roomBand:'any' as const,weight:14,cooldownSec:45,enabled:true,source:'seed' as const
})))
const paymentOpenings = ['Sip {name},','Makasih {name},','Terima kasih {name},','Asyik {name},','Keren {name},','Mantap {name},','Siap {name},','Wih {name},','Baik sekali {name},','Noted {name},']
const paymentClosings = ['makasih ya!','senang melayanimu!','sehat selalu ya!','warung ikut senang!','baksonya berkesan!','sampai jumpa lagi!','koki ikut bahagia!','salam hangat selalu!','rezekimu lancar ya!','terima kasih banyak!']
const paymentThankYouSeeds: readonly DialogueEntry[] = paymentOpenings.flatMap((opening, i) => paymentClosings.map((closing, j) => ({
  id:`pay_honest_var_${String(i*10+j+1).padStart(3,'0')}`,
  category:'PAY_HONEST',subIntent:'bayar_jujur',template:`${opening} bayaranmu sudah kami terima, ${closing}`,
  speaker:'chef',tone:i%2===0?'warm':'flattery',roomBand:'any',weight:10,cooldownSec:35,enabled:true,source:'seed'
})))
const followOpenings=[
  'Kak {name}, dua order awal sudah masuk;', 'Kak {name}, dua jatah sesi ini habis;',
  'Kak {name}, dua jatah sudah dipakai;', 'Dua order sesi ini tercatat, {name};',
  'Kak {name}, dua order gratis terpakai;', 'Dua ordermu sudah masuk, {name};',
  'Kak {name}, dua jatah gratis habis;', 'Dua pesanan sudah diterima, {name};',
  'Kak {name}, dua jatah awal terpakai;', 'Dua order awal diterima, {name};'
] as const
const followClosings=[
  'ikuti warung dulu ya.', 'sudah follow? Coba lagi.', 'follow dulu untuk lanjut.',
  'ikuti lalu pesan lagi.', 'setelah follow, pesan ya.',
  'ikuti dulu, kirim lagi.', 'sudah mengikuti? Lanjut ya.',
  'perlu status follow ya.', 'follow dulu, lalu order.',
  'ikuti sebelum pesan lagi.'
] as const
const vipOpenings=[
  'Kak {name},', 'Teman warung,', 'Untuk yang ingin meja VIP,', 'Kalau suka suasana VIP,',
  'Warung punya opsi meja VIP;', 'Mau duduk di jalur VIP?', 'Di warung ini,',
  'Pilihan VIP tersedia;', 'Kak {name}, kalau tertarik,', 'Biar makin seru, Kak {name},'
] as const
const vipClosings=[
  'gift unggulan membuka VIP.',
  'gift pilihan memberi akses.',
  'gift unggulan memberi prioritas meja.',
  'meja VIP opsional lewat gift.',
  'main gratis tetap ada; VIP lewat gift.',
  'gift pilihan membuka jalur VIP.',
  'gift unggulan untuk akses meja.',
  'tanpa gift pun dua order awal gratis.',
  'meja VIP tetap opsional.',
  'gift unggulan menambah waktu.'
] as const
const orderFollowSeeds: readonly DialogueEntry[] = [
  ...followOpenings.flatMap((opening,i)=>followClosings.map((closing,j)=>({
    id:`bakso_follow_required_${String(i*10+j+1).padStart(3,'0')}`,category:'BAKSO_FOLLOW_REQUIRED' as const,
    subIntent:'quota_exhausted',template:`${opening} ${closing}`,speaker:'chef' as const,
    tone:'warm' as const,roomBand:'any' as const,weight:10,cooldownSec:30,enabled:true,source:'seed' as const
  }))),
  ...vipOpenings.flatMap((opening,i)=>vipClosings.map((closing,j)=>({
    id:`vip_access_explain_${String(i*10+j+1).padStart(3,'0')}`,category:'VIP_ACCESS_EXPLAIN' as const,
    subIntent:'optional_access',ctaIntent:'gift' as const,template:`${opening} ${closing}`,speaker:'chef' as const,
    tone:'warm' as const,roomBand:'any' as const,weight:10,cooldownSec:60,enabled:true,source:'seed' as const
  })))
]

const originalDialogueEntries: readonly DialogueEntry[] = [
  ...specs.flatMap(spec =>
    spec.openings.flatMap((opening, i) => spec.closings.map((closing, j) => ({
      id: `${spec.category.toLowerCase()}_${String(i * 3 + j + 1).padStart(3, '0')}`,
      category: spec.category,
      subIntent: `p${i}_c${j}`,
      template: `${opening} ${closing}`,
      ...(spec.category==='GIFT_MID' || spec.category==='GIFT_SULTAN' || spec.category==='FOLLOW'
        ? {replyTemplate:spec.category==='FOLLOW'?'Iya Kak, senang kamu jadi teman warung!':'Wah Kak, seluruh warung ikut bersorak!'} : {}),
      speaker: 'chef' as const,
      tone: i===0?'warm' as const:i===1?'flattery' as const:i===2?'comedy' as const:i===3?'hype' as const:spec.tone,
      roomBand: 'any' as const,
      weight: 10,
      cooldownSec: 180,
      enabled: true,
      source: 'seed' as const,
      ...(spec.category==='SOFT_CTA' ? {ctaIntent: j===0?'follow' as const:j===1?'free' as const:'gift' as const} : {})
    })))
  ),
  ...commandPromptEntries,
  ...interactionDialogueEntries,
  ...routineSummaryEntries,
  ...paymentThankYouSeeds,
  ...orderFollowSeeds
]

const otherChatEntries: readonly DialogueEntry[] = ([
    ['OTHER_OFF_MENU','Yang itu belum ada, {name}. Di sini coba ketik BAKSO ya.','Boleh tanya menu lain, {name}; warung ini menyajikan bakso.','Wah {name}, pilihan itu belum tersedia di warung ini.'],
    ['OTHER_HOW_TO','Halo {name}, untuk pesan cukup ketik BAKSO.','Mau ikut, {name}? Ketik BAKSO untuk masuk antrean.','{name}, lihat Buku Menu lalu pilih perintah yang tersedia ya.'],
    ['OTHER_GREET_BYE','Halo {name}, selamat mampir di warung.','Hai {name}, semoga betah menonton.','Sampai jumpa lagi, {name}.'],
    ['OTHER_PRAISE','Terima kasih, {name}. Koki senang mendengarnya.','Senang kamu suka suasananya, {name}.','Makasih sudah menemani warung, {name}.'],
    ['OTHER_RANDOM_SAFE','Hehe, seru juga ya {name}.','Koki dengar kamu, {name}.','Wah, obrolannya ramai hari ini, {name}.']
  ] as const).flatMap(([category,...templates])=>templates.map((template,index):DialogueEntry=>({
    id:`other_${category.toLowerCase()}_${index+1}`,category,subIntent:'general',template,
    speaker:'chef',tone:'warm',roomBand:'any',weight:10,cooldownSec:0,enabled:true,source:'seed'
  })))
const allBaseEntries=[...originalDialogueEntries,...otherChatEntries]
export const seedDialogueEntries: readonly DialogueEntry[] = [
  ...allBaseEntries,
  ...expandDialogueVariety(allBaseEntries)
]

/** Empat slot pada setiap kategori; setiap frasa punya tag keserasian. */
const gimmickFragments: readonly DialogueFragment[] = [
  ...(['OTHER_OFF_MENU','OTHER_HOW_TO','OTHER_GREET_BYE','OTHER_PRAISE','OTHER_RANDOM_SAFE'] as const).flatMap(category=>([
    {id:`${category.toLowerCase()}_a_1`,category,slot:'A' as const,text:'Halo,',compatTag:'warm' as const,enabled:true},
    {id:`${category.toLowerCase()}_b_1`,category,slot:'B' as const,text:'Kak {name},',compatTag:'warm' as const,enabled:true},
    {id:`${category.toLowerCase()}_c_1`,category,slot:'C' as const,text:'koki mendengar chatmu.',compatTag:'warm' as const,enabled:true},
    {id:`${category.toLowerCase()}_d_1`,category,slot:'D' as const,text:'Santai di warung ya.',compatTag:'warm' as const,enabled:true}
  ])),
  {id:'chat_gimmick_a_1',category:'CHAT_GIMMICK',slot:'A',text:'Waduh,',compatTag:'warm',enabled:true},
  {id:'chat_gimmick_b_1',category:'CHAT_GIMMICK',slot:'B',text:'Kak {name} bercanda lagi nih,',compatTag:'warm',enabled:true},
  {id:'chat_gimmick_c_1',category:'CHAT_GIMMICK',slot:'C',text:'panci koki sampai ikutan senyum.',compatTag:'warm',enabled:true},
  {id:'chat_gimmick_d_1',category:'CHAT_GIMMICK',slot:'D',text:'Ketik angka 1-4 ya!',compatTag:'warm',enabled:true},
  ...(['PAY_HONEST','DINE_AND_DASH','DASH_RESCUE','BURONAN_RETURN','BURONAN_REDEEM'] as const).flatMap(cat => [
    {id:`${cat.toLowerCase()}_a_1`,category:cat,slot:'A' as const,text:cat==='DINE_AND_DASH'?'Waduh,':'Mantap,',compatTag:'warm' as const,enabled:true},
    {id:`${cat.toLowerCase()}_b_1`,category:cat,slot:'B' as const,text:cat==='DASH_RESCUE'?'Kak {rescuer} bantu {name},':'Kak {name} di warung,',compatTag:'warm' as const,enabled:true},
    {id:`${cat.toLowerCase()}_c_1`,category:cat,slot:'C' as const,text:cat==='DINE_AND_DASH'?'koki ngejar bawa centong!':'suasana makin akrab!',compatTag:'warm' as const,enabled:true},
    {id:`${cat.toLowerCase()}_d_1`,category:cat,slot:'D' as const,text:'Makasih ya!',compatTag:'warm' as const,enabled:true}
  ])
]
export const seedDialogueFragments: readonly DialogueFragment[] = [
  ...specs.flatMap(spec => {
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
  }),
  ...gimmickFragments,
  ...([
    ['VIP_ACCESS','Wih,','Kak {name},','waktu meja VIP-mu bertambah,','silakan lanjut menikmati!'],
    ['VIP_ORDER','Siap,','Kak {name},','pesanan mejamu sedang disiapkan,','koki segera mengantar!'],
    ['VIP_EXIT','Makasih,','Kak {name},','waktu di meja VIP sudah selesai,','sampai jumpa lagi!'],
    ['MICRO_CHALLENGE','Ayo,','teman-teman warung,','tantangannya makin seru,','kita tuntaskan bersama!'],
    ['DRAMA_EVENT','Wih,','warung sedang ramai,','ada kejadian baru,','semua ikut menyimak!'],
    ['INTERACTION_RESULT','Mantap,','Kak {name},','aksi berhasil,','terima kasih sudah ikut!'],
    ['BAKSO_FOLLOW_REQUIRED','Kak,','dua order gratis terpakai,','ikuti warung dulu,','lalu pesan lagi ya!'],
    ['VIP_ACCESS_EXPLAIN','Kalau ingin,','meja VIP tersedia,','gift unggulan bisa membuka,','main biasa tetap gratis!']
  ] as const).flatMap(([category,a,b,c,d])=>[
    {id:`${category.toLowerCase()}_a_seed`,category:category as DialogueCategory,slot:'A' as const,text:a,compatTag:'warm' as const,enabled:true},
    {id:`${category.toLowerCase()}_b_seed`,category:category as DialogueCategory,slot:'B' as const,text:b,compatTag:'warm' as const,enabled:true},
    {id:`${category.toLowerCase()}_c_seed`,category:category as DialogueCategory,slot:'C' as const,text:c,compatTag:'warm' as const,enabled:true},
    {id:`${category.toLowerCase()}_d_seed`,category:category as DialogueCategory,slot:'D' as const,text:d,compatTag:'warm' as const,enabled:true}
  ])
]
