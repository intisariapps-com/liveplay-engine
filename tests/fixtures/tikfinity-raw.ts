const base = (msgId: string) => ({msgId, userId: 'viewer-synthetic-1', uniqueId: 'PemirsaUji'})

export const tikfinityRawFixtures = [
  {name:'chat order', frame:{event:'chat',data:{...base('raw-chat-1'),comment:'bakso 1'}}},
  {name:'like count', frame:{event:'like',data:{...base('raw-like-1'),likeCount:15}}},
  {name:'follow', frame:{event:'follow',data:base('raw-follow-1')}},
  {name:'share', frame:{event:'share',data:base('raw-share-1')}},
  {name:'member join', frame:{event:'member',data:base('raw-member-1')}},
  {name:'single gift', frame:{event:'gift',data:{...base('raw-gift-1'),giftId:5655,giftName:'Rose',giftType:0,repeatCount:1,diamondCount:1}}},
  {name:'unknown gift', frame:{event:'gift',data:{...base('raw-gift-unknown-1'),giftId:999999,giftType:0,repeatCount:1}}},
  {name:'final gift streak', frame:{event:'gift',data:{...base('raw-gift-streak-1'),giftId:5655,giftName:'Rose',giftType:1,repeatCount:4,repeatEnd:true,groupId:'streak-synthetic-1',diamondCount:1}}}
] as const

export const invalidTikfinityRawFixtures = [
  {name:'unfinished gift streak',frame:{event:'gift',data:{...base('raw-gift-pending-1'),giftId:5655,giftType:1,repeatCount:2,repeatEnd:false,groupId:'streak-pending-1'}}},
  {name:'invalid like count',frame:{event:'like',data:{...base('raw-like-invalid-1'),likeCount:0}}},
  {name:'empty chat',frame:{event:'chat',data:{...base('raw-chat-empty-1'),comment:'  '}}},
  {name:'missing stable message ID',frame:{event:'follow',data:{userId:'viewer-synthetic-1',uniqueId:'PemirsaUji'}}},
  {name:'unknown event',frame:{event:'subscription',data:base('raw-unknown-1')}}
] as const
