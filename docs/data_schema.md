# 株双六（kabusugoroku）株価・歴史データ JSON スキーマ仕様

他のLLMやスクリプトで2005年〜2025年の実史データ（100〜250社＋4指標＋関所イベント）を収集・整形する際は、以下のJSON構造に合わせて出力してください。`src/data/` にそのまま差し替え可能です。

## 1. 4指標データ（`indices.json`）
2005-01 〜 2025-12（全252ヶ月）の月末終値。

```json
[
  {
    "ym": "2008-09",
    "nikkei": 11259,
    "topix": 1087,
    "dow": 10850,
    "nasdaq": 2091
  }
]
```

## 2. 個別銘柄データ（`stocks.json`）
日本株100〜250社（主力・新興・上場廃止パック）。価格は見やすく丸めた当時の月末株価（円）、保有・計算は全銘柄 **1株単位**。

```json
[
  {
    "code": "6758",
    "name": "ソニーグループ",
    "sector": "電気機器",
    "icon": "🏢",
    "listedYm": "2005-01",
    "marketHistory": [
      { "fromYm": "2005-01", "label": "東証一部" },
      { "fromYm": "2022-04", "label": "プライム" }
    ],
    "dividendMonths": [3, 9],
    "dividendYieldAnnual": 0.012,
    "splits": [
      { "ym": "2024-10", "ratio": 5 }
    ],
    "prices": {
      "2005-01": 3950,
      "2008-09": 3180
    }
  },
  {
    "code": "9205",
    "name": "旧日本航空（破綻）",
    "sector": "空運業",
    "icon": "✈️",
    "listedYm": "2005-01",
    "delisted": {
      "ym": "2010-02",
      "reason": "bankruptcy",
      "message": "会社更生法適用申請により上場廃止（株式価値0円）"
    },
    "marketHistory": [
      { "fromYm": "2005-01", "label": "東証一部" }
    ],
    "dividendMonths": [3],
    "dividendYieldAnnual": 0.0,
    "prices": {
      "2009-12": 67,
      "2010-01": 3
    }
  }
]
```

- `delisted.reason`: `"bankruptcy"` / `"scandal"`（価値0円）または `"tob"` / `"mbo"`（`buyoutPrice` で強制現金化）
- `splits`: 株式分割が発生した年月と分割比率（例：`ratio: 5` で保有株数が5倍・取得単価が1/5に自動調整）

## 3. 関所イベント（`checkpoints.json`）
該当月に到達すると強制発動。回避手段は **1プレイ中1枚限定発行の関所回避レアカード** のみ。

```json
[
  {
    "id": "lehman_2008_09",
    "ym": "2008-09",
    "title": "リーマンショック",
    "description": "米リーマン・ブラザーズ破綻で世界的な金融危機が発生！",
    "portfolioShockPct": -0.12,
    "cashShock": -500000
  }
]
```
