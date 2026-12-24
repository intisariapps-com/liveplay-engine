import {createSession} from '../../packages/core/index.ts'
import {bakso} from '../../games/warung-bakso/index.ts'
const game = createSession({gameId:'warung-bakso', create:bakso})
const {sessionId} = game.snapshot()
game.start()
for (const [id,username,message] of [['1','Budi','bakso 1'],['1','Budi','bakso 1'],['2','Sinta','BAKSO']]) {
  console.log(username,game.dispatch({id,source:'simulator',type:'COMMENT',
    user:{id,username},timestamp:Date.now(),data:{message}},sessionId))
}
console.table(game.snapshot().state)
game.pause()
console.log(game.snapshot().status)
game.resume()
game.reset()
console.log('Reset', game.snapshot())
game.destroy()
