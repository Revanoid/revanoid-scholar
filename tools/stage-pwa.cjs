'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),source=path.join(root,'apps/pwa');
const output=path.join(root,'dist/pwa');
if(fs.existsSync(output)&&fs.lstatSync(output).isSymbolicLink())throw Error('Refusing linked output');
const staging=fs.mkdtempSync(path.join(fs.mkdirSync(path.join(root,'dist'),{recursive:true})||path.join(root,'dist'),'stage-'));
const file=name=>path.join(staging,name);
execFileSync(process.execPath,[path.join(__dirname,'stage.cjs'),staging]);
for(const name of ['manifest.webmanifest','install.js','install.css'])fs.copyFileSync(path.join(source,name),file(name));
for(const size of [180,192,512]){
 const name='icon-'+size+'.png';
 fs.copyFileSync(path.join(root,'assets/brand',name),file(name));
}
const html=fs.readFileSync(file('index.html'),'utf8')
 .replace('initial-scale=1','initial-scale=1, viewport-fit=cover')
 .replace('</head>',[
 '<meta name="theme-color" content="#132e49">',
 '<meta name="mobile-web-app-capable" content="yes">',
 '<meta name="apple-mobile-web-app-title" content="Scholar">',
 '<meta name="referrer" content="no-referrer">',
 '<link rel="manifest" href="./manifest.webmanifest">',
 '<link rel="apple-touch-icon" href="./icon-180.png">',
 '<link rel="icon" href="./icon-192.png">',
 '<link rel="stylesheet" href="./install.css">',
 '<script defer src="./install.js"></script></head>'].join('\n'));
fs.writeFileSync(file('index.html'),html);
const digest=bytes=>crypto.createHash('sha256').update(bytes).digest('base64');
const assets=JSON.stringify(Object.fromEntries(fs.readdirSync(staging).sort().map(name=>[name,digest(fs.readFileSync(file(name)))])));
const worker=fs.readFileSync(path.join(source,'sw.js'),'utf8');
fs.writeFileSync(file('sw.js'),'const version='+JSON.stringify(digest(assets+worker))+',assets='+assets+';\n'+worker);
if(fs.existsSync(output))fs.renameSync(output,path.join(root,'dist','prior-'+crypto.randomUUID()));
fs.renameSync(staging,output);
console.log('Offline site ready',fs.readdirSync(output).length,'files');
