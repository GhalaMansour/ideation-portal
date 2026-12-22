import fs from 'node:fs';
const out=new URL('./.trial-site/',import.meta.url);
fs.mkdirSync(out,{recursive:true});
for(const file of ['index.html','config.js','lang.js','engine.js','app.js','style.css','trial-domain.js','live-chat.js','live-review.js','live-chat.css'])fs.copyFileSync(new URL('./'+file,import.meta.url),new URL(file,out));
console.log('Prepared 10 public frontend assets. No worker code, credentials or reports included.');
