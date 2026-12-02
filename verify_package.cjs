const fs=require('fs'),path=require('path'),crypto=require('crypto');
const root=__dirname,manifest=JSON.parse(fs.readFileSync(path.join(root,'ASSET_MANIFEST.json'),'utf8'));
const errors=[];
for(const f of manifest.files){try{const b=fs.readFileSync(path.join(root,f.path));if(b.length!==f.bytes||crypto.createHash('sha256').update(b).digest('hex')!==f.sha256)errors.push(f.path);}catch(e){errors.push(f.path);}}
if(errors.length){console.error('MISSING OR CHANGED:',errors);process.exitCode=1;}else console.log('OK: '+manifest.files.length+' files verified.');
