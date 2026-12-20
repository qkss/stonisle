# Changelog

## 2026-11-28

### Flying enemy counterplay
- Held torches and equipped iron-or-better helmets deter unprovoked flying enemies, including dive attacks.
- Flying enemies retaliate against the player who attacked them; environmental and guard damage does not provoke retaliation against the host.
- Iron, alloy and storm-crown headgear reduce flying damage by an additional 80%, including retaliation; sync helmet protection for multiplayer guests.

### Bucket collection from flowing water
- Allow buckets to collect visible flowing water when the targeting ray cannot reach its source; retain source preference, wall occlusion and liquid-surface checks. Lava still requires an iron bucket and a source cell.

### Glass highlight control
- Stop glass highlights from increasing pane opacity, remove duplicate specular contribution, and softly bound glints under overlapping lights.
- Reduce exaggerated window-frame sky and sun reflections without dimming torch or room lighting.

### Open-faced iron helmet
- Replace the iron helmet’s flat cap/plate shape with a faceted dome, rim, temple guards and rear skirt, shared by inventory icons and worn avatars while leaving the face visible.

### Mineral items and repeat crafting
- Ore mining now drops separate coal, raw metal, and gemstone items with distinct shared item models and icons instead of placeable ore blocks.
- Use mineral icons in inventory, hotbar, furnace, and recipe ingredients, including legacy ore stacks; preserve legacy recipe and fuel compatibility.
- Allow crafting additional owned tools and weapons whenever ingredients are sufficient.

### Loose thatch edges and balanced torch lighting
- Add gently irregular thatch surfaces and bent triangular straw bundles on exposed faces, merged into chunk geometry with reduced detail on lower quality settings.
- Lower held/mounted torch direct intensity and preserve readable back-facing texture with restrained local fill; use pale warm hand lighting with an accumulation cap.
- Add four freely switchable inspection positions around an isolated thatch block in the temporary cave preview.

### Cave back-facing surfaces
- Add a restrained, distance-attenuated point-light bounce approximation to lit block materials, preserving texture on back-facing cave surfaces without raising global ambient light or adding lights.
- Seal the thatch test chamber against external water and keep the mounted torch behind the viewed surface to exercise back-lighting while empty-handed.

### Torch halo interaction fix
- Exclude decorative torch halo sprites from interaction raycasts, preventing a missing-camera exception from interrupting cave rendering when a mounted torch loads.

### Torch radiance and open straw bundles
- Give shared held/mounted torch flames a brighter inner core and a small depth-tested additive halo without increasing world-light intensity or full-screen bloom.
- Add narrow alpha gaps and frayed edges to natural thatch, rendering surfaces behind the cutouts while retaining solid collision and roof shading.
- Add a temporary night-cave preview via `torchThatchReview=1`.

### High-quality natural material clarity
- Restore original color-map coordinates for blocks instead of displacing/clamping them using luminance-derived height. Remove inferred surface normals from ordinary blocks while preserving the glass frame finish.
- Limit excessive diffuse illumination before it washes out coal and rock texture; retain torch intensity and range.
- Reduce bloom spill and add a shared cave comparison for stone, coal ore and amethyst.

### Cave torch visibility
- Use pale warm-white torch lighting without reducing intensity or range; soften dry-stone normals and highlights while preserving crystal and metal finishes.
- Strengthen held and mounted torch illumination with an 18-block soft falloff, retaining texture detail under overlapping lights.
- Prioritize nearby torches within the existing four placed-light slots; keep mounted emitters clear of their supporting wall.
- Add a low-altitude enclosed cave preview and regression coverage for light selection and tall cave roofs.

### Alpine snow peaks
- Add taller, steeper northern snow peaks for generation version 4 and extend the world height to 224 blocks.
- Restrict newly generated hundred-year and older snow lotus to summit areas at elevation 150 or higher.
- Extend fluid, torch and server block validation to the expanded height; add summit generation regression checks.


### Fluid surface height
- Preserve flow-level height at exposed falling edges instead of raising them above their source. Keep full-height continuity below water columns.
- Extend fluid simulation and saved flow restoration to the world’s 96-block height, including airborne test platforms.
- Validate cliff edges, waterfall continuity, high-altitude spread and save restoration.

### Bucket carrying pose
- Use an upright, top-of-handle mount in third person and damp walking swing; buckets no longer inherit the generic tool tilt.
- Fold the first-person thumb against the index finger for bucket grips.
- Add a palm-down horizontal grip for empty, water and lava buckets, aligning the handle with the fist and moving its sides away from the forearm.

### Lava bank seams
- Keep neighboring solid faces visible beside lowered lava and above its surface, preventing holes at banks.
- Use stable liquid triangulation independent of ambient occlusion. Verify bank walls, ceilings and cross-chunk seams.

### Campfire icon and lava contact feedback
- Render crossed logs and layered flames through the shared campfire icon/model renderer for consistent bag and crafting icons.
- Add sustained burn audio and screen-edge flames, with brief afterburn and water extinguishing.
- Use finer orange-red droplets that cool to dark red before fading, with a slender liquid silhouette.
- Emit small glowing molten droplets at the contact surface on burn ticks; droplets arc, shrink and fade, capped at 32 active particles without extra timers or lights.

### Minimal furnace interface
- Expand materials to four slots (2×2), queue different ores automatically, and combine same-material stacks for batch recipes. Preserve legacy furnace contents.
- Keep material, fuel and output slots with a simple progress indicator; remove recipe instructions, batch descriptions, transfer-quantity switches and the separate collect button.
- Deposit stacks directly, start smelting automatically when inputs are ready, and collect by tapping the output slot. Verified automatic production and collection in mobile landscape.

### Filled buckets and creature damage feedback
- Add iron lava buckets (item 839): collect lava with an iron bucket, pour the correct fluid and return the empty iron bucket. Wooden buckets remain water-only.
- Show blue reflective water or dark molten-red lava with cooling islands and glowing orange seams inside held buckets. Adjust first-person size and carrying angle so the liquid is visible; empty buckets show their interior again.
- Add short synthesized bite/crunch effects and a fading double pulse along both screen edges for creature hits, including host-forwarded hits on guests. Falling and starvation do not play bite audio.
- Add isolated bucket interaction and damage preview controls; cover fill/pour transitions and blocked destinations with regression checks.

### Mobile target interaction
- Prioritize doors, chests and other home interactions before held-tool dropping or item use. Canvas taps never drop held tools; use the dedicated Drop button.
- Allow short taps on both halves of the canvas while preserving joystick movement and look dragging; cancel and capture-loss events never trigger interactions.

### Multiplayer chest transfers
- Enable visiting players to deposit, withdraw, split and drag chest stacks instead of treating guest chest panels as read-only.
- Use session-local operation IDs compatible with plain HTTP LAN clients, without requiring secure-context `crypto.randomUUID()`.
- Serialize host and guest chest transfers on the server with replay-safe operation receipts, current slot snapshots and session/version checks. Stale whole-home updates cannot overwrite newer chest contents; reserve deposits until the server confirms the accepted amount.
- Synchronize chest slots to open panels and late joiners, and pack chest contents through the same atomic path when mining online.
- Keep outbound world edits queued in batches of 500 to match the server limit, preventing large builds from silently dropping their final updates.
- Validation: guest deposit/withdraw, half-stack moves, concurrent claims, lost-response retries, stale snapshots, distance checks and mining protocol tests pass. Existing cargo/drop network regressions pass. In a separate guest browser, deposited 16 iron ore, withdrew half (8), then withdrew the remaining 8 with no quantity change.

### Repository and design archive
- Restore the local working copy's connection to `qkss/stonisle` and retain the existing Git history and GitHub Pages `.nojekyll` marker.
- Archive the existing character concept art, Chang'e V1 backup, V2 texture/model studies and gameplay preview captures under `design/` and `previews/`. These are historical design references, not new runtime assets; older standalone preview HTML may reference paths from before the source-directory restructure.
- Confirm the current runtime source matches upstream `383808a`, including Ctrl+V observer/walking switching, plant collision, vegetation distance detail and the two-second target-outline delay. The outline uses the existing animation-frame timestamp, with no per-block timers.
- Use the existing `npm start` command for local development at `http://localhost:4174`.

### Validation
- `npm test`: 60 tests, 53 passed, 6 failed, 1 skipped. Running the same suite on upstream `383808a` produces the same six failures: `fruit-trees`, `gen-version`, `mining-rules`, `quest-gloss`, `selftest`, and `wood-building`. This archive commit does not change runtime code or tests; these existing failures remain unresolved.
- The optional Three.js flower-LOD test is skipped without `STONISLE_THREE_PATH`.

## 2026-11-22

- Give roses upright layered cup-shaped petals and lilies flared trumpet petals with gently recurved tips. Reduce head tilt for these species while retaining their individual directions and wind sway.

## 2026-11-21

- Add plantable saplings for 11 tree/vine species with saved four-stage growth, species-matched mature crowns/logs, blocked-space protection and sapling drops. Extend fruit/tree preview selectors.
- Add low/medium/high flower detail levels with immediate mesh refresh; low reduces petals/branches, high adds curved-edge detail and fine veins. Correct sunflower petals to grow from the disc rim and face outward.

- Curl and droop flower petals with asymmetric edges; vary flower-head tilt. Distinguish young/juvenile bamboo using solid stems, nodes and narrow leaves; show four-block mature bamboo in the test garden.

- Make mature flower clusters taller and more open with curved spreading stems, flowering side branches, varied bloom tilt/height/size, and gentle shared-direction wind sway.

- Shift common flowers to leaf seedling → bud → single bloom → mature multi-stem cluster, with varied flower heights and sizes. Apply the same stages to planting, automatic sowing and the test gallery; fruit stages stay unchanged.

- Replace crossed flower sprites with batched curved 3D petals, solid stems, buds and leaves for eight common flowers. Share models with held items/icons.
- Let the plant test gallery move freely with WASD, Space/Shift and mouse/arrow-key look; view presets only reposition the observer.

- Add four-stage fruit, flower and bamboo test galleries with category hotkeys and overhead/angled views. Add immature melon/pumpkin fruit and bamboo seedling stages.
- Add layered top-facing lotus petals and lingzhi caps, including snow-lotus age variants, so medicinal plants remain visible from above.

- Extend batched 3D crop rendering to rice (arched hanging panicles), corn (broad leaves, husked cobs and tassels), and sorghum (dense tapered heads). All four growth stages share rooted wind sway and matching held/icon models.

- Render wheat using batched 3D stems, curved leaves and individual grains, with varied density/height and root-anchored wind.
- Give cereals and medicinal crops four growth stages (small seedlings, tall seedlings at 30%, green ears/buds at 60%, mature at 100%). Common flowers now grow tall seedlings at 30% and buds at 60%.

- Remove amethyst crystal clusters at user request; retain the faceted block material.
- Protect incoming/outgoing rails from side executors at bends, preventing farm harvest carts from briefly collecting and replacing corner rails.
- Redraw wheat as distinct upright seedlings, green ears and golden ripe ears; label growth stages explicitly.

- Add exposed-face 3D amethyst crystal clusters with translucent facets, reflective highlights and two pooled faint purple lights; held models and icons share the crystal geometry.
- Keep ordinary loop-preview rails intact by default; Alt+7 explicitly enables automatic rail recycling, and disabling it rebuilds the intact loop.

- Replace flat amethyst photo shading with faceted purple optical-depth shading and view-dependent highlights, shared by world blocks, held models and rendered building icons; highlights fade with local light.

- Add cart gravity at unsupported edges; falling does not increment travelled cells, and carts stop after landing.
- Preserve rail end geometry during automatic front laying/rear recovery, including curves and slopes; keep recovered rails in recovery mode.
- Make preview counters follow the selected test instead of a stale loop cart.
- Replace the farming preview with a closed loop and four executor/trigger carts for sowing, watering, fertilizing and harvesting.
- Add crop watering with full-to-empty bucket conversion, a 120-second wet period and faster growth; show planted soil patches and darker wet soil.
- Keep watering and fertilizer carts from harvesting mature crops. Harvest remains maturity- and cargo-capacity-gated.
- Validate ten simulated recycling laps (rail geometry and material conservation), cliff landing, and the sow/water/fertilize/harvest sequence. Browser recycling preview completed four laps with 92 total rails; four-cart farming produced wheat without accelerating normal growth.

- Stabilize rail connections: prefer continuous straight tracks over side neighbours and require reciprocal links for cart travel.
- Add regression coverage for ten laps, parallel tracks, junctions and chunk rebuilds.
- Pin the transit preview toolbar and add labelled Alt+1–Alt+6 shortcuts, including a closed-loop test with distance and lap counters.


## 2026-11-16

### Gameplay and world
- Add distinct exploration towns, conquest, guards, stewards, blueprints and specialist crafting workshops.
- Add medicinal herb cultivation, age-based alchemy quality, cereal crops and brewing.
- Expand furnaces, quantum railguns, relay prisms, railway tracks and cargo carts.
- Add flat-ground cart movement, curved/sloped track following and authoritative multiplayer cargo transactions.

### Cart automation
- Give each cart direction an executor slot and a material slot.
- Require an installed trigger before automation runs; configure its interval in travelled cells.
- Infer planting, fertilizing and mature-crop harvesting from the supplied item and target.
- Prevent repeated work at the same trigger step and preserve crops when harvest output cannot fit.

### Presentation and interaction
- Update character and weapon skins, first-person hands, materials, icons, lighting and ambient music.
- Use the native Wick voice for dialogue and vocabulary narration.
- Improve landscape mobile controls and container inventory layouts, including filtering, drag/drop and half-stack transfers.

### Validation
- Cover trigger gating, distance intervals, planting, mature-only harvest, capacity safety and cargo transaction replay protection with automated tests.
- Verify cart controls in an 844 × 390 landscape preview: no-trigger seed count remains 20; every-two-cell planting consumes 4 seeds; nine mature wheat cells yield 27 wheat and 12 seeds in the observed run.

### Not yet implemented
- Standalone ground placement and signal wiring for executors, triggers and detectors. This release includes cart-mounted executor/trigger functionality and shared foundations only.

- Move the previous flower cluster appearance to stage 3; stage 4 now has taller, denser branching, more side blooms and layered paired foliage, with reduced detail at low quality.

- Distribute mature flower foliage along middle/upper stems and side branches, stagger leaf nodes and reduce crowded basal leaves.

- Fix blank terrain after background meshing: rename chunk mounting to avoid colliding with the item placement handler.

- Distinguish medicinal stage 3 from maturity: closed upright snow-lotus buds and two small domed lingzhi caps replace reused mature silhouettes.

- Make snow lotus and lingzhi early stages grow progressively: solid seedlings and young plants now precede larger leafy buds / three juvenile caps, avoiding shrinkage at stage 3.

- Rebalance tree growth silhouettes: former stage 3 becomes stage 2, former mature silhouette becomes stage 3, and maturity adds branching crowns (palms retain single trunks with expanded fronds).

- Blend neighboring tree foliage with larger overlapping, offset leaf clusters; share foliage rendering for third-stage trees and bring the tree review camera closer.

- Give third-stage trees thinner tapered round trunks using the mature bark geometry; enlarge second-stage saplings from 1.6 to 2.05 blocks with wider foliage.

- Separate tree foliage silhouettes with species-specific leaf textures: birch, walnut, cedar, mango, banana, grape, lychee and palm; preserve cherry blossoms and use matching foliage on juvenile trees. Royal palms now use a dark trunk rather than birch bark.

- Connect leaf-cluster stems to woody branches and anchor wind at leaf bases. Grapes now grow as thin climbing vines on a slim trellis rather than a thick log trunk; clear old review crowns when switching species.

- Add dedicated yellow-green banana pseudostem bark with longitudinal fibers, overlapping leaf sheaths and a pale cross-section; planted bananas no longer use oak logs.

- Join royal-palm crowns to the trunk with overlapping green sheaths and visible leaf stalks; stagger three frond tiers with drooping lower leaves and upright young upper leaves.

### Forest regions and tree spacing
- Replace per-tree random wood with terrain/climate-based forest patches and 9% companion species: northern birch/cedar, temperate oak/walnut/apple/cherry, southern mango/lychee/banana and beach palms.
- Keep natural tree roots at least eight blocks apart using deterministic, chunk-independent candidate priorities. Reject crowded sapling planting without consuming items and pause crowded growth.
- Match branch parents and foliage anchors to their own wood species, preventing birch branches from connecting to oak trunks.
- Natural bananas use their dedicated stem; beach palms use the connected palm crown.
- Verified forest spacing/order invariance, planting inventory preservation, foliage geometry and crop growth regression tests.

### Forest and desert preview
- Added a temporary forest review page with Alt+1 regional forest, Alt+2 deliberately adjacent birch/oak, and Alt+3 desert plant specimens. Camera remains free and preview is not saved.
- Added sparse desert cactus, agave and dry shrubs on exposed desert sand above sea level, outside villages; cactus includes side arms and short spines.
- Inspected the forest and mixed-species branches in game, including High quality. Verified all three desert plant meshes contain finite geometry.

### Desert plant surface detail
- Agave now has closed, thick leaf cross-sections with raised midribs, six curved segments, upright inner leaves, arching outer leaves and darker undersides. Geometric normals replace the old flat upward normals.
- Cactus stems and upright arms now have eight longitudinal ribs, recessed grooves, rounded tips and small spines.
- Verified finite mesh positions/normals and inspected both plants in the in-game desert preview.
- Added desert cactus varieties: a tall four-stem cactus clump with staggered heights, and a small round barrel cactus with eight radial ribs and short spines. Both spawn sparsely in desert sand and are included in the desert preview gallery.

### Unified airborne plant gallery
- Consolidated desert specimens and all medicinal herbs into the existing wheatReview plant gallery, alongside cereals, fruit, flowers, bamboo and selectable tree species.
- Added separate snow, flat-ground and desert platforms with terrain navigation. Snow lotus/birch/cedar use snow, desert plants/palms use sand, other plants use flat ground with crop beds.
- Preserved stage comparisons, free camera, existing Alt shortcuts; added Alt+8 desert plants and Alt+9 medicinal herbs.
- Visually checked desert, snow and flat-ground switching in the game.
- Linked the snow, flat-ground and desert plant-review platforms with a level, three-block-wide wooden promenade. Bridge spans have side fences and solid support, rebuilt when switching plant categories.
- Replaced sparse thick cactus spines with fine pointed needle clusters along ribs, including barrel cacti and upright branches; lower quality uses fewer needles per cluster.
- Giant cactus clumps now use 5–8 deterministic staggered stems, a 2.45–2.95-block central column and attached upward-growing forks with short angled elbows. Some secondary stems also branch.
- Checked finite geometry, deterministic remeshing and giant-cactus height.
- Restricted cactus branching and dense needle clusters to High quality. Low/Medium keep the same main stems with sparse single needles and fewer column faces; verified both lower tiers match and High adds geometry.

### Quality-switch memory and plant geometry budgets
- Removed synchronous rebuilding of all loaded chunks on quality changes; release old geometry and rebuild via the bounded chunk queue instead.
- Centralized tree, grass, flower, cactus and glass detail budgets in Core.RENDER_PROFILES; documented tier rules in docs/render-quality.md.
- Dense flower chunks retain every plant but use bounded stalk/petal complexity, without micro-veins or extra side blooms. High still has more stalks than lower tiers.
- Reduced High cactus needle clusters and cylinder subdivisions while preserving High-only forks and denser fine spines.
- Passed flower-stage and foliage regression tests. Repeated Low/High switching in the 625-plant canola preview without reproducing the crash; final observed frame rate approximately 41 fps.

### Dense flower-field distance detail
- Replaced expanded per-plant flower geometry with shared instanced templates and two deterministic shape variants.
- High retains six main stems at all distances. Nearby flowers retain richer foliage/side blooms; mid/far simplify tiny petals and stem geometry. Added distance hysteresis and skip stationary LOD updates.
- Fixed instance-color buffer capacity, instanced wind position and shared-mesh lighting/disposal integration.
- Verified 256 plants survive near/far/near LOD switches, shared templates remain reusable and far meshes reduce vertex counts.
- Final 625-plant High preview showed 60 fps in close view, after moving forward and after Low/High switching; no runtime errors observed. Device-dependent, not a sustained cross-device guarantee.

### Stable distant vegetation detail
- Added background chunk LOD for woody microgeometry, fruit, palm fronds and desert plants; preserved all tree leaf cards and principal branch silhouettes.
- Converted all four cereal families to shared instanced distance meshes; retained plant and grain counts.
- Moved flower/cereal near detail to 24 blocks with 8–10-block hysteresis; tree chunks stay detailed within 32 blocks and retain near geometry until 42 blocks away. Mid/far tree hysteresis spans 56–68 blocks.
- Old chunk meshes remain visible while queued replacements build. Forest review supports free roaming.
- Tested oak/birch leaf-position invariance, finite geometry, cereal near/far plant counts, and flower LOD buffers. Forest roaming observed 59–60 fps; updated near-range check observed 60 fps without runtime errors.

### 观察者与正常行走切换
- Ctrl+V 切换自由穿模观察与正常重力行走，避免与 Shift 下降操作冲突；普通 V 仍控制人物视角。
- 退出观察时若处于实体内部，寻找安全空位；正常行走增加植物碰撞，高株植物上部也参与检测。
- 植物测试场显示当前模式与快捷键，输入框内 Ctrl+V 保留粘贴功能。
- 验证：observer-walking 与 forest-spacing 回归通过。

### Campfire fuel inventory
- Campfires open a shared-style bag/fuel panel via right click, F, or mobile interaction. Eight fuel slots in two rows accept combustible materials and ignite automatically, consuming one item per burn cycle.
- Supports withdrawing, half-stack actions and dragging; mining returns unused fuel. Guest editing remains host-only.
- Verified preview deposit of eight logs consumes one and stores seven; withdrawing returns exactly seven. Fuel queue and empty-fuel tests pass.

### Bucket source targeting
- Empty buckets skip flowing water to target the source within reach, respecting solid occlusion and liquid height. Targeting and bucket swap regression checks pass.

### Held torch close-face lighting
- Keep the held emitter closer to the viewer, with wider lateral clearance, so the model does not carry the light past nearby block faces.
- Restore the hand fill light position assignment previously swallowed by an inline comment.
- Added a night stone-wall preview. Verified held illumination at normal and close distances; lighting and placed-torch checks pass.

### 远方古老森林
- 第 5 版地形新增黑暗森林、侏罗纪森林；最近区域距新手村超过 2000 格，旧存档未改动区块自动使用新规则，已编辑区块保留原生成版本。
- 黑暗森林增加参天巨树与中心区域剑齿虎、棕熊、巨蟒；侏罗纪森林增加三角龙、迅猛龙、霸王龙、雷龙、副栉龙及远古蕨、苏铁、木贼。
- 巨兽昼夜存在，每位玩家附近最多 4 只；植食恐龙不主动攻击，受攻击后反击。巨型食肉兽拥有高生命与高伤害。
- 新增隔离预览：`?preview=materials&ancientReview=dark`，可切换两类森林，不写入玩家存档。

- 巨兽追加 1.65–2.8 倍体型：霸王龙约 10 格高、雷龙约 16 格高；同步放大碰撞范围和攻击距离。巨树改为 38–51 格主干（黑暗森林），双层宽树冠及更密林下植物，中心保留活动空地。
