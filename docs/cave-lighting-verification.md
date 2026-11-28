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
