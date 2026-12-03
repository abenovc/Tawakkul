#!/bin/sh
# Иконки приложения из assets/app/logo.svg (крупные) и assets/app/favicon.svg (мелкие).
# Нужен Google Chrome. Запуск: ./tools/app_icons.sh
set -e
cd "$(dirname "$0")/../assets/app"
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
TMP=$(mktemp -d)
render() { # svg размер файл
  printf '<!doctype html><style>html,body{margin:0;background:transparent}img{display:block}</style><img src="%s" width="%s" height="%s">' "$PWD/$1" "$2" "$2" > "$TMP/i.html"
  "$CHROME" --headless=new --disable-gpu --hide-scrollbars --allow-file-access-from-files --default-background-color=00000000 \
    --force-device-scale-factor=1 --window-size="$2,$2" --screenshot="$PWD/$3" "file://$TMP/i.html" 2>/dev/null
  echo "$3 ($2×$2)"
}
render logo.svg 512 icon-512.png
render logo.svg 192 icon-192.png
render logo.svg 180 apple-touch-icon.png
render favicon.svg 32 favicon-32.png
rm -rf "$TMP"
