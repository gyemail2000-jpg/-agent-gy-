"""Pick an Agent service at startup, then pass any secret to the local Node service in memory."""
import getpass
import json
import os
from pathlib import Path
import shutil
import socket
import subprocess
import sys
import warnings

root = Path(__file__).resolve().parent.parent
node = shutil.which('node')
if not node:
    sys.exit('未找到 Node.js，请安装 Node.js 22.13 或更新版本。')

PROVIDERS = (
    ('knot', 'Knot', '官方 SDK 对话窗口'),
    ('dify', 'Dify', '创作平台服务 agent'),
    ('hy', 'HY3 / HY4', 'TokenLink 模型对话'),
    ('knot-hy', '创作助手 + 世界书 AI', 'Knot 客服，HY4 共创'),
)
LABELS = {name: label for name, label, _ in PROVIDERS}


def read_config(name):
    path = root / '.sites-runtime' / name
    return json.loads(path.read_text()) if path.exists() else {}


knot_saved = read_config('knot-config.json')
dify_saved = read_config('dify-config.json')


def is_configured(name):
    if name == 'knot':
        # This project ships a built-in Knot agent id in local-agent-server.mjs,
        # so Knot is always usable even without .sites-runtime/knot-config.json.
        return True
    if name == 'dify':
        return bool(os.environ.get('DIFY_API_KEY') or dify_saved.get('apiKey'))
    return bool(os.environ.get('HY_API_KEY'))


# Must match the server's own default so the launcher and `npm start` never disagree.
def default_provider():
    return 'knot'


def choose_provider():
    fallback = default_provider()
    if not sys.stdin.isatty():
        return fallback
    print('请选择 Agent 服务：')
    for index, (name, label, note) in enumerate(PROVIDERS, 1):
        state = '已配置' if is_configured(name) else '启动时询问'
        suffix = '，默认' if name == fallback else ''
        print(f'  {index}. {label}（{note}，{state}{suffix}）')
    while True:
        try:
            answer = input(f'输入序号后回车，直接回车使用 {LABELS[fallback]}：').strip()
        except EOFError:
            return fallback
        if not answer:
            return fallback
        if answer.isdigit() and 1 <= int(answer) <= len(PROVIDERS):
            return PROVIDERS[int(answer) - 1][0]
        print('序号无效，请重新输入。')


try:
    # An explicit provider stays non-interactive, so npm run dev:knot / dev:dify keep working.
    provider = os.environ.get('CREATOR_AGENT_PROVIDER') or choose_provider()
except KeyboardInterrupt:
    sys.exit('\n已取消，服务未启动。')
if provider not in LABELS:
    sys.exit(f'不支持的 Agent 服务：{provider}')
# Verification seam: resolve the provider without starting the server or asking for a secret.
if '--print-provider' in sys.argv:
    print(provider)
    sys.exit(0)

key = os.environ.get('HY_API_KEY', '').strip()
dify_key = ''
try:
    if provider == 'knot-hy':
        try:
            port = int(os.environ.get('CREATOR_AGENT_PORT') or 4208)
            with socket.socket() as probe:
                probe.settimeout(1)
                if port and probe.connect_ex(('127.0.0.1', port)) == 0:
                    sys.exit(f'{port} 端口正在使用。请先在原服务窗口按 Ctrl+C 停止，再重新启动。')
        except (ValueError, OverflowError, OSError):
            sys.exit('请检查本机端口设置。')
        print('世界书共创会将世界设定与讨论内容发送给 HY4。')
    if provider in ('hy', 'knot-hy'):
        with warnings.catch_warnings():
            warnings.simplefilter('error', getpass.GetPassWarning)
            key = key or getpass.getpass('请输入 HY API Token（输入不显示，不保存到文件）：').strip()
        if not key:
            sys.exit('未输入 Token，服务未启动。')
    elif provider == 'dify':
        dify_key = os.environ.get('DIFY_API_KEY') or dify_saved.get('apiKey') or getpass.getpass(
            '请输入 Dify API Key（输入不显示，不保存到文件）：').strip()
        if not dify_key:
            sys.exit('未提供 Dify API Key，服务未启动。')
except KeyboardInterrupt:
    sys.exit('\n已取消，服务未启动。')
except (getpass.GetPassWarning, EOFError):
    sys.exit('无法安全读取密钥，请在终端窗口重新启动。')
try:
    result = subprocess.run([node, str(root / 'scripts/local-agent-server.mjs')], cwd=root,
                            env={**os.environ, 'HY_API_KEY': key, 'DIFY_API_KEY': dify_key,
                                 'CREATOR_AGENT_PROVIDER': 'knot' if provider == 'knot-hy' else provider})
    sys.exit(result.returncode)
except KeyboardInterrupt:
    print('\n本机服务已停止。')
