export const DRAW_COST = 5;
export const LEVEL_POINTS = [0, 2, 5];

const freeMeals = [
  {id:'cookie', name:'草莓饼干', tile:0, source:'bake', hunger:40, happy:12},
  {id:'strawberry', name:'鲜草莓', tile:1, source:'pick', hunger:20, happy:8},
  {id:'green-tea', name:'清香茶', tile:2, source:'brew', hunger:12, happy:10},
  {id:'mushroom', name:'毒蘑菇', poisonous:true, source:'dig'},
];

export const CATALOG = [
  {id:'honey-toast', name:'蜂蜜吐司', kind:'food', level:1, source:'toast', hunger:24, happy:9, desc:'烤至金黄，再淋上蜂蜜。'},
  {id:'headphones', name:'粉色耳机', kind:'wear', level:1, slot:'head', desc:'柔软的粉色耳罩。'},
  {id:'apron', name:'奶油围裙', kind:'wear', level:1, slot:'body', desc:'为小小调饮师系上围裙。'},
  {id:'berry-milk', name:'草莓牛乳', kind:'food', level:2, source:'blend', hunger:22, happy:16, desc:'草莓切块，和牛奶一起搅匀。'},
  {id:'leaf-hat', name:'荷叶帽', kind:'wear', level:2, slot:'head', desc:'戴一片莲叶去池塘。'},
  {id:'pumpkin-soup', name:'南瓜浓汤', kind:'food', level:3, source:'simmer', hunger:30, happy:7, desc:'把南瓜块煮成一碗浓汤。'},
  {id:'berry-beret', name:'草莓贝雷帽', kind:'wear', level:3, slot:'head', desc:'一顶红彤彤的草莓软帽。'},
  {id:'raincoat', name:'雨衣', kind:'wear', level:3, slot:'body', desc:'出门踩水时穿的轻便雨衣。'},
];

export const MEALS = [
  ...freeMeals,
  ...CATALOG.filter(item => item.kind === 'food').map(item => ({...item, stocked:true})),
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
  return CATALOG.filter(item => item.level <= level && (item.kind === 'food' || !save.owned.includes(item.id)));
}
