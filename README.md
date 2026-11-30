# 快艇绕标 · Three.js

「不吃鱼·游戏制作 番外 EP.04」的三维海港版。驾驶红白快艇绕过浮标，转弯时，两股白色尾浪沿着刚走过的弧线向外散开。远处是灯塔和帆船，收齐旗帜冲线后，最后一个宝箱会开出抱臂交叉腿的孙笑川金人。

![实机画面：快艇在三维海港绕过红标](screenshots/harbor.webp)

## 直接玩

[下载可玩版 HTML](https://github.com/d95777/speedboat-slalom/raw/refs/heads/main/index.html)，保存后双击，用支持 WebGL 2 的浏览器打开。可以选择驾驶，也可以切换到航线演示。游戏支持离线运行。

按住 ↑ 或 W 加油，← → 或 A、D 转向。船头从红黄浮标之间正向通过，顶灯变绿。用船身碰到三面小旗，再从黑白格线两端之间正向冲线，宝箱就会打开。错过的旗和终点都可以在下一圈补过。

## 修改工程

[打开完整源码](source/) 或 [下载整个项目](https://github.com/d95777/speedboat-slalom/archive/refs/heads/main.zip)。项目包含 Three.js 库、场景代码、模型数据、贴图和音效。

| 要改的效果 | 对应文件 |
| --- | --- |
| 门灯、小旗与浮动终点线 | [赛道三维模型](source/src/race-models.js) |
| 船体碰旗、过门与冲线判定 | [赛道逻辑](source/src/course.js) |
| 快艇、相机与浮标 | [three.js](source/src/three.js) |
| 海面的长浪与细波纹 | [mesh-water.js](source/src/mesh-water.js)、[ocean-worker.js](source/src/ocean-worker.js) |
| 转向时的弧形尾浪 | [live-wake.js](source/src/live-wake.js) |
| 最终宝箱与金人姿势 | [vault.js](source/src/vault.js) |

在项目根目录运行 `py source/rebuild.py`，然后双击 `source` 里生成的「快艇绕标 · Three.js 海面优化版.html」。重建只需要 Python 3。

## 最终宝箱

![实机画面：宝箱开启，金人抱臂交叉腿立在箱中](screenshots/chest.webp)
