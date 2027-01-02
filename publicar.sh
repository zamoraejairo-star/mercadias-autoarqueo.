#!/bin/sh
# Marca la versión en las páginas y en version.json antes de publicar
V=$(date +%Y%m%d%H%M%S)
sed -i "s/var V = '[^']*';/var V = '$V';/" index.html admin.html
sed -i -E "s/(recargos|nomina-web|ventas|portal|diseno)\.js\?v=[0-9]+/\1.js?v=$V/g" admin.html nomina.html index.html
sed -i -E "s/diseno\.css\?v=[0-9]+/diseno.css?v=$V/g" admin.html nomina.html index.html
printf '{"v":"%s"}\n' "$V" > version.json
echo "$V"
