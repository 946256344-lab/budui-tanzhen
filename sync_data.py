"""更新 file:// 的数据镜像与关卡模板镜像；标准库，无依赖。不会删除文件。"""
from pathlib import Path
import json
R=Path(__file__).resolve().parent
def read(p):return json.loads(p.read_text(encoding='utf-8'))
stories={p.stem:read(p) for p in (R/'data/story').glob('*.json')}
stories={k:v for k,v in stories.items() if isinstance(v,dict) and ('panels' in v or 'lines' in v)}
data={'title':'不对劲侦探','defaultFlow':'main','flows':{'main':read(R/'data/game.json'),'test':read(R/'data/game_test.json')},'levels':{p.stem:read(p) for p in (R/'data/levels').glob('*.json')},'story':stories}
(R/'data/game-data.js').write_text('// file:// 数据镜像；由 sync_data.py 生成。\nwindow.GAME_DATA='+json.dumps(data,ensure_ascii=False)+';\n',encoding='utf-8')
template=(R/'level-template.html').read_text(encoding='utf-8').replace('__EXTRA__',(R/'level-runtime.js').read_text(encoding='utf-8'))
(R/'level-view.js').write_text('// 关卡模板镜像；由 sync_data.py 生成。\nwindow.LEVEL_VIEW='+json.dumps(template,ensure_ascii=False)+';\n',encoding='utf-8')
print(str(R/'data/game-data.js'));print(str(R/'level-view.js'))
