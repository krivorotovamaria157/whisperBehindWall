function lobbyStart(state) {
  const players = state.lobbyPlayers;
  const host = state.hostId === state.controllerId;
  const blocked = (message, needsKiller = false) => ({ message, needsKiller, enabled: false });
  if (state.crossroads && players.length !== 4)
    return blocked('Для «На распутье» нужны четыре игрока. ' +
      (host ? 'Отключите этот вариант или пригласите остальных.' : 'Хозяин может отключить этот вариант.'));
  if (players.length < 2) return blocked('Пригласите второго игрока по ссылке или коду комнаты.');
  const offline = players.filter(p => !p.connected);
  if (offline.length) return blocked('Ждём восстановления связи — ' + offline.map(p => p.name).join(', '));
  const killers = players.filter(p => p.role === 'monster');
  if (!killers.length)
    return blocked('Все выбрали выживших. Одному из вас нужно нажать «Убийца», затем подтвердить готовность.', true);
  if (killers.length !== 1 || !players.some(p => p.role === 'survivor'))
    return blocked('Нужны один убийца и хотя бы один игрок за выживших.');
  if (state.teamCharacters.length !== 3 || new Set(state.teamCharacters).size !== 3)
    return blocked('Выберите трёх разных выживших. Сейчас выбрано ' + new Set(state.teamCharacters).size + ' из 3.');
  const waiting = players.filter(p => !p.ready);
  const duel = players.length === 2 && !players.some(p => p.bot);
  const confirmHost = host && duel && waiting.length === 1 && waiting[0].id === state.hostId;
  if (confirmHost) return { enabled: true, confirmHost, message: 'Соперник готов. Подтвердите готовность и начните партию.' };
  if (waiting.some(p => p.id === state.controllerId)) return blocked('Нажмите «Я готов», чтобы подтвердить свой выбор.');
  if (waiting.length) return blocked('Ждём готовности — ' + waiting.map(p => p.name).join(', '));
  return { enabled: host, message: host ? 'Все готовы. Можно начинать!' : 'Все готовы. Партию начнёт хозяин комнаты.' };
}
if (typeof module !== 'undefined') module.exports = { lobbyStart };
