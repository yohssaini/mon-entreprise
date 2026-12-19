import sys,re
src='src/'
css=open(src+'style.css').read()
peer=open('src/peerjs.min.js').read()
peer+='\n;'+open('src/mqtt.min.js').read()
js='\n'.join(open(src+f).read() for f in ['data.js','persos.js','engine.js','net.js','app.js'])
import subprocess,os
ESB='/home/user/tools/node_modules/.bin/esbuild'
def down(code):
    if not os.path.exists(ESB): return code
    r=subprocess.run([ESB,'--loader=js','--target=es2017','--log-level=error'],input=code,capture_output=True,text=True)
    if r.returncode: sys.exit('esbuild: '+r.stderr)
    return r.stdout
js=down(js); peer=down(peer)
js=js.replace('</script','<\\/script')
peer=peer.replace('</script','<\\/script')
html=f'''<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="version" content="2026-12-19.13">
<title>Mon entreprise : simulation de gestion</title>
<meta name="description" content="Simulation de gestion d'entreprise en classe : chaque élève dirige un salon de coiffure, un institut, un laboratoire de prothèse, un service d'aide à domicile ou une micro-crèche.">
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Libre+Franklin:wght@400;500;600;700;800;900&display=swap" rel="stylesheet">
<style>{css}</style></head>
<body><div id="root"><div class="center"><p>Chargement du jeu…</p></div></div>
<noscript>Ce jeu a besoin de JavaScript.</noscript>
<script>{peer}</script>
<script>{js}</script>
</body></html>'''
import os

open('index.html','w').write(html)
print(len(html))
