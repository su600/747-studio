"""Rebuild the portable viewer without node_modules or network requests."""
from pathlib import Path
import re
root=Path(__file__).resolve().parent
page=(root/'index.html').read_text(encoding='utf-8')
def inline(m):
    js=(root/m[1]).read_text(encoding='utf-8')
    return '<script>\n'+js.replace('</script',r'<\/script')+'\n</script>'
page=re.sub(r'<script src="([^"]+)"></script>',inline,page)
license=(root.parent/'LICENSE-three.txt').read_text(encoding='utf-8')
page=page.replace('</head>','<!--\n'+license+'\n-->\n</head>')
(root.parent.parent/'index.html').write_text(page,encoding='utf-8')
