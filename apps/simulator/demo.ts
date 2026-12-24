import {session} from '../../packages/core/index.ts'
import {bakso} from '../../games/warung-bakso/index.ts'
const game = session(bakso())
for (const [id,username,message] of [['1','Budi','bakso 1'],['1','Budi','bakso 1'],['2','Sinta','BAKSO']]) {
  console.log(username,game.dispatch({id,source:'simulator',type:'COMMENT',
    user:{id,username},timestamp:Date.now(),data:{message}}))
}
console.table(game.snapshot())
