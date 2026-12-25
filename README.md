# 食菜｜雙北蔬食地圖

今天吃什麼？白天打開錦盒，晚上點一盞燈，抽一家蔬食。

網站：https://harvey112-ai.github.io/shicai/

## 怎麼改店家

店家都在 `src/shops.json`，一行一家：

| 欄位 | 內容 |
|---|---|
| `big`、`sub` | 卡片上的大字和小字 |
| `k` | 種類：飯、麵、鍋、異、合、早、甜 |
| `d` | 兩道招牌菜，寫在船帆上，每道最好四個字以內 |
| `note` | 直排標語，用逗號分成兩句 |
| `veg` | 純素、素食、葷素 |
| `five`、`egg`、`milk` | 有沒有五辛、蛋、奶：0 沒有、1 有、2 可以選；不知道就不要寫 |
| `vs` | 素別的章，例如「不加五辛」 |
| `week` | 週日到週六的營業時間，公休寫「休」 |
| `lo`、`hi` | 每人大約多少錢 |

改完重新組合：

```
cd src
npm install
pip install fonttools brotli
python3 build.py
```

`index.html` 就會更新。

## 檔案

- `src/page.html` 版面和樣式，`src/app.js` 抽籤和地圖
- `src/boats.js` 七種船和大吉寶船，`src/icons.js` 食物小圖標
- `src/geo.py` 河、捷運、主要道路的座標
- `src/roads.js` 放大後的街道和路名，開地圖時向 OpenFreeMap 讀取；讀不到就用內建的主要道路

## 資料來源

- 地圖：© OpenStreetMap 貢獻者（ODbL），街道圖磚由 OpenFreeMap 提供，© OpenMapTiles
- 店家時間、價位、招牌菜：整理自 Google 地圖，去之前請再確認。素別請以店家說明為準。
- 字型：Yuji Boku、LXGW WenKai TC（SIL OFL 1.1）。地圖程式：Leaflet（BSD-2）
