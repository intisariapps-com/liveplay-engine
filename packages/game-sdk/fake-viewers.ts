/**
 * Sumber Tunggal (Single Source of Truth) 36 Nama Penonton Sintetis / Demo Global
 * untuk seluruh game LivePlay (Dashboard Simulator, NPC Warung Bakso, Demo Panjat Pinang,
 * dan game baru berikutnya).
 *
 * Seluruh nama bersifat sintetis/buatan (bebas data penonton nyata dan bebas angka urut mesin).
 */
export const GLOBAL_FAKE_VIEWER_NAMES = [
  'RakaPratama', 'SitiAulia', 'DimasKurnia', 'NabilaPutri', 'FajarSidik', 'CitraLestari',
  'BagasSaputra', 'TiaraKusuma', 'DewiRatna', 'IlhamMaulana', 'YogaPermana', 'SalsaBila',
  'ArifBudiman', 'MayaSari', 'RezaPahlevi', 'NadiaPutri', 'BayuSetiawan', 'AyuLestari',
  'BimaArya', 'CacaMarica', 'DitoPradana', 'EkaWijaya', 'FaniRahma', 'GilangDirga',
  'HanaPertiwi', 'IndraLesmana', 'JokoSusilo', 'KiranaLaras', 'LutfiHakim', 'MiraSantika',
  'NandaPratama', 'OkiSetiana', 'PutraWijaya', 'RinaAmelia', 'TaufikRahman', 'WahyuNugroho'
] as const

export type GlobalFakeViewerName = (typeof GLOBAL_FAKE_VIEWER_NAMES)[number]
