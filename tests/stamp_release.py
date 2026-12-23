"""Stamp the release onto local imports and atomically precached asset URLs."""
from pathlib import Path
import json
import re

root=Path(__file__).resolve().parents[1]
version=json.loads((root/'package.json').read_text())['version']
major,minor,patch=map(int,version.split('.'))
suffix='?v='+version
assets=sorted(p for p in root.iterdir() if p.suffix in {'.js','.css','.svg','.webmanifest'} and p.name!='sw.js')
assets.append(root/'vendor/three.module.min.js')
for p in [root/'index.html',*root.glob('*.js')]:
    if p.name=='sw.js':
        continue
    s=p.read_text()
    pattern=r"""((?:from |src=|href=)['"]\./[^'"]+?\.(?:js|svg|webmanifest|css))(?:\?v=[\d.]+)?(?=['"])"""
    content=re.sub(pattern,lambda m:m.group(1)+suffix,s)
    if content!=s:p.write_text(content)
manifest=root/'manifest.webmanifest'
data=json.loads(manifest.read_text())
for icon in data['icons']:
    icon['src']=icon['src'].split('?')[0]+suffix
manifest.write_text(json.dumps(data,separators=(',',':'))+'\n')
sw=root/'sw.js'
s=sw.read_text()
tag=str(minor) if major==patch==0 else version
s=re.sub(r"const CACHE='sunline-city-v[^']+';",f"const CACHE='sunline-city-v{tag}';",s)
begin=s.index('  // start generated list')
end=s.index('  // end generated list',begin)
sw.write_text(s[:begin]+'  // start generated list\n'+''.join(
    f"  './{p.relative_to(root).as_posix()}{suffix}',\n" for p in assets)+s[end:])
print('Precache',version,len(assets),'versioned resources and both launcher URLs')
