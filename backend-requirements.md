# Backend update contract — «Шёпот за стеной», three-hero team edition

Update the EXISTING backend in this chat for the existing local browser game. Do not rebuild or redesign the frontend. Preserve the working Socket.IO v4 deployment plumbing, public visibility and production port behavior from the currently published version. Replace the old game implementation with the attached authoritative files rather than mixing old and new rules. Save a NEW publishable version in this same chat; the local agent will explicitly publish it after development finishes.

## Attached source of truth

- `server.js` — complete authoritative room lifecycle, three-hero controllers, cards, items, combat and per-player projections.
- `manor.js` — required 15-room graph and secret-passage locations. It must be available to the server as `public/manor.js`.
- `content.js` — required shared character/deck catalogue. It must be available to the server as `public/content.js`.
- `package.json` — runtime dependencies and Node version.

Preserve the server exports `{ server, games }` for acceptance tests. The game is intentionally authoritative and in-memory: rooms may disappear on restart. No accounts, database, secrets or private user data. Preserve public backend publishing because a separate static frontend uses cross-origin Socket.IO polling; private standalone API publishing is not supported by this workflow.

## Runtime and browser contract

- Node.js 18+, Socket.IO v4 namespace `/`, endpoint `/socket.io/`; polling GET/POST with EIO=4 is mandatory, WebSocket upgrade when available.
- `GET /health` returns JSON `{ "ok": true, "rooms": <number>, "rules": "official-team-web-5" }` with JSON content type.
- Origin reflection, no credentials; preserve CORS on polling, POST and OPTIONS. Browser callers include `http://localhost:7100`, `http://127.0.0.1:7100`, and `https://whisper-behind-wall-play.kimi.page`.
- Four-character room codes and cryptographically random resume tokens. A user acts only for their own socket/session and controlled heroes.
- Client events and acknowledgement callbacks: `create-game`, `join-game`, `resume-game`, `select-role`, `select-character`, `toggle-ready`, `start-game`, `game-action`, `leave-game`.
- After mutations, emit `state` separately to every connected user. The killer projection must never include survivor positions, inventories, pending searches or repair progress before rescue. Survivors receive killer position only while visible.

## Three-hero controller model

- A match always has one killer user and exactly three distinct surviving heroes. The team is represented by 1–3 survivor users; in a duel one user controls all three heroes. This does NOT require three human survivor users.
- Lobby team selection toggles distinct heroes and must contain exactly three before start. Available heroes: Anna, William, Marco, Johnson, Sofia. Killer choice: Butcher, Ghost or Maniac.
- `game.users` stores human/controllers; `game.players` stores the killer plus three `hero-<character>` actors. Each hero has `controllerId`; each survivor user has `heroIds` and `activeHeroId`.
- On start, distribute the three heroes cyclically among 1–3 survivor controllers. Preserve `lobbyPlayers`, `controlledIds`, `teamCharacters`, `activeHeroId` and per-hero public state in projections.
- `select-hero` switches only among the current user's controlled heroes. Heroes may take their turns in any order. Each hero has independent `acted`, `freeDone`, health, fear, position and inventory.
- Several free item actions may be used before explicit `finish-free`. The team equipment phase starts only after every living hero has both acted and finished free actions.

## Required rules and decisions

- Silent movement, search decisions, shared keys, exchange and individual inventory limits (normally 3, Johnson 6).
- Equipment has two phases: `equipment-target` then `equipment`. First the team selects the recipient without revealing cards; then exactly two cards are revealed. The recipient's controller takes one or discards both. A noise symbol on either revealed card creates noise at the recipient's location even when both are discarded. Empty equipment deck defeats the team before rescue, but is skipped after rescue has been called.
- Killer card categories and full effects: instant before basic actions, power instead of two actions, planning after actions/power and ending the turn, Stalk attack mode +1 strength. Cost is paid with explicitly selected OTHER cards (`paymentIds`). Ghost search and panic costs use selected `discardIds`.
- Draw three at turn end. Newly drawn cards above the five-card hand limit go to discard. When a level-up unlock card pushes the hand above five, set `pendingHandDiscard`; the killer chooses a hand card via `choose-hand-discard`, then drawing continues.
- Survivor abilities: Anna ignores Sense and searches quietly in the search locations K2/S4/Z4; William moves up to 3 and makes noise on step 3; Marco starts with a bandage and retrieves Adrenaline/Sedative; Johnson has 6 slots and installs 3 gears with a toolbox; Sofia uses the paired passages S1–Z2 or S5–Z5 as a main action, or as a free action with a lantern.
- Barricades have separate supplies of 7 per side, cannot be duplicated and cannot be removed when absent. Ordinary killer movement removes a blocking barricade; stealth cards pass through. With an empty supply, the player explicitly selects their own existing barricade(s) to relocate; never delete an arbitrary token automatically.
- Fear/panic, automatic defense dice and traps remain. The team chooses defender order via `choose-defender`. The current defender's controller explicitly selects one defense item or no item through `resolve-attack` with optional `defenseItemId`; the killer cannot choose survivor defense. Revolver + ammo gives +4, consumes ammo and keeps the revolver. When an ordinary wound occurs outside a confrontation, the owner may discard the amulet to prevent it. Fatal Strike bypasses the amulet. A fatal final wound must still acknowledge the action and broadcast the ending.
- When equipment or defense belongs to another controller, focus that owner's `activeHeroId` on the relevant hero so their displayed portrait and inventory match the decision.
- Five transmitter gears and exactly five rescue countdown rounds; five keys require the whole living team at K1; map + five keys + whole living team at Z5 opens the secret exit; equipment-deck exhaustion defeat before rescue.
- Ghost hidden movement/reveal/search and level-2 Fleeting search; Maniac hidden threat target and level-4 barricades; attacking Stalk +1.

## Acceptance cases

Run the actual implementation, not a mock. Cover at minimum:

1. Health and Socket.IO polling/POST/OPTIONS work cross-origin from the production frontend.
2. Duel creates exactly three independent heroes controlled by one survivor user; two survivor users receive a 2+1 distribution. Killer receives no survivor positions/inventories and `radio.progress` is null before rescue.
3. Arbitrary hero order and multiple free actions work; each hero must finish before equipment.
4. Equipment target is chosen before two cards are revealed; the selected recipient takes the item, with noise only for a noisy reveal.
5. Empty equipment deck causes defeat before rescue and is skipped after rescue.
6. Search/key/inventory limits, five-gear exact countdown, five-key K1 victory and map secret-exit victory work.
7. Team chooses defender; no item is consumed without explicit selection; revolver+ammo gives +4; the owner can prevent an eligible wound outside combat or keep the amulet; second wound of one hero ends the game while allies may remain healthy.
8. Planning cannot be played before actions. After two actions, Vanish hides the killer until the next monster phase.
9. Missing barricades cannot be removed; duplicate placement does not delete the existing token; relocation requires an explicitly selected owned token.
10. All five survivor abilities work as described above.
11. A cost-2 card cannot pay with itself; exactly two selected other cards are discarded with it.
12. Maniac hidden threat offers a target on reveal; Ghost level-2 Fleeting offers a search after discarding two selected cards; attack Stalk produces +1 strength.
13. Drawing over limit discards newly drawn cards; after an unlock card at six cards the killer explicitly chooses a discard, then drawing continues.

The local authoritative suite currently has 25 passing Socket.IO acceptance tests and a two-browser match covering three-hero switching/inventory, equipment, card payment, stealth, noise, defense, escape, ending and mobile layout. Run equivalent server acceptance checks against the attached implementation and save a NEW publishable website version. Return the version ID and any hosting limitations. Do not claim public deployment: the local agent will publish and verify the selected version next.
