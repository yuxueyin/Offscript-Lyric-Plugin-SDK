# 流体云装饰插件开发

[返回插件类型选择](../README.md)

流体云装饰用矢量图层绘制原生胶囊上的装饰。开启此功能时，Offscript 会关闭超级岛。

## 从示例开始

- [猫耳](../examples/fluid-cloud-decoration/offscript-cat-ears/)展示大小、左右镜像和可选抖耳。
- [灵羽](../examples/fluid-cloud-decoration/offscript-wings/)展示三片飞羽错时扇动，以及大小、速度和幅度设置。

复制一个示例目录，修改 `manifest.json` 的 `id`、`name`、`author`，再编辑 `scene.json`。同一个 `id` 的 ZIP 会替换已安装的插件，修改 ID 可以将你的样式作为新插件导入。

## manifest.json

| 字段 | 取值 |
| --- | --- |
| `apiVersion` | `1` |
| `type` | `fluid_cloud_decoration` |
| `id` | 2～48 位小写字母、数字、短横线或下划线，首字符为字母或数字 |
| `name`、`author` | 各 1～32 字符 |
| `version` | 三段式版本号，例如 `1.0.0` |
| `description` | 可选，最多保留 200 字符 |
| `scene` | 场景 JSON 相对路径，默认 `scene.json` |
| `preview` | 可选缩略图，支持 JPG、PNG、WebP |
| `capabilities.animated` | 动画图层设为 `true`，宿主会持续刷新 |
| `settings` | 最多 24 个参数，Offscript 据此生成插件详情页控件 |

参数需要唯一的 `key` 和界面标题 `label`，可加 `summary`。整数滑块 `slider` 声明 `min`、`max`、`default` 和可选的 `unit`。单选 `choice` 声明 2～12 组 `{ "value": "...", "label": "..." }` 作为 `options`，默认值填写选项的 `value`。开关 `toggle` 的 `default` 填布尔值。

## scene.json

`layers` 支持 1～16 个图层。每层用 `path` 描述矢量轮廓，支持 `M`、`L`、`Q`、`C`、`Z` 和对应的小写相对命令，每层至多 128 条指令。坐标按图层宽高缩放，通常使用 0～1。

| 字段 | 用途 |
| --- | --- |
| `anchor` | `top-left`、`top-center`、`mid-left`、`center`、`bottom-left`、`bottom-center` |
| `depth` | `back` 在胶囊背后，`front` 在胶囊前面 |
| `mirror` | `symmetric` 左右镜像，`duplicate` 同向复制，`single` 单侧。用 `$settings.side` 可读取参数 |
| `widthH`、`heightH` | 图层宽高，以当前胶囊高度为单位，可取 0.05～4 |
| `offsetXH`、`offsetYH` | 以胶囊高度为单位的位移，可取 −3～3 |
| `drawMode`、`strokeWidthH` | 填充 `fill` 或描边 `stroke`，描边宽度可取胶囊高度的 0.01～0.5 |
| `opacity` | 图层透明度系数，0～1。着色由 Offscript 提供 |

`scaleBind`、`rotateBind`、`offsetXBind`、`offsetYBind`、`strokeScaleBind` 和 `visibleWhen` 可填写表达式，每条最多 256 字符。用 `settings.参数名` 读取设置，`time` 以秒计。支持四则运算、比较、逻辑运算、三元条件和 `sin`、`cos`、`abs`、`min`、`max`、`clamp`。例如 `settings.twitch ? sin(time * 12) * 8 : 0` 可为 `rotateBind` 提供角度。

当前原生流体云渲染路径将音频电平和展开进度传为 0，设计动画时可依赖时间和插件设置。

## 打包与导入

将 `manifest.json`、场景 JSON 和可选预览图直接放入 ZIP 根目录。导入器最多读取 32 个文件，解压后的文件总量上限为 4 MiB。

在仓库根目录运行以下 PowerShell 命令，可打包猫耳示例。

```powershell
Compress-Archive -Path ./examples/fluid-cloud-decoration/offscript-cat-ears/* -DestinationPath ./offscript-cat-ears.zip
```

在 Offscript → 流体云装饰 → 导入本地装饰包（ZIP）中选择文件。选中样式即可查看预览，双击插件宫格可调整参数。打开流体云装饰总开关后，可在实际胶囊上检查缩放和换宽时的表现。
