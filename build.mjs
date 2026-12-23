// Baut www/ aus web/ (Oberfläche) und src/ (iPhone-Teil). Aufruf: npm run build
import fs from 'node:fs';import crypto from 'node:crypto';import {build} from 'esbuild';
fs.rmSync('www',{recursive:true,force:true});fs.mkdirSync('www');
for(const f of fs.readdirSync('web'))if(f!=='index.html')fs.copyFileSync('web/'+f,'www/'+f);
fs.copyFileSync('src/platform.js','www/platform.js');
fs.copyFileSync('node_modules/@zxing/library/umd/index.min.js','www/zxing.js');
fs.copyFileSync('node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2','www/inter.woff2');
await build({entryPoints:['src/native.js'],bundle:true,minify:true,format:'iife',target:'safari15',outfile:'www/native.js',logLevel:'warning'});
let h=fs.readFileSync('web/index.html','utf8');
h=h.replace(/<link rel="stylesheet" href="https:\/\/fonts[^>]*>/,`<meta name="theme-color" content="#f4f6f7" media="(prefers-color-scheme:light)"><meta name="theme-color" content="#0f1113" media="(prefers-color-scheme:dark)">
<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><meta name="apple-mobile-web-app-title" content="Knödl"><meta name="format-detection" content="telephone=no">
<link rel="manifest" href="manifest.webmanifest"><link rel="apple-touch-icon" href="icon-180.png"><link rel="icon" href="icon-192.png">
<style>@font-face{font-family:Inter;src:url(inter.woff2) format("woff2");font-weight:100 900;font-display:swap}</style>`)
 .replace(/<meta name="claude:search"[^>]*>\n?/,'').replace('<title>Knödl Fitness-Tracker</title>','<title>Knödl</title>')
 .replace('<script src="data.js">','<script src="native.js"></script><script src="platform.js"></script><script src="data.js">');
if(/fonts\.googleapis|claude:search/.test(h)||!h.includes('platform.js'))throw Error('index.html hat sich geändert, build.mjs anpassen');
fs.writeFileSync('www/index.html',h);
fs.writeFileSync('www/manifest.webmanifest',JSON.stringify({name:'Knödl',short_name:'Knödl',description:'Ernährung, Training und Fasten',lang:'de',start_url:'./',scope:'./',id:'./',display:'standalone',orientation:'portrait',background_color:'#f4f6f7',theme_color:'#f4f6f7',icons:[{src:'icon-192.png',sizes:'192x192',type:'image/png'},{src:'icon-512.png',sizes:'512x512',type:'image/png'},{src:'icon-512.png',sizes:'512x512',type:'image/png',purpose:'maskable'}]}));
const files=fs.readdirSync('www').sort(),v=crypto.createHash('sha1').update(files.map(f=>fs.readFileSync('www/'+f)).join('')).digest('hex').slice(0,10);
fs.writeFileSync('www/sw.js',`// Speichert die App am Handy, damit sie ohne Internet läuft. Version ${v}
const C='knoedl-${v}',F=${JSON.stringify(['./',...files])};
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('knoedl-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;e.respondWith(caches.open(C).then(async c=>(await c.match(e.request,{ignoreSearch:true}))||(e.request.mode==='navigate'&&await c.match('./'))||fetch(e.request)))});
`);
console.log('www fertig, Version',v,files.length,'Dateien');
