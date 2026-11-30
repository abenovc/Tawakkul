#!/bin/sh
# Публикация обновления: ./tools/release.sh "Что изменилось"
# Меняет версию кэша приложения (телефоны скачают новые файлы), делает коммит и отправляет на GitHub.
# Через 1–2 минуты GitHub Pages обновит сайт, а установленное приложение — при следующем открытии.
set -e
cd "$(dirname "$0")/.."
V="tawakkul-$(date +%Y%m%d-%H%M)"
sed -i '' "s/^const VERSION = '[^']*';/const VERSION = '$V';/" sw.js
git add -A
git commit -m "${1:-Обновление}" -m "Версия $V"
git push
echo "Готово: $V"
