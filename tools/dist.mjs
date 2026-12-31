// Gera dist/CopaFuscaRegistro.exe (arquivo unico) e dist/CopaFuscaRegistro-windows.zip (pasta).
import {packager} from '@electron/packager';import {build,Platform,Arch} from 'electron-builder';import {execFileSync} from 'node:child_process';import fs from 'node:fs';import path from 'node:path';
const pkg=JSON.parse(fs.readFileSync('package.json','utf8')),out=path.resolve('dist');fs.rmSync(out,{recursive:true,force:true});
const keep=[/^$/,/^\/package\.json$/,/^\/electron(\/|$)/,/^\/public$/,/^\/public\/(index\.html|style\.css|game\.js|CREDITOS\.txt)$/,/^\/public\/(assets|fonts)(\/|$)/];
const [dir]=await packager({dir:'.',out,name:'Copa Fusca Registro',executableName:'CopaFuscaRegistro',platform:'win32',arch:'x64',asar:true,prune:true,icon:'build/icon.ico',overwrite:true,appVersion:pkg.version,ignore:f=>!keep.some(r=>r.test(f)),win32metadata:{CompanyName:'Copa Fusca',FileDescription:'Copa Fusca Registro',ProductName:'Copa Fusca Registro'}});
for(const f of fs.readdirSync(path.join(dir,'locales')))if(!/^(pt-BR|en-US)\.pak$/.test(f))fs.rmSync(path.join(dir,'locales',f));
// so servem para WebGPU, que o jogo nao usa; sem eles o arquivo unico cabe no limite de 100 MB do GitHub
for(const f of['dxcompiler.dll','dxil.dll'])fs.rmSync(path.join(dir,f),{force:true});
fs.writeFileSync(path.join(out,'builder.json'),JSON.stringify({appId:'br.copafusca.registro',productName:'Copa Fusca Registro',directories:{output:out},/* tem de ser o mesmo nome usado no packager: e o que o arquivo unico abre */win:{executableName:'CopaFuscaRegistro',icon:path.resolve('build/icon.ico'),signAndEditExecutable:false},portable:{artifactName:'CopaFuscaRegistro.exe',splashImage:null},compression:'normal',publish:null}));
await build({targets:Platform.WINDOWS.createTarget(['portable'],Arch.x64),prepackaged:dir,config:path.join(out,'builder.json'),publish:'never'});
const zip=path.join(out,'CopaFuscaRegistro-windows.zip');if(process.platform==='win32')execFileSync('powershell',['-NoProfile','-Command',`Compress-Archive -Path '${dir}\\*' -DestinationPath '${zip}'`]);else execFileSync('zip',['-qr9',zip,path.basename(dir)],{cwd:out});
for(const f of fs.readdirSync(out))if(/builder/.test(f))fs.rmSync(path.join(out,f));console.log(fs.readdirSync(out).join('\n'));
