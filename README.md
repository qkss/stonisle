# Stonisle · 岩屿

**English** | [中文](#中文)

An original voxel sandbox that runs in the browser, made for kids who are learning English: you build, dig, farm and explore, and everything you look at or pick up is named in English and read aloud.

**Play now:** https://qkss.github.io/stonisle/ (desktop browsers, and phones in landscape)

## What is in it

- **English while you play.** Every block, tool, plant and animal has an English name with a Chinese gloss and a recorded voice. Look at an oak and it says "oak tree", not "block 17".
- **A generated island world.** Climate zones, caves, flowing water and lava, day and night, torches and lamps.
- **Growing things.** Eleven tree and vine species from sapling to fruit, eight flowers, cereals (wheat, rice, corn, sorghum), bamboo and medicinal herbs, each with four growth stages.
- **Making things.** Mining, furnaces, tools and weapons, wood building, beds, chests, alchemy and brewing.
- **Machines.** Rails and cargo carts that sow, water, fertilize and harvest; quantum railguns and relay prisms.
- **Towns and castles.** Explore towns, take them over, post guards and stewards, use specialist workshops.
- **Animals, a companion and character skins.**
- **Play together on one Wi-Fi.** The host turns on **Settings → Open to LAN** and others join from their own devices.
- **Three graphics levels.** Low draws plants as paper cut-outs for older phones; High adds round trunks, shadows and surface detail.

## Run it locally

Needs Node 22 or newer. Nothing to install and nothing to build.

```bash
npm start
```

Then open http://localhost:4174.

The game also works from any static file server (single player only, because the LAN endpoints live in `src/server/server.js`).

## Tests

```bash
npm test
```

Run it from the repository root. One file on its own: `node tests/<name>.test.js`.

## How the code is laid out

Plain browser scripts on top of Three.js r128 from a CDN. What is in the repository is what the browser loads.

| Path | What it holds |
|---|---|
| `index.html` | Entry page and the script load order |
| `src/client/` | Browser code by area: `core`, `world`, `player`, `items`, `city`, `machines`, `ui`, `net`, `audio` |
| `src/shared/` | Code used by both the server and the browser |
| `src/server/server.js` | Static file server and LAN relay, no dependencies |
| `assets/` | Characters, fonts, music, texture packs, recorded voices |
| `tests/` | Node tests |
| `docs/` | [Architecture](docs/architecture.md), [render quality](docs/render-quality.md), feature notes and product documents |
| `tools/` | Dev scripts and standalone preview pages |

Changes are listed in [CHANGELOG.md](CHANGELOG.md).

---

## 中文

[English](#stonisle--岩屿) | **中文**

岩屿是一个在浏览器里运行的原创体素沙盒游戏，给正在学英语的孩子玩：盖房子、挖矿、种地、探险，看到的和捡到的每样东西都有英文名字，并且会读出来。

**在线玩：** https://qkss.github.io/stonisle/ （电脑浏览器，或手机横屏）

## 游戏里有什么

- **边玩边学英语。** 每种方块、工具、植物和动物都有英文名、中文注释和录好的发音。看着一棵橡树，显示的是“oak tree（橡树）”。
- **自动生成的海岛世界。** 有气候带、山洞、会流动的水和岩浆、昼夜、火把和灯。
- **种植。** 11 种树和藤从树苗长到结果，另有 8 种花、谷物（小麦、水稻、玉米、高粱）、竹子和药材，都分四个生长阶段。
- **制作。** 挖矿、熔炉、工具和武器、木工建筑、床、箱子、炼丹和酿酒。
- **机器。** 铁轨和货运矿车可以自动播种、浇水、施肥、收割；还有量子轨道炮和中继棱镜。
- **城镇和城堡。** 探索城镇、占领它、安排守卫和管家、使用专门的工坊。
- **动物、小伙伴和角色皮肤。**
- **同一个 Wi-Fi 下一起玩。** 房主打开 **Settings → Open to LAN**，其他人用自己的设备加入。
- **三档画质。** 低画质把植物画成剪纸，照顾旧手机；高画质有圆树干、阴影和表面细节。

## 本地运行

需要 Node 22 或更新版本。不用安装依赖，也不用构建。

```bash
npm start
```

然后打开 http://localhost:4174 。

用任何静态文件服务器也能玩（只能单人，因为局域网联机的接口在 `src/server/server.js` 里）。

## 测试

```bash
npm test
```

要在仓库根目录运行。单独跑一个文件：`node tests/<名字>.test.js`。

## 代码结构

基于 CDN 上的 Three.js r128，全部是普通的浏览器脚本。仓库里是什么，浏览器加载的就是什么。

| 路径 | 内容 |
|---|---|
| `index.html` | 入口页面，脚本的加载顺序也在这里 |
| `src/client/` | 浏览器端代码，按模块分：`core`、`world`、`player`、`items`、`city`、`machines`、`ui`、`net`、`audio` |
| `src/shared/` | 服务器和浏览器共用的代码 |
| `src/server/server.js` | 静态文件服务器和局域网中继，没有依赖 |
| `assets/` | 角色、字体、音乐、材质包、录音 |
| `tests/` | Node 测试 |
| `docs/` | [架构说明](docs/architecture.md)、[画质说明](docs/render-quality.md)、功能说明和产品文档 |
| `tools/` | 开发脚本和独立的预览页面 |

更新记录见 [CHANGELOG.md](CHANGELOG.md)。
