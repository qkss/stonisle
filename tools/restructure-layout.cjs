#!/usr/bin/env node
// Replayable Stonisle layout move: node restructure.cjs <repo-root>
// Only git mv + path rewrites; no behaviour changes. Fails if a root .js/.cjs file is not in the map,
// so re-running it on a newer snapshot catches files other sessions added since.
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const R = path.resolve(process.argv[2] || '.');
const GIT = fs.existsSync(path.join(R, '.git'));   // the main checkout is not a git repo: fall back to plain renames
const git = (...a) => execFileSync('git', a, { cwd: R, stdio: ['ignore', 'pipe', 'inherit'] }).toString();
const walk = d => fs.readdirSync(path.join(R, d), { withFileTypes: true }).flatMap(e => e.name === '.tts' || e.name === '.git' || e.name === 'node_modules' ? [] : e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const sh = (cmd, ...a) => GIT ? git(cmd, ...a) : cmd === 'mv' ? fs.renameSync(path.join(R, a[0]), path.join(R, a[1])) : cmd === 'ls-files' ? walk('.').map(f => path.normalize(f)).join('\n') : '';

const AREAS = {
  'src/client/core': ['core.js', 'game.js', 'survival.js', 'save-library.js', 'backup.js'],
  'src/client/world': ['water-flow.js', 'water-material.js', 'lava-material.js', 'cherry-material.js', 'foliage.js', 'world-lighting.js', 'natural-blocks.js', 'bed-materials.js', 'expansion-materials.js', 'herb-materials.js', 'mining-rules.js', 'mining-fx.js', 'mob-physics.js', 'placed-torches.js', 'blast.js', 'home.js', 'farm.js', 'herb-farming.js', 'herb-growth-visual.js', 'herb-varieties.js', 'cereal-crops.js'],
  'src/client/player': ['avatar.js', 'skins.js', 'change-v2.js', 'steward-skins.js', 'first-person-hand.js', 'hand-materials.js', 'hand-motion.js', 'ladder-motion.js', 'shore-motion.js', 'companion-motion.js', 'wick-materials.js'],
  'src/client/items': ['item-art.js', 'building-icons.js', 'metal-finish.js', 'natural-tools.js', 'weapon-skins.js', 'stone-pick.js', 'iron-pick.js', 'stone-tools.js', 'torch-tool.js', 'ranged.js', 'drops.js', 'furnace-core.js', 'furnace.js', 'ink-materials.js'],
  'src/client/city': ['castle-build.js', 'castle-town.js', 'castle-access.js', 'castle-guards.js', 'guard-navigation.js', 'guard-combat.js', 'city-rules.js', 'city-control.js', 'city-crafts.js', 'town-workshops.js', 'dragon-palace.js', 'exploration-castles.js', 'city-panel.css'],
  'src/client/machines': ['transit-core.js', 'transit.js', 'automation-core.js', 'automation.js', 'quantum-railgun-core.js', 'quantum-railgun.js'],
  'src/client/ui': ['lang.js', 'settings-tabs.js', 'pickup-notices.js', 'mobile-controls.js', 'bag-tabs.js', 'skins-panel.js', 'station-inventory.js', 'creative.js'],
  'src/client/net': ['net.js', 'qr.js'],
  'src/client/audio': ['combat-audio.js', 'background-music.js', 'audio-test.js'],
  'src/client/review': ['herb-garden-review.js', 'storage-review.js'],
  'src/shared': ['shared-drops.js', 'shared-transit.js', 'container-transfer.js', 'cart-work.js'],
  'src/server': ['server.js'],
};
const DIRS = { 'texture-packs': 'assets/texture-packs', 'voices': 'assets/voices', 'assets/concepts': 'design/concepts', 'scripts': 'tools' };

const moves = new Map();                       // old repo path -> new repo path (files only)
for (const [dir, list] of Object.entries(AREAS)) for (const f of list) moves.set(f, dir + '/' + f);
const root = fs.readdirSync(R, { withFileTypes: true }).filter(d => d.isFile()).map(d => d.name);
for (const f of root) {
  if (moves.has(f)) continue;
  if (/\.test\.c?js$/.test(f)) moves.set(f, 'tests/' + f);
  else if (f === 'selftest.js') moves.set(f, 'tests/selftest.test.js');
  else if (/-preview\.html$/.test(f)) moves.set(f, 'tools/previews/' + f);
  else if (/^screenshot/.test(f) && /\.(png|jpe?g)$/.test(f)) moves.set(f, 'previews/screenshots/' + f);
  else if (/\.(png|jpe?g)$/.test(f)) moves.set(f, 'previews/' + f);
  else if (/\.md$/.test(f) && !['CHANGELOG.md', 'README.md'].includes(f)) moves.set(f, 'docs/features/' + f);
  else if (/\.(c?js|css)$/.test(f)) throw new Error('Unmapped root source file: ' + f + ' (add it to AREAS)');
}
for (const f of moves.keys()) if (!fs.existsSync(path.join(R, f))) throw new Error('Mapped file missing: ' + f);

// 1. Moves.
for (const [from, to] of Object.entries(DIRS)) if (fs.existsSync(path.join(R, from))) { fs.mkdirSync(path.dirname(path.join(R, to)), { recursive: true }); sh('mv', from, to); }
for (const [from, to] of moves) { fs.mkdirSync(path.dirname(path.join(R, to)), { recursive: true }); sh('mv', from, to); }

// Directory moves also shift old->new for files inside them (needed for requires inside voices/, scripts/).
const where = old => { if (moves.has(old)) return moves.get(old); for (const [f, t] of Object.entries(DIRS)) if (old.startsWith(f + '/')) return t + old.slice(f.length); return old; };
const back = new Map([...moves].map(([o, n]) => [n, o]));
for (const [f, t] of Object.entries(DIRS)) back.set(t, f);
const oldOf = now => { if (back.has(now)) return back.get(now); for (const [f, t] of Object.entries(DIRS)) if (now.startsWith(t + '/')) return f + now.slice(t.length); return now; };
const rel = (fromFile, target) => { let r = path.relative(path.dirname(fromFile), target); return r.startsWith('.') ? r : './' + r; };

// 2. Rewrite references in every tracked text source.
const edited = new Set();
const files = sh('ls-files').split('\n').filter(f => /\.(c?js|html|css)$/.test(f) && !f.startsWith('assets/voices/manifest') && !f.startsWith('assets/characters/explorer-hand-meshes'));
for (const now of files) {
  const abs = path.join(R, now), old = oldOf(now); let s = fs.readFileSync(abs, 'utf8'); const before = s;
  // require('./x') / require('../x.js'): resolve against the file's old location.
  s = s.replace(/require\((['"])(\.{1,2}\/[^'"]+)\1\)/g, (m, q, spec) => {
    const target = path.normalize(path.join(path.dirname(old), spec)), ext = /\.c?js$/.test(spec);
    const hit = [target, target + '.js'].find(t => where(t) !== t);
    if (!hit) return m;
    let n = rel(now, where(hit)); if (!ext) n = n.replace(/\.js$/, '');
    return `require(${q}${n}${q})`;
  });
  // readFileSync('x.js'): these are cwd-relative (tests run from the repo root).
  s = s.replace(/readFileSync\((['"])([^'"\/]+\.c?js)\1/g, (m, q, f) => moves.has(f) ? `readFileSync(${q}${moves.get(f)}${q}` : m);
  // <script src="x.js"> in moved preview pages.
  if (now.endsWith('.html') && now !== 'index.html') s = s.replace(/src="([^":\/]+\.js)"/g, (m, f) => moves.has(f) ? `src="${rel(now, moves.get(f))}"` : m);
  if (s !== before) { fs.writeFileSync(abs, s); edited.add(now); }
}

// 3. Exact one-off edits. Each must match, so a changed upstream line is caught instead of silently skipped.
const fix = (file, from, to, all) => {
  const abs = path.join(R, file), s = fs.readFileSync(abs, 'utf8');
  if (!s.includes(from)) throw new Error(`${file}: expected text not found: ${from}`);
  fs.writeFileSync(abs, all ? s.split(from).join(to) : s.replace(from, to)); edited.add(file);
};
const FILES_LINE = /^const FILES = \[(.*)\];/m;
{ const abs = path.join(R, 'index.html'), s = fs.readFileSync(abs, 'utf8');
  if (!FILES_LINE.test(s)) throw new Error('index.html: FILES line not found');
  fs.writeFileSync(abs, s.replace(FILES_LINE, line => line.replace(/'([^']+\.js)'/g, (m, f) => { if (!moves.has(f)) throw new Error('index.html loads unmapped ' + f); return `'${moves.get(f)}'`; })));
  edited.add('index.html'); }
fix('src/server/server.js', 'const ROOT = __dirname,', "const ROOT = path.join(__dirname, '..', '..'),");
fix('src/server/server.js', 'node server.js [端口]', 'node src/server/server.js [端口]');
fix('src/client/city/city-control.js', "sheet.href='city-panel.css'", "sheet.href='src/client/city/city-panel.css'");
for (const f of ['src/client/world/natural-blocks.js', 'src/client/core/game.js', 'src/client/items/natural-tools.js', 'src/client/world/foliage.js']) fix(f, "'texture-packs/", "'assets/texture-packs/", true);
fix('tools/previews/mining-preview.html', "'texture-packs/", "'../../assets/texture-packs/", true);
fix('src/client/ui/lang.js', "src: 'voices/manifest.js?'", "src: 'assets/voices/manifest.js?'");
fix('src/client/ui/lang.js', "new Audio('voices/' + file)", "new Audio('assets/voices/' + file)");
fix('tests/shared-drops-network.test.js', "['server.js',", "['src/server/server.js',");
fix('tests/transit-network.test.cjs', "['server.js','8767'],{cwd:__dirname,", "['src/server/server.js','8767'],{cwd:__dirname+'/..',");
fix('tools/bake-explorer-hand.cjs', 'scripts/bake-explorer-hand.cjs', 'tools/bake-explorer-hand.cjs', true);
fix('tests/selftest.test.js', 'node selftest.js', 'node tests/selftest.test.js');
// Voice line exporter: reads game sources by path.
fix('assets/voices/lines.js', "path.join(__dirname, '..', 'lang.js')", "path.join(__dirname, '..', '..', 'src/client/ui/lang.js')");
fix('assets/voices/lines.js', "path.join(__dirname,'..',file)", "path.join(__dirname,'..','..',file)", true);
{ const abs = path.join(R, 'assets/voices/lines.js'), s = fs.readFileSync(abs, 'utf8');
  fs.writeFileSync(abs, s.replace(/\[('[a-z0-9-]+\.js'(?:,'[a-z0-9-]+\.js')*)\]\.map\(|for\(const file of \[([^\]]+)\]\)/g, m => m.replace(/'([a-z0-9-]+\.js)'/g, (q, f) => moves.has(f) ? `'${moves.get(f)}'` : q))); }
fix('assets/voices/lines.js','node voices/lines.js > voices/lines.json', 'node assets/voices/lines.js > assets/voices/lines.json');
fix('assets/voices/make.py', ' voices/', ' assets/voices/', true);
fix('assets/voices/NATIVE-WICK.md', ' voices/', ' assets/voices/', true);

sh('add', '-A');
console.log(`moved ${moves.size} files + ${Object.keys(DIRS).length} dirs; edited ${edited.size} files`);
