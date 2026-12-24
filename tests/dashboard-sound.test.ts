import test from 'node:test'
import assert from 'node:assert/strict'
import { currentSound, readSound } from '../apps/dashboard/sound.ts'

test('mode otomatis menampilkan suasana aktif dan menghormati volume nol', () => {
  assert.equal(currentSound({mode:'auto',scene:'hujan',volume:30}),'Hujan · 30%')
  assert.equal(currentSound({mode:'auto',scene:'angin',volume:0}),'Angin · 0%')
  assert.equal(currentSound({mode:'off',scene:'warung',volume:80}),'Mati')
  assert.equal(currentSound(undefined),'Menunggu')
})

test('simpan hanya mengirim mode dan volume yang valid', () => {
  assert.deepEqual(readSound('auto',30),{mode:'auto',volume:30})
  assert.deepEqual(readSound('warung',100),{mode:'warung',volume:100})
  assert.equal(readSound('angin',101),null)
  assert.equal(readSound('hujan',-1),null)
  assert.equal(readSound('other',30),null)
})
