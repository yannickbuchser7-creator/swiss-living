// Kopiert die Web-App (Hauptordner) nach www/, damit Capacitor sie in die Android-App packt.
// Aufruf: npm run web  (macht «npm run android» automatisch)
import {cpSync,rmSync,mkdirSync,existsSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const hier=dirname(fileURLToPath(import.meta.url)),quelle=join(hier,'..'),ziel=join(hier,'www');
const DATEIEN=['index.html','rechtliches.html','manifest.webmanifest','icon-192.png','icon-512.png','icon-maskable-512.png','apple-touch-icon.png','favicon-32.png','logo-96.png','sw.js','schweiz.js','miete.js','briefe-vorlagen.js','briefe-pdf.js','briefe.js','fonts','lib'];
rmSync(ziel,{recursive:true,force:true});mkdirSync(ziel,{recursive:true});
for(const f of DATEIEN){const q=join(quelle,f);if(!existsSync(q)){console.log('fehlt (übersprungen): '+f);continue}cpSync(q,join(ziel,f),{recursive:true})}
console.log('Web-App nach www/ kopiert.');
