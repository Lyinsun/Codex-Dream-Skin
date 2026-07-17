#!/bin/bash

set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd -P)"
"$ROOT/scripts/install.sh"
/usr/bin/printf '\n安装完成。按回车关闭窗口。\n'
read -r _
