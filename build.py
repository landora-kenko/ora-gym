import re, json, os, shutil, subprocess
# Gera docs/index.html: junta HTML + CSS + JS num arquivo só e minifica (esbuild) quando disponível.
ESB = os.path.join('node_modules', '.bin', 'esbuild')
def mini(code, loader):
    if os.environ.get('NO_MINIFY') or not os.path.exists(ESB): return code
    try:
        r = subprocess.run([ESB, '--minify', f'--loader={loader}', '--target=es2020,safari14', '--legal-comments=none'], input=code.encode(), capture_output=True, timeout=60)
        return r.stdout.decode() if r.returncode == 0 and r.stdout else code
    except Exception: return code
# mapa vetorial (nítido em qualquer tela): MapLibre servido junto com o site
os.makedirs('docs/vendor', exist_ok=True)
for src, dst in [('node_modules/maplibre-gl/dist/maplibre-gl.js', 'docs/vendor/maplibre-gl.js'), ('node_modules/maplibre-gl/dist/maplibre-gl.css', 'docs/vendor/maplibre-gl.css'), ('node_modules/@maplibre/maplibre-gl-leaflet/dist/leaflet-maplibre-gl.js', 'docs/vendor/leaflet-maplibre-gl.js')]:
    if os.path.exists(src): shutil.copyfile(src, dst)
h=open('index.dev.html').read()
h=h.replace('<link rel="stylesheet" href="src/styles.css">','<style>\n'+mini(open('src/styles.css').read(),'css')+'\n</style>')
def rep(m): return '<script>\n'+mini(open(m.group(1)).read(),'js')+'\n</script>'
def mod(m): return '<script type="module">\n'+mini(open(m.group(1)).read(),'js')+'\n</script>'
h=re.sub(r'<script type="module" src="(src/[^"]+)"></script>',mod,h)
h=re.sub(r'<script src="(src/[^"]+)"></script>',rep,h)
open('docs/index.html','w').write(h)
json.dump({"name":"OraGym","short_name":"OraGym","lang":"pt-BR","start_url":"./","scope":"./","display":"standalone","background_color":"#0B0B0B","theme_color":"#0B0B0B",
  "icons":[{"src":"photos/brand/icon-192.png","sizes":"192x192","type":"image/png"},{"src":"photos/brand/icon-512.png","sizes":"512x512","type":"image/png","purpose":"any"},{"src":"photos/brand/icon-maskable-512.png","sizes":"512x512","type":"image/png","purpose":"maskable"}]},open('docs/manifest.webmanifest','w'),ensure_ascii=False,indent=1)
print(len(h))
