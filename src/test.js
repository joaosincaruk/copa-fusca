import * as THREE from 'three';import {loadTrack,Layout} from './track.js';import {buildWorld,TIMES,skyMat} from './world.js';import {loadCars,CarVisual,GRID} from './car.js';import {setupScene} from './scene.js';
const q=new URLSearchParams(location.search);
(async()=>{await document.fonts.load('40px Yellowtail');await document.fonts.load('900 40px Jost');await document.fonts.load('700 40px Jost');
const R=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});R.setSize(innerWidth,innerHeight);document.body.append(R.domElement);
await loadTrack('assets/track.json');await loadCars('assets/');const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(60,innerWidth/innerHeight,.1,4000);
const env=setupScene(scene,R,q.get('t')||'dia',{hi:true});const W=buildWorld(scene,{hi:true,veg:1,grass:45000},'completo',R);const lay=new Layout('completo');const cars=[];
for(let i=0;i<8;i++){const p=lay.at(lay.s0-4-i*4.7,i%2?1.9:-1.9);const v=new CarVisual(GRID[i],{lods:i<2?['hi']:['mid']});v.update({x:p.x,z:p.z,yaw:p.yaw,delta:i==0?.3:0},.01);scene.add(v.group);cars.push(p)}
window.shot=(p,t,f=60)=>{cam.fov=f;cam.updateProjectionMatrix();cam.position.set(...p);cam.lookAt(...t);env.follow(new THREE.Vector3(...t),cam);W.upd.forEach(u=>u(1.3));R.render(scene,cam);return JSON.stringify(R.info.render)};window.cars=cars;window.ready=1})().catch(e=>{document.title='ERR '+e.stack;console.error(e.stack)});
