#!/bin/bash

set -euo pipefail
STATE_ROOT="$HOME/Library/Application Support/CodexDreamSkinExtensions/starlight-sidecar"
UNINSTALL="$STATE_ROOT/package/scripts/uninstall.sh"
if [ ! -x "$UNINSTALL" ]; then
  /usr/bin/printf '%s\n' 'Starlight Sidecar is not installed.'
else
  "$UNINSTALL"
fi
/usr/bin/printf '\n卸载完成。按回车关闭窗口。\n'
read -r _
