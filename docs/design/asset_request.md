# 株双六（kabusugoroku）UI共通パーツ・オーバーレイ／モーダル制作依頼書

## 1. 目的
`docs/requirements.md` および `docs/design/trade_modal.svg` で定めたビジュアル方針に基づき、
Webアプリ実装で再利用できる **「共通UIパーツ（文字なし・透過素材）」** と、画面全体の方向性を揃える **「画面モック」** を作成する。

## 2. デザイン共通ルール
- **基準テイスト**：`docs/design/trade_modal.svg` と統一する（桃鉄風の明るく親しみやすい2.5Dボードゲーム調、金縁・クリーム基調のUI）。
- **画面比率**：スマートフォン縦画面 **9:16**（基準解像度 `720×1280`）。
- **カラー規約（日本株準拠・厳守）**：
  - 上昇・利益・プラス：**赤**
  - 下落・損失・マイナス：**緑**
  - 売買マス：**紺＋金枠**
  - カードマス：**黄**

## 3. 出力形式・ディレクトリ規約（重要）
前回の `trade_modal.svg` は SVG 内に Base64 JPEG が埋め込まれた形式だったが、今後の実装・軽量化のため以下を厳守すること。

1. **共通パーツ（実装用）**：`docs/design/parts/` 配下に **1パーツ1ファイル** で出力する。
   - **形式**：**背景透過 PNG**（推奨）または **純粋なベクター SVG**（`<image href="data:image/...">` のようなラスター埋め込み禁止）。
   - **文字なし**：ボタン・リボン・枠・カードフレームにはテキストを焼き込まない（Web側で動的テキストを重ねるため）。
   - **トリミング**：不要な透過余白を最小限にトリミングする。
2. **画面モック（レイアウト確認用）**：`docs/design/mocks/` 配下に **PNG（または WebP）** で出力する（`720×1280`）。

---

## 4. 制作リスト

### Phase A：共通UIパーツ（最優先・`docs/design/parts/`）

#### A-1. モーダル・パネル枠（`docs/design/parts/frames/`）
- [x] `modal_frame_default.svg` — 標準モーダル枠（金縁＋クリーム背景、四隅装飾あり、サイズ可変・9-slice想定）
- [x] `modal_frame_checkpoint.svg` — 関所・危機イベント用モーダル枠（赤〜ダーク基調・警告感のある枠）
- [x] `card_panel_sell.svg` — 銘柄情報パネル枠（売却／緑アクセント、文字なし）
- [x] `card_panel_buy.svg` — 銘柄情報パネル枠（購入／赤アクセント、文字なし）
- [x] `card_panel_neutral.svg` — 汎用情報パネル枠（ポートフォリオ一覧・イベント説明用、紺〜白基調）

#### A-2. リボン・見出し・バッジ（`docs/design/parts/banners/`）
- [x] `ribbon_red.svg` — モーダル見出し用リボン（赤＋金縁、文字なし）
- [x] `ribbon_gold.svg` — ボーナス・配当・結果用リボン（金＋暖色、文字なし）
- [x] `ribbon_blue.svg` — 情報・カード・ニュース用リボン（紺〜青＋金縁、文字なし）
- [x] `badge_burst_gold.svg` — 強調ギザギザバッジ枠（`NEW!` / `SWAP` 等のラベル用、文字なし）
- [x] `tag_pill_frame.svg` — 市場区分ラベル用ピル枠（`東証一部`・`マザーズ`・`プライム` 等用、文字なし）

#### A-3. 共通ボタンベース（`docs/design/parts/buttons/`・文字なし）
- [x] `btn_primary_gold.svg` — メイン決定ボタン（オレンジ〜金グラデーション、立体感あり）
- [x] `btn_secondary_white.svg` — サブボタン（白＋金縁、`カードで引き直し` 等用）
- [x] `btn_danger_red.svg` — 危険・ハイリスク選択ボタン（赤系、関所のサイコロ回避など用）
- [x] `btn_close_circle.svg` — 閉じる（`×`）丸ボタン
- [x] `btn_dock_blue.svg` — 下部ドック／補助ボタン枠（ポートフォリオ・マップ・マイ株用、青系）
- [x] `btn_dock_gold.svg` — 下部ドック／カードボタン枠（黄〜金系）

#### A-4. HUD・下部ドック用アイコン（`docs/design/parts/hud/`）
- [x] `hud_calendar_frame.svg` — 上部HUD 年月カレンダー枠（文字なし）
- [x] `hud_asset_panel.svg` — 上部HUD 総資産パネル枠（コイン＆ブタ貯金箱アイコン付き、文字なし）
- [x] `hud_avatar_player1.svg` — プレイヤー1 アバター丸アイコン
- [x] `hud_ticker_bar.svg` — ニュースティッカー背景バー（左端にNEWSランプ付き、文字なし）
- [x] `icon_arrow_up_red.svg` — 上昇矢印アイコン（赤）
- [x] `icon_arrow_down_green.svg` — 下落矢印アイコン（緑）
- [x] `icon_portfolio_bag.svg` — 下部ドック用 ポートフォリオ鞄アイコン
- [x] `icon_card_hand.svg` — 下部ドック用 カード手札アイコン
- [x] `dice_1.svg` 〜 `dice_6.svg` — 3D風サイコロ画像（出目1〜6の6枚）

#### A-5. 盤面マス・カード枠・演出アイコン（`docs/design/parts/game/`）
- [x] `tile_trade.svg` — 盤面マス：売買マス（紺＋金枠・取引所アイコン）
- [x] `tile_up.svg` — 盤面マス：株価上昇マス（赤・上昇矢印）
- [x] `tile_down.svg` — 盤面マス：株価ダウンマス（緑・下落矢印）
- [x] `tile_card.svg` — 盤面マス：カードマス（黄・トランプ）
- [x] `card_frame_defense.svg` — 防御系カード枠テンプレート（青・緑基調、イラスト枠＆テキスト枠は空）
- [x] `card_frame_attack.svg` — 攻撃系カード枠テンプレート（赤・金基調、イラスト枠＆テキスト枠は空）
- [x] `fx_swap_arrows.svg` — 銘柄入れ替え（SWAP）用 回転矢印エフェクト
- [x] `fx_dividend_coins.svg` — 配当入金・ボーナス用 コインエフェクト
- [x] `fx_shield.svg` — 防御カード発動・暴落回避用 シールドアイコン
- [x] `fx_warning.svg` — 関所・暴落イベント用 警告アイコン
- [x] `fx_delist_paper.svg` — 上場廃止（破綻・紙くず）演出アイコン
- [x] `fx_tob_handshake.svg` — 上場廃止（TOB・MBO 現金化）演出アイコン

---

### Phase B：画面モック（レイアウト確認用・`docs/design/mocks/`）
Phase A のパーツとテイストを揃えた `720×1280` の完成イメージ（PNG / WebP）。

- [x] `mock_main_board.png` — 通常メイン画面（モーダルなし：上部HUD＋2.5Dアイランド盤面＋下部アクションドック＋マップ/マイ株ボタン）
- [x] `mock_portfolio_modal.png` — ポートフォリオ確認モーダル（保有株一覧、取得単価／現在値、評価損益（赤／緑）、現金・借金・総資産内訳）
- [x] `mock_checkpoint_modal.png` — 関所イベントモーダル（例：2008年9月 リーマンショック、解説＋「受け入れる／防御カード／サイコロ回避チャレンジ」の3選択肢）
- [x] `mock_cards_modal.png` — カード手札モーダル（防御系・攻撃系カードの一覧と効果・使用ボタン）
- [x] `mock_event_toast.png` — 簡易イベント通知オーバーレイ（赤マス・緑マス・配当・株式分割・上場廃止などの短時間ポップアップ）
- [x] `mock_result_screen.png` — リザルト画面（最終総資産、収益率、資産推移グラフ、投資家称号、リプレイボタン）

---

## 5. 納品・完了報告ルール
- 各ファイルの生成が終わったら、本ファイル内の該当チェックボックスを `[x]` に更新すること。
- Phase A → Phase B の順で進め、まずは **Phase A（共通UIパーツ）** を優先して完了させること。
- 完了後、生成ファイル一覧（パス・解像度・ファイルサイズ・透過有無）をまとめて報告すること。

---

## 6. 納品メモ（2026-12-13）
- **Phase A（42点）**：MCP `write_file` が UTF-8 テキスト専用のため、規約「純粋なベクター SVG（ラスター埋め込み禁止・文字なし・背景透過）」に従い、`docs/design/parts/` 配下に純SVGとして全42点を直接配置済み（透過PNG変換版も同梱ZIPで提供）。
- **Phase B（6点）**：`720×1280` PNG 6枚を生成済み（バイナリPNGのため配布ZIP `kabusugoroku_phase_b_mocks.zip` から `docs/design/mocks/` へ展開して配置）。
