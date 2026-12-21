#!/bin/sh
# Marca la versión en las páginas y en version.json antes de publicar
V=$(date +%Y%m%d%H%M%S)
sed -i "s/var V = '[^']*';/var V = '$V';/" index.html admin.html
printf '{"v":"%s"}\n' "$V" > version.json
echo "$V"
