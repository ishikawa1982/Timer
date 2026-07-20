# Clockwork Reunion Timer 🕰️

> 時間になると、離れ離れだった二人が会える。

普通のタイマーではありません。木製のからくり時計をモチーフにした、物語のあるタイマー
Web アプリです。タイマーをセットして時間になると時計塔が目覚め、普段は左右の扉の奥に
離れて暮らすエルフ姫とドワーフ王が、中央にせり出す木の橋の上で再会します。織姫と彦星の
ように、タイマーが鳴っている間だけ二人は一緒に過ごせます。

HTML・CSS・JavaScript だけで動作し、ビルド不要。GSAP はリポジトリに同梱しているため
オフライン（PWA）でも完全に動きます。効果音はすべて Web Audio API で合成しており、
バイナリ音源ファイルは一切使っていません。

## ✨ 特長

- **物語のある演出** — 静寂 → 起動 → 扉 → 登場 → 橋 → 再会 → 鳴動 → お別れの 8 フェーズ
- **手描き風 SVG キャラクター** — エルフ姫（白と緑の衣装・金髪）とドワーフ王（赤い服・王冠・白髭）
- **GSAP による 60fps アニメーション** — 歯車・振り子・扉・橋・歩行・表情
- **Web Audio 合成サウンド** — ゼンマイ / 歯車 / ベル / 鐘 / 木が動く音（ON/OFF 可）
- **温かい世界観** — 木目・真鍮・暖色照明・ガラスの反射・木のおもちゃのような揺れ
- **レスポンシブ** — スマホでも PC でも美しく表示
- **ダークモード対応** — OS 設定に追従、手動トグルも可能
- **アクセシビリティ対応** — キーボード操作・フォーカス表示・`aria-live` 通知・`prefers-reduced-motion`
- **PWA** — Service Worker によるオフライン動作、ホーム画面への追加に対応

## 🚀 使い方

静的ファイルなので、任意の HTTP サーバーで配信するだけです（Service Worker と
ES Modules のため `file://` 直開きではなく HTTP 経由で開いてください）。

```bash
# 例: Python の簡易サーバー
python3 -m http.server 8000
# → http://localhost:8000 を開く
```

1. プリセット（1/3/5/10 分）または分・秒を入力して時間を設定
2. **START** で計測開始
3. 時間になると自動でからくり演出がはじまり、二人が再会します
4. **STOP** でお別れの鐘が鳴り、二人は名残惜しく左右へ帰っていきます
5. **RESET** でいつでも静かな時計に戻せます

## 🗂️ ファイル構成

```
index.html                 メインのマークアップ（インライン SVG の時計）
style.css                  テーマ・レスポンシブ・ダークモード
script.js                  全体のオーケストレーション（ES Module エントリ）
manifest.webmanifest       PWA マニフェスト
service-worker.js          オフラインキャッシュ
assets/
  vendor/gsap.min.js       同梱した GSAP
  js/timer.js              ドリフトしないカウントダウン状態機械
  js/audio.js              Web Audio 合成エンジン
  js/scene.js              GSAP による演出タイムライン
  js/characters.js         キャラクターの SVG ファクトリ
  images/                  PWA アイコン
```

## 🛠️ 技術

HTML / CSS / JavaScript (ES Modules) / SVG / GSAP / Web Audio API / PWA
