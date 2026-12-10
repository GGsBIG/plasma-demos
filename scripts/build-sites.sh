#!/usr/bin/env bash
# 產生 WordPress 用的靜態 HTML,三個網站分開放、分開上傳(repo 根目錄的 上傳WordPress/,不進 git):
#   上傳WordPress/一般客戶/ + 一般客戶.zip  → 入口頁、元件總覽、架構概覽、製造業、醫院、金融業、K8s Sentinel、為什麼需要 Kubernetes……(不含秀傳)
#   上傳WordPress/秀傳醫院/ + 秀傳醫院.zip  → 秀傳專用首頁、秀傳情境、Oracle 減壓故事、元件總覽
#   上傳WordPress/秀傳Oracle減壓/ + 秀傳Oracle減壓.zip → Oracle 減壓故事單獨一頁(logo 連回官網首頁)
# zip 裡直接是網站檔案(沒有外層資料夾):進到 WordPress 上要放的那個資料夾,上傳後解壓即可,
# 網站全用相對路徑,放在哪個網址底下都能用。release/ 是中間產物(general/hub 的開發伺服器也讀它)。
#
#   npm run build:sites      (或直接 ./scripts/build-sites.sh)
set -euo pipefail
REPO="$(cd "$(dirname "$0")/.." && pwd)"   # plasma-demos
G="$REPO/general"            # 一般客戶網站的 app
SCD="$REPO/showchwan"        # 秀傳醫院網站的 app
ORD="$REPO/showchwan-oracle" # Oracle 減壓故事
# 製造業版在另一個 private repo:預設找本 repo 旁邊,找不到就用 ~/Brobridge/demos/ 底下那份;也可以用 MFG=路徑 指定
MFG="${MFG:-$REPO/../plasma-data-isolation-demo}"
[ -d "$MFG" ] || MFG="$HOME/Brobridge/demos/plasma-data-isolation-demo"
[ -d "$MFG" ] || { echo "找不到製造業版 repo(plasma-data-isolation-demo),用 MFG=路徑 ./scripts/build-sites.sh 指定" >&2; exit 1; }
REL="$REPO/release"
OUT="$REL/demos"
SC="$REL/showchwan"
OR="$REL/oracle"
rm -rf "$REL" && mkdir -p "$OUT" "$SC"

# 本 repo 是 npm workspaces:所有 app 共用根目錄的 node_modules
[ -d "$REPO/node_modules" ] || (cd "$REPO" && npm ci --silent)
# 製造業 repo 是獨立專案,用它自己的 node_modules
[ -d "$MFG/node_modules" ] || (cd "$MFG" && npm ci --silent)

# build <app 資料夾> <輸出資料夾> [其他 vite 參數]:先型別檢查再 build
build() { local dir="$1" out="$2"; shift 2; (cd "$dir" && npx tsc -b && npx vite build "$@" --outDir "$out" --emptyOutDir --logLevel warn); }

echo "› 入口頁與技術頁"
build "$G/hub" "$OUT"
echo "› 製造業版"
build "$MFG" "$OUT/manufacturing" --base ./
echo "› 醫院版"
build "$G/hospital" "$OUT/hospital" --base ./
echo "› 金融業版"
build "$G/finance" "$OUT/finance" --base ./
echo "› 醫院 UI 操作"
build "$G/ui-hospital" "$OUT/ui-hospital" --base ./
echo "› Plasma 操作 demo(官網同一份)"
build "$G/ops" "$OUT/ops" --base ./
echo "› View 與 Materialized View 圖解"
build "$G/views" "$OUT/views" --base ./
echo "› K8s Sentinel 情境"
build "$G/sentinel" "$OUT/sentinel" --base ./
echo "› Plasma 架構概覽"
build "$G/architecture" "$OUT/architecture" --base ./
echo "› 從紙本檔案到資料平台"
build "$G/paper-to-data" "$OUT/paper-to-data" --base ./
echo "› 為什麼需要 Kubernetes"
build "$G/k8s" "$OUT/k8s" --base ./
echo "› Power BI 簡報"
mkdir -p "$OUT/powerbi" && cp -R "$G/powerbi/." "$OUT/powerbi/"

echo "› 秀傳網站:首頁、元件總覽、秀傳情境"
(cd "$G/hub" && VITE_SITE=showchwan npx vite build --outDir "$SC" --emptyOutDir --logLevel warn)
build "$SCD/demo" "$SC/demo" --base ./
echo "› 秀傳網站:Oracle 減壓故事(獨立的另一版)"
build "$ORD/oracle" "$SC/oracle" --base ./
echo "› Oracle 減壓故事:單獨一頁的版本"
(cd "$ORD/oracle" && VITE_STANDALONE=1 npx vite build --base ./ --outDir "$OR" --emptyOutDir --logLevel warn)

# 所有頁面都不讓搜尋引擎收錄
for f in "$OUT"/*/index.html "$SC"/*/index.html "$OR"/index.html; do
  grep -q 'name="robots"' "$f" || perl -0pi -e 's/<head>/<head>\n    <meta name="robots" content="noindex, nofollow">/' "$f"
done
find "$REL" -name .DS_Store -delete

UP="$REPO/上傳WordPress"
rm -rf "$UP" && mkdir -p "$UP"
cp -R "$OUT" "$UP/一般客戶" && cp -R "$SC" "$UP/秀傳醫院" && cp -R "$OR" "$UP/秀傳Oracle減壓"
(cd "$UP/一般客戶" && zip -qr ../一般客戶.zip .)
(cd "$UP/秀傳醫院" && zip -qr ../秀傳醫院.zip .)
(cd "$UP/秀傳Oracle減壓" && zip -qr ../秀傳Oracle減壓.zip .)
du -sh "$UP"/*
