#!/bin/bash
cd "$(dirname "$0")"
IP0=$(ipconfig getifaddr en0)
IP1=$(ipconfig getifaddr en1)
echo "手机与 Mac 连同一 Wi-Fi 后，用浏览器打开："
[ -n "$IP0" ] && echo "  http://${IP0}:8791/"
[ -n "$IP1" ] && echo "  http://${IP1}:8791/"
if lsof -tiTCP:8791 -sTCP:LISTEN >/dev/null 2>&1; then
  echo "服务已经在运行，直接访问上面的地址即可。"
  exit 0
fi
echo "按 Control+C 停止服务；此窗口保持打开。"
exec caffeinate -i python3 -m http.server 8791 --bind 0.0.0.0
