@echo off
title Solar-Mall 清理重启工具
color 0A

echo [1/5] 正在强力终止所有卡死的 Node 进程...
:: 强制关闭所有 node 进程，确保没有文件被占用
taskkill /f /im node.exe >nul 2>&1

echo [2/5] 正在深度清理 Next.js 和 Payload 缓存...
:: 删除 .next 释放 C 盘空间，删除 .payload 解决 Schema 同步问题
if exist .next rd /s /q .next
if exist .payload rd /s /q .payload

echo [3/5] 释放系统内存并等待冷静期 (5秒)...
:: 给系统一点时间释放文件句柄，防止 ENOENT 报错
timeout /t 5 /nobreak >nul

echo [4/5] 验证依赖环境...
:: 检查是否有 node_modules，防止空跑
if not exist node_modules (
    echo [!警告!] 找不到 node_modules，正在尝试自动安装...
    call pnpm install
)

echo [5/5] 正在启动开发服务器 (请在看到 "Ready" 字样后再刷新浏览器)...
echo ------------------------------------------------------------
:: 启动 pnpm dev (或 npm run dev)
call pnpm dev

pause