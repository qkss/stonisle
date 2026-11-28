# 最高画质洞穴照明修复 · 2026-11-28

## 根因和修改

165 格、每格 128 像素的材质图集宽 21,120。最高档独有的 `Realism` 法线/高光图使用 `DataTexture`，Three.js r128 不会像 `CanvasTexture` 那样自动缩小它们。测试 Chrome/SwiftShader 的 `MAX_TEXTURE_SIZE` 为 8,192，原实现出现 `Image in DataTexture is too big`、`texImage2D: width or height out of range` 和 GL 1281/1282。失败的采样使法线方向异常，火把仍有强度，却照不亮墙。

现在将 renderer.capabilities 传入 surface refresh，按设备上限和完整格数缩小生成用图集，再生成法线、高度和高光；原始颜色图集不变。8,192 上限生成 8,085 × 49，16,384 上限生成 16,335 × 99。WebGL 1 的非二次幂图集使用无 mipmap 的线性缩小过滤，避免不完整纹理。换材质时继续释放旧贴图。

火把强度、18 格范围、衰减、阴影、POM 强度与后期均未改。后期的显示空间假设值得另行审查，但仅启用后期无法解释本次显著失光；本次没有调整全局色调。

## 隔离渲染

使用相同相机、几何、贴图、固定 1.4 强度的火把，分别启用材质与后期。Chrome/SwiftShader、Three.js r128、WebGL 2，整幅 framebuffer 平均亮度（0–255；含未绘制的黑色区域）：

| 路径 | 修复前 | 修复后 |
| --- | ---: | ---: |
| 中档材质，无后期 | 24.42 | 24.42 |
| 最高档材质，无后期 | 2.40 | 20.29 |
| 中档材质，有后期 | 17.70 | 17.70 |
| 最高档材质和后期 | 1.01 | 14.18 |

修复后 WebGL 1 同样通过：最高档 14.16，中档 24.41；两种路径每次读取 GL error 均为 0，没有纹理上传/着色器错误。

可重复运行独立 GPU 回归（Playwright 为可选开发依赖，不进入游戏运行依赖）：

```sh
PLAYWRIGHT_MODULE=/path/to/playwright THREE_JS_PATH=/path/to/three-r128.js node tools/check-cave-lighting.cjs
PLAYWRIGHT_MODULE=/path/to/playwright THREE_JS_PATH=/path/to/three-r128.js node tools/check-cave-lighting.cjs --webgl1
```

默认使用已安装的 Chrome；可用 `CHROME_PATH` 指定可执行文件。未指定 `THREE_JS_PATH` 时加载游戏使用的 r128 CDN。截图默认写入 `/tmp/voxel-lighting-render`，可用 `LIGHTING_OUTPUT` 改目录。脚本检查 GPU 上限、GL 错误、材质受光和合成亮度。

## 游戏场景验证

在 `?preview=materials&cave=1` 临时世界开启最高档，等待 49 个区块加载，冻结相机、场景与光源，再替换普通/最高档材质并单独切换后期。采样范围为 framebuffer x=15–80%、y=25–70%，只渲染世界，不含手和 UI。

- 手持火把：修复后中档 57.09，最高档 45.49；关闭后期的最高档材质 48.27。石墙纹理与暖色受光可见。
- `&walltorch=1`、手持灯关闭：中档 60.02，最高档 47.77；墙上火把照亮周围石墙和地面。
- 真实游戏两场景的法线图宽度均为 8,085，GL error 均为 0。颜色 CanvasTexture 的正常自动缩小警告仍存在。

这是本机软件 GPU 和独立临时场景的验证，没有读取或修改用户正在测试的存档，也没有声称复现其具体设备/洞穴。

## 自动测试

- `node --test tests/realism-surfaces.test.js tests/world-lighting.test.js tests/placed-torches.test.js`：6 项通过。
- 新测试覆盖 4,096 / 8,192 / 16,384 纹理上限、逐格缩放位置、朝外法线、岩石 POM mask、WebGL 1 采样器及旧纹理释放。
- `npm test`：57 通过、6 失败、1 跳过。6 个失败在未修改的 `fb8b735` 临时导出中逐一重跑，均以相同断言/错误失败：fruit-trees、gen-version、mining-rules、quest-gloss（缺 TreeSpecies）、selftest、wood-building。本修复未扩大到这些已有问题。

## 使用修复

项目没有构建步骤。让当前静态服务器运行包含此修复的 checkout，然后刷新页面（本地脚本自带时间戳）。可先用 `/?preview=materials&cave=1` 测手持火把，进入后按 7 拿出火把；或 `/?preview=materials&cave=1&walltorch=1` 测墙上火把，并选择最高画质。临时预览不保存。

在线 GitHub Pages 版本需将修复合入其发布分支并完成部署后才会更新；本次未推送或部署。

## 合入当前测试项目与追加复核

修复已作为 `f40d315` 合入 `/Users/niko/dev/work/bos/voxel-sandbox` 的 `main`。合入前备份原有未提交文件，并按文件内容哈希核对：除明确修改的 `refresh` 调用外，全部原有内容保持一致。4174 监听进程的 cwd 为该目录，命令为 `node src/server/server.js 4174`；HTTP 响应与磁盘修复文件逐字节一致。静态文件即时读取，无需重启服务器；浏览器需要刷新脚本。没有访问用户现有浏览器的 localStorage 或修改存档。

### 夜间 Auto 草方块侧面

在隔离浏览器的临时预览建草方块台阶，夜间 `dayK=0`，使用当前主项目原有灯光参数，冻结同一相机和光源。朝向玩家的垂直侧面中心 15×15 像素亮度：中档 125.42，最高档 126.53（0–255）。最高档截图中侧面的泥土与草边清晰可见，并非只剩顶面受光。

当前项目原有未提交代码会将手持光源的相机局部偏移乘 0.25；测试中光源与可见火焰中心约差 0.90 格，光源更靠近眼睛，位于空气内。这不是新增改动，现有墙体回退逻辑也保留。该偏移会改变近处入射角，但不能解释仅向前的光锥。

### 前后左右与脚下

提取实际游戏的最高档草侧面材质，将相同面板分别置于火把前、后、左、右和下方，均朝向光源；使用实际 PointLight 属性、固定强度 2.8（当前项目原有值），仅改变方向。五个方向的中心采样亮度一致：

| 与灯距离 | 五个方向各自亮度 |
| --- | ---: |
| 3 格 | 141.31 |
| 6 格 | 131.01 |
| 10 格 | 107.95 |

范围 18、decay 0.8、castShadow=false，每次 GL error=0。未发现方向性光锥或 2–3 格截断。该测试控制相同贴图和面法线；真实地面远处因掠射角更暗，不能要求所有不同朝向表面亮度相同。

### 普通岩石与紫水晶

分别取消高光、减弱法线的同帧对照显示：普通石材的细碎凹凸与高光共同增加了金属感。已完成以下局部调整：

- `realism.js`：对普通粗石/砌体使用独立集合，法线梯度倍率 1.6→0.6，specularMap 系数 0.32→0.08；保留少量反光与原高度/POM。紫水晶、金属、磨光石、大理石等不在粗石集合中。
- `cobble-skin.js`：normalScale 0.55→0.35，specular `0x3c3a36`→`0x151412`，shininess 18→10；保留鹅卵石真实几何。

夜间 Auto、有顶棚、同一火把、关闭其他局部灯的对照中，粗石凹凸不再呈现强烈碎片状亮暗，鹅卵石的宽亮高光减少；紫水晶同一采样点亮度改前/改后均为 106.94，保留独立晶面效果。当前预览仍明显偏黄，已交给正在处理暖光/色偏的另一会话继续调整；这里不再扩大灯光和颜色修改。

追加验证：8 项针对性测试通过；GPU 回归通过。当前主项目全量测试为 63 通过、8 失败、1 跳过。8 个失败均在合入前文件备份恢复到独立临时目录后复现，未因本次修改新增。

本次截图/日志在 `/tmp/voxel-lighting-check/`：`grass-ultra.png`、`radial.log`、`stone-cave-before.png`、`stone-cave-final.png`。测试的是构造的同类临时场景，没有声称看到了用户最新洞穴截图。
