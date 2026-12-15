# 雙語生物課堂播放器 · Skill + Sample

先解壓整個 ZIP，打開 `sample/index.html`。選一個課題，例如 BB04 細胞膜，試由筆記頁跳去相關活動，再比較逐步播放同連續播放。睇 SB02 時可以拖動中間分隔線，比較半屏同闊屏下嘅模型。

## 交畀另一位 Codex 使用者

將整個 `skills/bilingual-science-classroom` 資料夾複製去對方嘅 `~/.agents/skills/`，再開新對話。將解壓後嘅 `sample` 放喺對方嘅專案，並提供新課題嘅筆記。

可以直接輸入

> 用 $bilingual-science-classroom，參考 sample/index.html，將附件筆記嘅第一個實驗整成中英雙語逐步活動。我要一按播一步，可以即刻跳下一步，兩組結果同時睇到。整好後用半屏同全屏各試一次。

## 樣本檔案

| 想了解 | 由呢度開始 |
| --- | --- |
| 網頁入口與載入次序 | `sample/index.html` |
| 課題、分頁及活動連結 | `sample/lesson-catalog.js`、`sample/expansion-catalog.js`、`sample/nutrition-activities.js` |
| 筆記分屏及批註 | `sample/player-split.js`、`sample/notes-annotation.js` |
| 逐步播放及時間設定 | `sample/step-deck.js`、`sample/lesson-clip-timing.js` |
| 顯微鏡、細胞及營養模型 | `sample/cell-apps/`、`sample/nutrition-apps/` |

要部署去 Netlify，可以直接上載解壓後嘅 `sample` 資料夾，網站根目錄就會有 `index.html`。本機影片、筆記及互動教材已隨包附上。透過外部平台開啟嘅簡報需要網絡。
