"""Rewrite every model reference in a Dify DSL, so an import only needs one edit instead of five.

用法：
  python3 dify/retarget-models.py --model deepseek-v4.1-flash
  python3 dify/retarget-models.py --model deepseek-v4-pro --flash-model deepseek-v4.1-flash
  python3 dify/retarget-models.py --list        # 只列出当前引用，不改动

默认读 dify/creator-service-agent.dsl.yml，写 dify/creator-service-agent.retargeted.dsl.yml，不覆盖原文件。
--model      替换主模型（原 deepseek-v3.1-terminus 的 4 个节点）
--flash-model 替换分流节点模型（原 deepseek-v4-flash），缺省时跟随 --model
--provider   同时替换 provider，缺省保持原值
"""
import argparse
from pathlib import Path
import sys

import yaml

ROOT = Path(__file__).resolve().parent
SOURCE = ROOT / 'creator-service-agent.dsl.yml'
TARGET = ROOT / 'creator-service-agent.retargeted.dsl.yml'
MAIN_MODEL = 'deepseek-v3.1-terminus'
FLASH_MODEL = 'deepseek-v4-flash'


def model_nodes(doc):
    for node in doc['workflow']['graph']['nodes']:
        if node['data'].get('model'):
            yield node


def main():
    parser = argparse.ArgumentParser(description='批量替换 Dify DSL 中的模型引用')
    parser.add_argument('--model', help='主模型名，替换原 ' + MAIN_MODEL)
    parser.add_argument('--flash-model', help='分流节点模型名，替换原 ' + FLASH_MODEL + '，缺省跟随 --model')
    parser.add_argument('--provider', help='同时替换 provider，缺省保持原值')
    parser.add_argument('--source', default=str(SOURCE))
    parser.add_argument('--out', default=str(TARGET))
    parser.add_argument('--list', action='store_true', help='只列出当前模型引用')
    args = parser.parse_args()

    doc = yaml.safe_load(Path(args.source).read_text(encoding='utf-8'))
    nodes = list(model_nodes(doc))
    if args.list or not args.model:
        for node in nodes:
            model = node['data']['model']
            print(f"{node['id']}  {node['data']['title']:<14} → {model['name']}  ({model['provider']})")
        if not args.model:
            print('\n未提供 --model，仅列出，未改动任何文件。', file=sys.stderr)
        return

    flash = args.flash_model or args.model
    changed = []
    for node in nodes:
        model = node['data']['model']
        before = model['name']
        if before == MAIN_MODEL:
            model['name'] = args.model
        elif before == FLASH_MODEL:
            model['name'] = flash
        else:
            model['name'] = args.model
        if args.provider:
            model['provider'] = args.provider
        changed.append((node['data']['title'], before, model['name']))

    out = Path(args.out)
    out.write_text(yaml.safe_dump(doc, allow_unicode=True, sort_keys=False, width=4096), encoding='utf-8')

    # 回读校验，确认没有残留旧模型名，且结构仍然完整。
    check = yaml.safe_load(out.read_text(encoding='utf-8'))
    left = [n['data']['model']['name'] for n in model_nodes(check)
            if n['data']['model']['name'] in (MAIN_MODEL, FLASH_MODEL)]
    graph = check['workflow']['graph']
    print(f'已写出 {out}')
    for title, before, after in changed:
        print(f'  {title:<14} {before} → {after}')
    print(f'  节点 {len(graph["nodes"])}，边 {len(graph["edges"])}，残留旧模型名 {len(left)}')
    if left or len(graph['nodes']) != 15 or len(graph['edges']) != 17:
        sys.exit('校验未通过')


if __name__ == '__main__':
    main()
