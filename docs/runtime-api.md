# 运行时 JS 协议（`window.OffscriptStage`）

插件页面运行在 Offscript 提供的离线 WebView 沙盒中。宿主通过调用全局对象 `window.OffscriptStage` 的 4 个方法向插件同步歌词、外观、播放时钟与音频频谱，并检测首帧就绪状态。

---

## 接口总览

插件脚本加载完成后，必须在全局挂载 `window.OffscriptStage`：

```ts
interface OffscriptStageAPI {
  apply(
    track: TrackPayload | null,
    look: LookPayload,
    clock: ClockPayload,
    revision: number
  ): void;

  setClock(clock: ClockPayload): void;

  setAudio?(
    seed: string,
    power: number,
    bass: number,
    treble: number,
    mid: number
  ): void;

  state(): {
    ready: number;
    error: string | null;
  };
}
```

---

## 方法详解

### 1. `apply(track, look, clock, revision)`
在以下时机触发：
- 页面首次加载完成（`track` 非空）；
- 切换歌曲或远程更精准的逐字歌词（AMLL TTML）到达（`track` 非空）；
- 用户修改了字体、字号、或插件自定义参数（`track` 为 `null`，仅更新 `look` 和 `clock`）。

**关键要求**：完成该 `revision` 的首帧绘制后，将 `state().ready` 更新为 `revision`。宿主确认首帧提交后，才会平滑隐藏原生歌词并显示插件舞台（避免白屏/闪烁）。

### 2. `setClock(clock)`
播放状态变化（播放、暂停、拖动进度条、熄屏/亮屏切换）时高频触发。
- 插件应记录 `clock` 及收到时的 `performance.now()`，在 `requestAnimationFrame` 中自行按 `speed` 插值计算当前播放时间：

```js
function currentPositionSec() {
  if (!clock.animate || !clock.speed) return clock.position;
  const dt = (performance.now() - clockReceivedAt) / 1000;
  const pos = clock.position + dt * clock.speed;
  return clock.duration > 0 ? Math.min(pos, clock.duration) : pos;
}
```

### 3. `setAudio(seed, power, bass, treble, mid)`（可选）
仅当 `manifest.json` 声明 `capabilities.audioSpectrum: true` 时，宿主在亮屏播放期间以 ~30Hz 推送：
- `seed`：当前曲目种子字符串，用于区分切歌。
- `power`：全频段平均能量（`0.0 ~ 1.0`）。
- `bass`：低频能量（`0.0 ~ 1.0`，适合驱动光晕/缩放脉冲）。
- `mid`：中频能量（`0.0 ~ 1.0`，人声主要频段）。
- `treble`：高频能量（`0.0 ~ 1.0`，适合驱动星光/颗粒闪烁）。

### 4. `state()`
宿主会定时轮询此方法：
- `ready`（`number`）：已成功渲染的最新 `revision` 编号。若超过 **20 秒**未达到宿主期望的 `revision`，宿主会判定超时并熔断回退。
- `error`（`string | null`）：若插件内部发生不可恢复错误（如 WebGL 上下文丢失），可在此返回错误描述，宿主将优雅回退原生歌词。

---

## 数据结构详解

### `TrackPayload`
```json
{
  "seed": "14928371",
  "title": "夜空中最亮的星",
  "artist": "逃跑计划",
  "album": "世界",
  "preview": false,
  "lines": [
    {
      "fullText": "夜空还留着一点光",
      "startTime": 12.4,
      "endTime": 15.8,
      "translation": "A trace of light remains in the night sky",
      "romanization": null,
      "words": [
        { "text": "夜", "startTime": 12.4, "endTime": 12.85 },
        { "text": "空", "startTime": 12.85, "endTime": 13.3 }
      ]
    }
  ]
}
```
> 所有时间单位均为 **秒（`number`）**。`preview: true` 表示当前处于 App 设置页预览模式。

### `LookPayload`
```json
{
  "fontScale": 1.0,
  "fontFamily": "sans-serif",
  "fontWeight": 700,
  "palette": "#FFFFFF",
  "stageCover": "https://offscript-plugin.invalid/stage-cover/track-3",
  "coverColors": ["#2A3B5C", "#7DD3FC", "#111827", "#E5E7EB"],
  "inlineSubtitles": "none",
  "settings": {
    "accent": "#7DD3FC",
    "glow": 65,
    "align": "center",
    "showCover": true
  }
}
```
- `stageCover`：仅当声明 `capabilities.albumCover: true` 且曲目有封面时提供，可直接赋给 `<img src>` 或 `Image` 对象加载。
- `coverColors`：宿主从专辑封面提取的 4 个主色（`#RRGGBB`），适合自动配色。
- `inlineSubtitles`：`"none"` | `"translation"` | `"romanization"` | `"both"`，供声明 `inlineSubtitles: true` 的插件决定显示哪些副轨。
- `settings`：与 `manifest.json` 中 `settings[].key` 对应的当前配置值。

### `ClockPayload`
```json
{
  "position": 12.62,
  "speed": 1.0,
  "duration": 252.0,
  "animate": true
}
```

---

## 省电与稳定性最佳实践

1. **严格遵守 `clock.animate`**：当 `clock.animate === false`（熄屏、AOD、锁屏隐藏或暂停）时，**必须立即停止 `requestAnimationFrame` 循环**，仅在 `setClock` 到达时重绘单帧，防止后台高耗电。
2. **适应任意容器尺寸**：锁屏舞台可能是竖屏卡片区域，也可能是预览页的 1.52:1 横向卡片，务必监听 `resize` 并使用百分比/响应式字号（乘以 `look.fontScale`）。
3. **透明背景**：当 `capabilities.transparentBackdrop: true` 时，`html, body` 应设置 `background: transparent`。
4. **切歌清理**：当 `apply` 传入新的非空 `track` 时，重置行索引、粒子队列与缓存，避免残留上一首歌的文字。
5. **不依赖外网资源**：沙盒完全断网，禁止引用 Google Fonts CDN 或远程图片；自定义字体请打包为 `.woff2` 放在 `assets/` 目录内并通过 `@font-face` 引用。
