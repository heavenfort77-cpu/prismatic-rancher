# The itch.io package: dist/ zipped with index.html at the top, and unzipped again for the test.
set -e
rm -rf out/itch/unz out/itch/*.zip
mkdir -p out/itch/unz
(cd dist && zip -qr -9 ../out/itch/Prismatic-Rancher-itch.zip .)
(cd out/itch/unz && unzip -q ../Prismatic-Rancher-itch.zip)
cmp out/itch/unz/index.html dist/index.html
ls -l out/itch/Prismatic-Rancher-itch.zip
