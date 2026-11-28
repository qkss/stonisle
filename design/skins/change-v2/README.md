# 嫦娥 V2 · 月华锦绣

独立皮肤 ID 13，入口：Settings → Skins → Character。原版嫦娥 ID 8 保留，可随时切换比较。模型代码位于 change-v2.js，使用 Avatar 的统一角色和动态衣物接口。

- turnaround.png：内置 image_gen 生成的四视图；背面结构及新增花饰是设计补全。
- imagegen-prompt.txt：四视图生成提示词。
- costume-atlas.png（已移到 assets/characters/change-v2-costume-atlas.png，游戏运行时加载）：内置 image_gen 生成的六区域服装材质图。
- costume-atlas-prompt.txt：材质图生成提示词。
- comparison.png：游戏实际模型的新旧对比截图。
- in-game.png：游戏背包内角色预览。
- ../change-v1-backup/：原版源代码快照及预览。

材质图按三列两行划分：青绿刺绣、金色刺绣、米白刺绣、蓝色腰结、浅青飘带、淡金面纱。各部件使用独立 UV 区域；模型新增腰结、头侧花饰、绒球与金色外层，保留轻量几何和动态飘带。四视图为建模参考，并非直接投影成二维人物贴片。

预览：/previews/change-v2-review.html。V2 是参考稿的游戏化实现，并非逐像素复刻。
