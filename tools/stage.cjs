// Assemble the offline client from allow-listed sources and lockfile-pinned dependencies.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const destination = path.resolve(process.argv[2]);
fs.mkdirSync(destination,{recursive:true});
const copy=(from,to=path.basename(from))=>{
  if(!/^[\w.-]+$/.test(to)) throw Error('Bad asset name');
  fs.copyFileSync(path.join(root,from),path.join(destination,to));
};
for(const file of ['index.html','style.css','app.js','catalog.js','actions.js','views.js','model.js','viewer.js','viewer.css'])copy('web/'+file);
for(const file of ['horizontal-logo-background.png','primary-logo-background.png'])copy('assets/brand/'+file);
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const notices=[read('NOTICE'),read('LICENSE')];
for (const pkg of ['ooxml','ooxml-legacy-office']) {
  const dir='node_modules/@silurus/'+pkg+'/';
  notices.push('@silurus/'+pkg,read(dir+'LICENSE'),read(dir+'THIRD_PARTY_NOTICES.md'));
  for(const name of fs.readdirSync(path.join(root,dir,'dist'))){
    if(!/\.(mjs|js|wasm)$/.test(name)||/^(?:legacy[-_]xls|xls|node\.|mathjax-stix2\.js|region-map\.|index\.|three-d\.)/.test(name))continue;
    copy(dir+'dist/'+name);
  }
}
for(const f of ['pdf.min.mjs','pdf.worker.min.mjs'])copy('node_modules/pdfjs-dist/build/'+f);
notices.push('Mozilla PDF.js',read('node_modules/pdfjs-dist/LICENSE'));
const text=JSON.stringify({terms:read('docs/TERMS.md'),privacy:read('docs/PRIVACY.md'),notices:notices.join('\n\n')});
fs.writeFileSync(path.join(destination,'policies.js'),'const policies='+text+';\n');
