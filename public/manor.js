/* Публичная схема оригинального особняка. Скрытые позиции хранит только сервер. */
(function (root, factory) {
  const data = factory();
  if (typeof module === 'object' && module.exports) module.exports = data;
  else root.MANOR = data;
})(typeof self !== 'undefined' ? self : this, function () {
  // Координаты и размеры интерактивных зон соответствуют планшету из книги правил, стр. 7.
  const rooms = [
    { id: 'k1', code: 'К1', name: 'Холл', x: .115, y: .46, w: .20, h: .26, zone: 'red', entrance: true },
    { id: 'k2', code: 'К2', name: 'Галерея', x: .12, y: .71, w: .22, h: .20, zone: 'red', search: true, secretPassage: true },
    { id: 'k3', code: 'К3', name: 'Коридор', x: .355, y: .44, w: .23, h: .26, zone: 'red', search: true },
    { id: 'k4', code: 'К4', name: 'Кабинет', x: .435, y: .61, w: .18, h: .17, zone: 'red', search: true },
    { id: 'k5', code: 'К5', name: 'Библиотека', x: .42, y: .76, w: .23, h: .13, zone: 'red', search: true },
    { id: 's1', code: 'С1', name: 'Гостиная', x: .115, y: .15, w: .19, h: .20, zone: 'blue', radio: true },
    { id: 's2', code: 'С2', name: 'Столовая', x: .34, y: .18, w: .24, h: .23, zone: 'blue', search: true },
    { id: 's3', code: 'С3', name: 'Спальня', x: .585, y: .13, w: .22, h: .16, zone: 'blue', search: true },
    { id: 's4', code: 'С4', name: 'Кладовая', x: .815, y: .16, w: .16, h: .18, zone: 'blue', search: true, secretPassage: true },
    { id: 's5', code: 'С5', name: 'Веранда', x: .64, y: .41, w: .23, h: .34, zone: 'blue', search: true },
    { id: 'z1', code: 'З1', name: 'Садовая дорожка', x: .28, y: .91, w: .30, h: .14, zone: 'green', search: true },
    { id: 'z2', code: 'З2', name: 'Кладбище', x: .53, y: .90, w: .20, h: .16, zone: 'green', search: true },
    { id: 'z3', code: 'З3', name: 'Сад', x: .81, y: .86, w: .19, h: .23, zone: 'green', search: true },
    { id: 'z4', code: 'З4', name: 'Оранжерея', x: .69, y: .69, w: .30, h: .23, zone: 'green', search: true, secretPassage: true },
    { id: 'z5', code: 'З5', name: 'Сарай', x: .875, y: .48, w: .13, h: .25, zone: 'green', search: true, secret: true }
  ];
  const links = [
    ['s1', 's2'], ['s2', 's3'], ['s3', 's4'], ['s3', 's5'], ['s4', 's5'], ['s4', 'z5'],
    ['s1', 'k1'], ['s5', 'k3'], ['s5', 'k4'], ['s5', 'z4'],
    ['k1', 'k2'], ['k1', 'k3'], ['k2', 'k3'], ['k2', 'k5'], ['k2', 'z1'], ['k3', 'k4'], ['k3', 'k5'],
    ['k4', 'k5'], ['k4', 'z4'], ['k5', 'z1'],
    ['z1', 'z2'], ['z2', 'z3'], ['z3', 'z4'], ['z4', 'z5']
  ];
  const neighbors = Object.fromEntries(rooms.map(room => [room.id, []]));
  for (const [a, b] of links) { neighbors[a].push(b); neighbors[b].push(a); }
  const secretPassages = rooms.filter(room => room.secretPassage).map(room => room.id);
  return { rooms, links, neighbors, entrance: 'k1', radio: 's1', secret: 'z5', secretPassages };
});
