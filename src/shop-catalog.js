export const DRAW_COST = 5;
export const S_CHANCE = 0.10;
export const ANTIDOTE_ID = 'moon-antidote';
export const LEVEL_POINTS = [0, 2, 5];

const freeMeals = [
  {id:'cookie', name:'草莓饼干', tile:0, source:'bake', hunger:40, happy:12},
  {id:'strawberry', name:'鲜草莓', tile:1, source:'pick', hunger:20, happy:8},
  {id:'green-tea', name:'清香茶', tile:2, source:'brew', hunger:12, happy:10},
  {id:'mushroom', name:'毒蘑菇', poisonous:true, source:'dig'},
];

export const CATALOG = [
  {id:'honey-toast', name:'蜂蜜吐司', kind:'food', level:1, source:'toast', hunger:24, happy:9, desc:'烤至金黄，再淋上蜂蜜。'},
  {id:'headphones', name:'黑色耳机', kind:'wear', level:1, slot:'head', desc:'哑黑头梁配软垫耳罩。'},
  {id:'apron', name:'奶油围裙', kind:'wear', level:1, slot:'body', desc:'为小小调饮师系上围裙。'},
  {id:ANTIDOTE_ID, name:'月露解药', kind:'medicine', grade:'S', level:1, happy:12, desc:'中毒时优先使用，恢复后快乐 +12。'},
  {id:'berry-milk', name:'草莓牛乳', kind:'food', level:2, source:'blend', hunger:22, happy:16, desc:'草莓切块，和牛奶一起搅匀。'},
  {id:'sheet-mask', name:'补水面膜', kind:'wear', level:2, slot:'face', desc:'给吉蛙敷一张清凉的白面膜。'},
  {id:'leaf-hat', name:'荷叶帽', kind:'wear', level:2, slot:'head', desc:'戴一片莲叶去池塘。'},
  {id:'violet-bow', name:'紫蝶发夹', kind:'wear', grade:'S', level:2, slot:'head', desc:'别在眼角旁的一只紫蝴蝶。'},
  {id:'pumpkin-soup', name:'南瓜浓汤', kind:'food', level:3, source:'simmer', hunger:30, happy:7, desc:'把南瓜块煮成一碗浓汤。'},
  {id:'berry-beret', name:'草莓贝雷帽', kind:'wear', level:3, slot:'head', desc:'一顶红彤彤的草莓软帽。'},
  {id:'raincoat', name:'雨衣', kind:'wear', level:3, slot:'body', desc:'出门踩水时穿的轻便雨衣。'},
  {id:'moon-crown', name:'星月小冠', kind:'wear', grade:'S', level:3, slot:'head', desc:'三颗金星托住一弯月亮。'},
];

export const PRODUCTS=[
  {id:'made-tea',name:'招牌珍珠奶茶',source:'stored-tea',hunger:26,happy:17},
  {id:'made-cake',name:'草莓小蛋糕',source:'stored-cake',hunger:38,happy:19},
  {id:'made-cookie',name:'蜂蜜饼干',source:'stored-cookie',hunger:32,happy:15},
].map((item,dish)=>({...item,dish,stocked:true}));

export const MEALS = [
  ...freeMeals,
  ...CATALOG.filter(item => item.kind === 'food').map(item => ({...item, stocked:true})),
  ...PRODUCTS,
].map((item, index) => ({...item, index}));

const items = new Map([...CATALOG, ...MEALS].map(item => [item.id, item]));
export const itemById = id => items.get(id);

export function shopLevel(save) {
  if (save.showcase) return 3;
  return LEVEL_POINTS.filter(points => save.taskPoints >= points).length;
}

export function getFeedMenu(save) {
  return MEALS.filter(meal => !meal.stocked || save.inventory[meal.id] > 0);
}

export function wardrobeItems(save) {
  return CATALOG.filter(item => item.kind === 'wear' && save.owned.includes(item.id));
}

export function drawPool(save) {
  const level = shopLevel(save);
  return CATALOG.filter(item => item.level <= level && (item.kind !== 'wear' || !save.owned.includes(item.id)));
}
