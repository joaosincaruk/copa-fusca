// Janela do jogo no Windows/Linux/Mac.
const {app,BrowserWindow,protocol,net,Menu,shell}=require('electron');
const path=require('path'),{pathToFileURL}=require('url');
const ROOT=path.join(__dirname,'..','public');
protocol.registerSchemesAsPrivileged([{scheme:'copafusca',privileges:{standard:true,secure:true,supportFetchAPI:true,stream:true}}]);
app.commandLine.appendSwitch('force_high_performance_gpu');
app.commandLine.appendSwitch('autoplay-policy','no-user-gesture-required');
if(!app.requestSingleInstanceLock())app.quit();
let win;
function open(){
  win=new BrowserWindow({width:1280,height:720,minWidth:960,minHeight:540,fullscreen:!process.argv.includes('--janela'),backgroundColor:'#0a5a93',title:'Copa Fusca Registro',icon:path.join(__dirname,'icon.png'),autoHideMenuBar:true,webPreferences:{contextIsolation:true,nodeIntegration:false,sandbox:true,backgroundThrottling:false}});
  Menu.setApplicationMenu(null);
  win.webContents.on('before-input-event',(e,k)=>{if(k.type!=='keyDown')return;if(k.key==='F11'||(k.alt&&k.key==='Enter')){win.setFullScreen(!win.isFullScreen());e.preventDefault()}else if(k.key==='F12')win.webContents.toggleDevTools()});
  win.webContents.setWindowOpenHandler(({url})=>{if(/^https:/.test(url))shell.openExternal(url);return{action:'deny'}});
  win.webContents.on('will-navigate',(e,u)=>{if(!u.startsWith('copafusca://'))e.preventDefault()});
  // --autoteste: abre, espera o menu ficar pronto e sai com codigo 0 (ok) ou 1 (falhou)
  if(process.argv.includes('--autoteste')){const t0=Date.now(),iv=setInterval(async()=>{const ok=await win.webContents.executeJavaScript("document.getElementById('load').hidden&&!document.getElementById('menu').hidden").catch(()=>false);if(ok||Date.now()-t0>120000){clearInterval(iv);app.exit(ok?0:1)}},1000)}
  win.loadURL('copafusca://jogo/index.html');
}
app.on('second-instance',()=>{if(win){if(win.isMinimized())win.restore();win.focus()}});
app.whenReady().then(()=>{
  protocol.handle('copafusca',r=>{const f=path.normalize(path.join(ROOT,decodeURIComponent(new URL(r.url).pathname)));if(f!==ROOT&&!f.startsWith(ROOT+path.sep))return new Response('',{status:403});return net.fetch(pathToFileURL(f).toString())});
  open();
});
app.on('window-all-closed',()=>app.quit());
