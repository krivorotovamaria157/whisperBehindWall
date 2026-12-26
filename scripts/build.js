// Проверяем синтаксис клиентских файлов и собираем статическую копию в dist.
// Для реальной игры всё равно нужен server.js: статическая копия не содержит серверной логики.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const root = path.resolve(__dirname, '..');
for (const file of ['server.js','bot.js','branches.js','council.js','briefing.js','public/model44.js','public/preferences.js','public/experience.js','public/research.js','scripts/compare44.js','public/studio52.js','public/studio53.js','public/studio54.js','public/studio55.js','public/studio56.js','public/studio57.js','public/studio58.js','public/levels58.js','public/skin53.mjs','proposals53.js','public/studio51.js','scripts/balance51.js','public/studio50.js','public/studio49.js','scripts/balance49.js','public/studio48.js','public/night47.js','public/story46.js','public/table46.js','public/play45.js','public/guide45.js','public/field.js','public/nightfall.js','public/chapter.js','public/foyer.mjs','public/film.js','public/board.js','public/brief.js','public/immersive.js','public/detail.js','public/tactics.js','public/evening.js','public/screen.js','public/session.js','public/atmosphere.js','public/lobby.js','public/study.js','public/watch.js','public/crew.js','public/salon.js','public/lantern.js','public/hall.js','public/mansion.js','public/focus.js','public/journal.js','public/studio.js','public/night.js','public/round.js','public/expansion.js','public/director.js','public/physics.mjs','public/edition.js','public/ledger.js','public/play.js','public/cast.js','public/stage.mjs','public/house.js','public/chronicle.js', 'public/game.js', 'public/map-effects.js', 'public/pointers.js', 'vault.js', 'public/companion.js', 'public/table.js', 'public/scenes.js', 'public/sound.js', 'public/manor.js', 'public/content.js', 'public/art.js']) {
  execFileSync(process.execPath, ['--check', path.join(root, file)], { stdio: 'inherit' });
}
fs.rmSync(path.join(root, 'dist'), { recursive: true, force: true });
fs.cpSync(path.join(root, 'public'), path.join(root, 'dist'), { recursive: true });
fs.cpSync(path.join(path.dirname(require.resolve('cannon-es')),'cannon-es.js'),path.join(root,'dist/vendor/cannon.js'));
for (const f of ['three.module.js','three.core.js'])fs.copyFileSync(path.join(path.dirname(require.resolve('three')),f),path.join(root,'dist/vendor',f));
fs.copyFileSync(path.join(path.dirname(require.resolve('three')),'../LICENSE'),path.join(root,'dist/vendor/three.LICENSE'));
const serverUrl = (process.env.WHISPER_SERVER_URL || '').replace(/\/$/, '');
fs.writeFileSync(
  path.join(root, 'dist', 'config.js'),
  `window.WHISPER_CONFIG = ${JSON.stringify({ serverUrl })};\n`
);
console.log(`Клиент собран. Backend: ${serverUrl || 'текущий origin (локальный режим)'}.`);
