import {addAmounts,subtractAmounts} from './ea-resource-amounts.mjs';
import {markAftermathKnowledge} from './ea-sr-aftermath.mjs';
import {knowledgeView,knownFactForObserver,stampInitialClaimReceipts} from './ea-sr-contracts.mjs';
/** SR-XF-015/016/017/020/021. Facts are authoritative; views contain acquired knowledge only. */
import {pay,grant,log,RESOURCES} from './ea-data.mjs';
import {GEOGRAPHY_SCENES,GEOGRAPHY_ROUTES,GEOGRAPHY_REGIONS,initGeographySR,startGeographySR,finishGeographySR,tickGeographySR,viewGeographySR,validateGeographySR} from './ea-sr-world-geography.mjs';
import {TELEPORT_ROUTES,initTransportSR,transportRouteUsableSR,transportModePlanSR,ticketPlanSR,reserveJourneyTicketsSR,releaseJourneyTicketsSR,tickTransportSR,startTransportCapabilitySR,finishTransportCapabilitySR,useTravelModeSR,viewTransportSR,validateTransportSR} from './ea-sr-world-transport.mjs';
import {HIGH_REALM_PATHS} from './ea-sr-cultivation.mjs';
import {startScenicWalk} from './ea-scenic.mjs';
import {releaseBodyActivity} from './ea-facility-activities.mjs';
import {COURTYARD_VISITOR_ROAD} from './ea-courtyard-visitors.mjs';
import {startSRCombat,valleyEncounterDefinition,configureCampaign,PRISON_FORECOURT} from './ea-campaign.mjs';
import {initWorldContentSR,tickWorldContentSR,startWorldContentSR,finishWorldContentSR,cancelWorldContentSR,viewWorldContentSR,validateWorldContentSR,worldContentDiagnosticsSR} from './ea-sr-world-content.mjs';
const HOME='scene:yunxiu-courtyard', MASTER='person:master';
const VALLEY_ENCOUNTER=Object.freeze(valleyEncounterDefinition());
// Scenic exits add a physical approach to the established travel transaction.
// Existing travel commands and historical journeys retain their saved contract.
export const LOCAL_SCENE_EXITS=Object.freeze([
 Object.freeze({id:'exit:yunxiu-valley',sceneId:HOME,destination:'scene:valley',name:'山门外山道',x:32,y:60,radius:2}),
 Object.freeze({id:'exit:valley-yunxiu',sceneId:'scene:valley',destination:HOME,name:'归院山道',x:7,y:27,radius:2})
]);
export function sceneExitPointSR(s,exitId){
 const exit=LOCAL_SCENE_EXITS.find(item=>item.id===exitId);if(!exit)return null;
 // The approved courtyard terrain uses the same southern road as local arrivals.
 return exit.sceneId===HOME&&s.spatial?.courtyardTerrain?{...exit,...COURTYARD_VISITOR_ROAD[0]}:{...exit};
}
const LOCAL_PERSON_OBJECTS=Object.freeze({'object:valley:guardian':'person:qing-luo'});
const obj=(id,name,kind,x,y,width=4,height=3,choices=['inspect'])=>({id,name,kind,x,y,width,height,interactionRadius:2.4,choices:choices.map(action=>({action,label:({engage:'应战',inspect:'查验',talk:'交谈',repair:'修复',gather:'采集',trade:'合作采购',open:'解除阵眼',memorial:'祭扫',studyMap:'研读洲图并登记有偿航路',cooperate:'按当地约章合作',adapt:'研习异界灵息',ransom:'赎救知情者（50灵石、8草药、6口粮）',settle:'安顿运粮人并截断补给（20口粮、12木）',neutral:'争取坊市护送者中立（15灵石、4口粮）',collectEstate:'收取石室遗产（需已收束，行囊容纳72份）'})[action]||action}))});
export const WORLD_SCENES=Object.freeze({
 [HOME]:{id:HOME,name:'云岫别院',regionId:null,objects:[]},
 'scene:valley':{id:'scene:valley',name:'云岫山谷',regionId:'valley',objects:[obj('object:valley:herbs','溪边药丛','resource',15,16,4,3,['gather']),obj('object:valley:bridge','石桥与旧路','bridge',31,23,7,3,['inspect','repair']),obj('object:valley:cave','听雨侧洞','cave',47,31,6,5,['inspect']),obj('object:valley:guardian','守地人会面处','person',43,24,2,2,['talk']),obj(VALLEY_ENCOUNTER.objectId,VALLEY_ENCOUNTER.name,'person',VALLEY_ENCOUNTER.x,VALLEY_ENCOUNTER.y,2,2,['engage'])]},
 'scene:market':{id:'scene:market',name:'青溪坊市',regionId:'market',objects:[obj('object:market:ledger','旧商号账房','library',18,16,7,6,['inspect']),obj('object:market:merchant','顾氏药铺','shop',37,18,8,6,['trade','talk']),obj('object:market:carrier','货栈与托运簿','warehouse',43,33,8,6,['inspect']),obj('object:market:notice','地方告示与洲图','object',16,32,2,2,['inspect','studyMap','neutral']),obj('object:market:stable','有限行旅兽栏与御物教案','shop',31,40,6,4,[])]},
 'scene:quarry':{id:'scene:quarry',name:'石桥驿',regionId:'quarry',objects:[obj('object:quarry:artisan','阵匠歇脚屋','house',19,16,7,6,['talk']),obj('object:quarry:tools','旧雇佣单与匠具','object',39,19,4,3,['inspect']),obj('object:quarry:route','运货路碑','object',44,34,3,3,['inspect'])]},
 'scene:ruins':{id:'scene:ruins',name:'听雨遗址',regionId:'ruins',objects:[obj('object:ruins:seal','旧护阵拓刻','array',22,17,7,7,['inspect']),obj('object:ruins:notes','父亲手札藏处','library',42,30,5,4,['inspect']),obj('object:ruins:pool','灵泉浅滩','resource',42,16,5,4,['gather'])]},
 'scene:prison':{id:'scene:prison',name:'赤嶂偏牢',regionId:'prison',objects:[obj('object:prison:gate','偏牢门楼','gate',26,16,8,5,['inspect','ransom','engage']),obj('object:prison:record','看守排班簿','object',41,31,5,4,['inspect'])]},
 'scene:supply':{id:'scene:supply',name:'赤嶂粮道',regionId:'supply',objects:[obj('object:supply:dispatch','邵衡转卖货栈','warehouse',23,17,8,6,['inspect']),obj('object:supply:workers','运粮人会面处','person',43,32,3,3,['talk','settle'])]},
 'scene:ward':{id:'scene:ward',name:'栖霞外阵',regionId:'ward',objects:[obj('object:ward:anchor','护脉阵眼','array',30,22,8,8,['inspect','open']),obj('object:ward:records','伏煞外务驻棚','house',46,33,7,5,['inspect'])]},
 'scene:qixia':{id:'scene:qixia',name:'栖霞故地',regionId:'qixia',objects:[obj('object:qixia:gate','旧山门','gate',20,16,9,5,['inspect']),obj('object:qixia:relics','双亲遗物石室','library',42,30,7,6,['inspect','collectEstate']),obj('object:qixia:memorial','双亲碑前','memorial',43,16,5,4,['memorial'])]},
 'scene:qingheng-capital':{id:'scene:qingheng-capital',name:'青衡 · 晟安外港',regionId:null,future:true,objects:[obj('object:qingheng:dock','晟安飞舟港','dock',16,16,8,6,['inspect']),obj('object:qingheng:charter','六宗与大晟领地文书','library',39,18,7,6,['inspect','cooperate']),obj('object:qingheng:archive','封存底蕴与出手旧誓','library',43,34,6,5,['inspect']),obj('object:qingheng:crystals','登记灵晶矿料','resource',22,35,5,4,['gather'])]},
 'scene:zhongtian-harbor':{id:'scene:zhongtian-harbor',name:'中天 · 海桥港',regionId:null,future:true,objects:[obj('object:zhongtian:dock','海桥航栈','dock',16,16,8,6,['inspect']),obj('object:zhongtian:charter','陆桥商盟约章','library',39,18,7,6,['inspect','cooperate']),obj('object:zhongtian:archive','多族聚居和界灾史','library',43,34,6,5,['inspect']),obj('object:zhongtian:crystals','登记灵晶矿料','resource',22,35,5,4,['gather'])]},
 'scene:yanhuang-harbor':{id:'scene:yanhuang-harbor',name:'炎荒 · 赤炉渡',regionId:null,future:true,objects:[obj('object:yanhuang:dock','赤炉船坞','dock',16,16,8,6,['inspect']),obj('object:yanhuang:charter','河谷与火原共冶约','library',39,18,7,6,['inspect','cooperate']),obj('object:yanhuang:archive','驿道和荒域资源图','library',43,34,6,5,['inspect']),obj('object:yanhuang:crystals','登记灵晶矿料','resource',22,35,5,4,['gather'])]},
 'scene:xuanshuo-harbor':{id:'scene:xuanshuo-harbor',name:'玄朔 · 雪河埠',regionId:null,future:true,objects:[obj('object:xuanshuo:dock','雪河避风港','dock',16,16,8,6,['inspect']),obj('object:xuanshuo:charter','寒灯互保约','library',39,18,7,6,['inspect','cooperate']),obj('object:xuanshuo:archive','季节商路与旧渡口史','library',43,34,6,5,['inspect']),obj('object:xuanshuo:crystals','登记灵晶矿料','resource',22,35,5,4,['gather'])]},
 'scene:cangliu-harbor':{id:'scene:cangliu-harbor',name:'沧流 · 潮门湾',regionId:null,future:true,objects:[obj('object:cangliu:dock','潮门海空航栈','dock',16,16,8,6,['inspect']),obj('object:cangliu:charter','群岛护航约','library',39,18,7,6,['inspect','cooperate']),obj('object:cangliu:archive','多族共护航标史','library',43,34,6,5,['inspect']),obj('object:cangliu:crystals','登记灵晶矿料','resource',22,35,5,4,['gather'])]},
 'scene:immortal-origin':{id:'scene:immortal-origin',name:'仙界 · 云和使署',regionId:null,worldId:'world:immortal',authorOnly:true,objects:[obj('object:immortal:origin-anchor','云和上界接引阵','array',12,27,4,4,[])]},
 'scene:immortal-descent-outpost':{id:'scene:immortal-descent-outpost',name:'青衡 · 仙使接引台',regionId:null,worldId:'world:mortal',future:true,objects:[obj('object:descent:anchor','仙使接引台','array',32,24,6,6,['inspect']),obj('object:descent:rift','灵息界隙','array',47,34,5,4,['inspect'])]},
 'scene:otherworld-outpost':{id:'scene:otherworld-outpost',name:'异界 · 界桥前哨',regionId:null,future:true,objects:[obj('object:otherworld:dock','青衡界桥实门','dock',16,16,8,6,['inspect']),obj('object:otherworld:charter','跨界供给与返程约','library',39,18,7,6,['inspect','cooperate']),obj('object:otherworld:archive','异界灵息校验册','library',43,34,6,5,['inspect','adapt']),obj('object:otherworld:crystals','登记灵晶矿料','resource',22,35,5,4,['gather'])]},
 ...GEOGRAPHY_SCENES
});
export const WORLD_ROUTES=Object.freeze([
 {id:'route:home-valley',a:HOME,b:'scene:valley',ticks:80,cost:1},
 {id:'route:valley-market',a:'scene:valley',b:'scene:market',ticks:100,cost:1},
 {id:'route:bridge',a:'scene:valley',b:'scene:quarry',ticks:90,cost:1},
 {id:'route:detour',a:'scene:valley',b:'scene:quarry',ticks:180,cost:2,detour:true},
 {id:'route:valley-ruins',a:'scene:valley',b:'scene:ruins',ticks:110,cost:1},
 {id:'route:quarry-supply',a:'scene:quarry',b:'scene:supply',ticks:110,cost:1},
 {id:'route:supply-prison',a:'scene:supply',b:'scene:prison',ticks:60,cost:1},
 {id:'route:supply-ward',a:'scene:supply',b:'scene:ward',ticks:80,cost:1},
 {id:'route:ward-qixia',a:'scene:ward',b:'scene:qixia',ticks:60,cost:1},

 {id:'route:airship-zhongtian',a:'scene:qingheng-capital',b:'scene:zhongtian-harbor',ticks:900,cost:3,transport:'airship',fare:35,crystals:2,capacity:12,requirement:'筑基及已实查航栈'},
 {id:'route:airship-yanhuang',a:'scene:qingheng-capital',b:'scene:yanhuang-harbor',ticks:1100,cost:3,transport:'airship',fare:35,crystals:2,capacity:12,requirement:'筑基及已实查航栈'},
 {id:'route:airship-xuanshuo',a:'scene:qingheng-capital',b:'scene:xuanshuo-harbor',ticks:1200,cost:3,transport:'airship',fare:35,crystals:2,capacity:12,requirement:'筑基及已实查航栈'},
 {id:'route:airship-cangliu',a:'scene:qingheng-capital',b:'scene:cangliu-harbor',ticks:1000,cost:3,transport:'airship',fare:35,crystals:2,capacity:12,requirement:'筑基及已实查航栈'},
 {id:'route:market-capital',a:'scene:market',b:'scene:qingheng-capital',ticks:500,cost:3,transport:'caravan',fare:12,capacity:12},
 {id:'route:descent-outpost',a:'scene:qingheng-capital',b:'scene:immortal-descent-outpost',ticks:180,cost:2,transport:'caravan',fare:8,capacity:6,requirement:'前期收束后亲查洲图与接引台道路'},
 {id:'route:worldgate',a:'scene:qingheng-capital',b:'scene:otherworld-outpost',ticks:300,cost:2,transport:'worldgate',fare:60,crystals:6,capacity:4,requirement:'两端界桥锚点与有偿通行'},
 ...GEOGRAPHY_ROUTES,...TELEPORT_ROUTES
]);
export const LOCAL_FACTIONS=Object.freeze([
 {id:'faction:yunxiu-sword',name:'承霄剑宗',path:'剑道',contactId:'person:wei-qingshu',contact:'魏青书',sceneId:'scene:market',realm:9,request:'护住坊市贸易；只调查有证据的争端',stock:{herb:18,stone:15},motive:'地方安稳与商脉收入',limit:'不代管事承担灭门责任',industry:'飞剑锻修、商路护送',secret:'中层参与过事后争利，不列旧案共谋'},
 {id:'faction:yunxiu-saber',name:'伏煞刀宗',path:'魔道刀法',contactId:'person:duan-jin',contact:'段谨',sceneId:'scene:quarry',realm:10,request:'取得实际合约再谈中立',stock:{wood:20,stone:20},motive:'少损耗本堂人手，保留有利贸易',limit:'不无偿替邢烈复仇',industry:'煞炼刀胚、商路通行',secret:'只知管事分利，未亲历袭击'},
 {id:'faction:chizhang',name:'赤嶂门',path:'重刀',contactId:'person:chizhang-steward',contact:'赵衡川',sceneId:'scene:supply',realm:8,request:'偿清运粮人的工钱与安全离开',stock:{food:24},motive:'保存自己与运粮人的生计',limit:'不接受无辜运粮人被追杀',industry:'被夺灵脉供给、粮运',secret:'知道韩厉川控制栖霞，不参与首袭'},
 {id:'faction:yunxiu-puppet',name:'百机山',path:'傀儡',contactId:'person:luo-ming',contact:'罗铭',sceneId:'scene:market',realm:8,request:'木石换取有限护卫零件',stock:{wood:30,stone:20},motive:'回收低阶护卫傀儡成本',limit:'不出售无来源无限兵力',industry:'百机甲一护卫、乙一低阶战傀；灵木骨架、青石配重、晶芯控制',secret:'独立小宗，无洲级隐藏大乘'},
 {id:'faction:yunxiu-ghost',name:'玄阴谷',path:'鬼道',contactId:'person:yin-shu',contact:'阴书',sceneId:'scene:ruins',realm:9,request:'为自愿留守的亡魂修复安息碑',stock:{crystal:5,herb:12},motive:'兑现旧约与安息职责',limit:'不拘禁不愿留下的亡魂',industry:'自愿契约养鬼、安息守护、小型鬼市交换',secret:'州府默许当地鬼市，非幽冥宗附庸'},
 {id:'faction:yunxiu-herb',name:'青溪顾氏',path:'灵植',contactId:'person:gu-wanyi',contact:'顾婉仪',sceneId:'scene:market',realm:7,request:'雨后采购补给、按量供药',stock:{herb:48,food:18},motive:'供药守信与药圃恢复',limit:'拒绝掏空救急药材',industry:'青萝草、凝露藤、云稻；有限种批、补货合约',secret:'与剑宗亲善但自行决定交易'},
 {id:'faction:yunxiu-government',name:'云岫州府',path:'官府',contactId:'person:zhou-an',contact:'周安',sceneId:'scene:market',realm:8,request:'明确来源的运税与治安证据',stock:{food:20,jade:30},motive:'保通商路、减少民伤',limit:'不以道途标签判邪',industry:'坊市登记、商税、道路维护',secret:'税务执事权限仅及本地'}
]);

export const GREAT_FACTIONS=Object.freeze([
 ['guiyuan','归元宗','五行兼剑阵','唐玄','沈承岳','承印护住归元法脉与界桥，持印出手耗本宗晶库12'],
 ['taixu','太虚观','星历符箓','余照虚','谢观澜','界灾星轨失衡才动用旧誓阵，施术不能同时维持完整观星网'],
 ['wanjian','万剑山','多支剑道','剑临川','叶藏锋','山门剑印遭毁则出手，护山剑阵有真实维护与资源损耗'],
 ['xuesha','血煞殿','血煞法脉','厉赤霄','姜沉烽','核心传承面临毁灭而非管事私仇；自愿血誓不能献祭无辜'],
 ['youming','幽冥宗','阴神幽冥法脉','温渡夜','梅停舟','幽冥界门冲击安息地才移出镇守位，离位使另一侧屏障下降'],
 ['tiangong','天工谷','器阵傀儡','裴观机','墨还山','界桥或核心工坊失守时启动大阵，持续耗12晶与主活动']
].map(([key,name,tradition,leader,hidden,intervention])=>({id:`faction:great:${key}`,key,name,tradition,leaderId:`person:great:${key}:leader`,leaderName:leader,hiddenId:`person:great:${key}:hidden`,hiddenName:hidden,publicRealm:27,hiddenRealm:28,intervention,sourceStatus:key==='guiyuan'?'user-confirmed-tradition/author-person':'recommended'})));
function initGreatPowers(s,addDisciple){s.organizationsById??={};for(const [i,f]of GREAT_FACTIONS.entries()){s.factionsById[f.id]??={...clone(f),resources:{crystal:24,herb:36,food:48},history:[],reputation:0,scope:'continent',privateBottomPersonId:f.hiddenId};const leader=makeWorldPerson(s,f.leaderId,f.leaderName,'scene:qingheng-capital',27,addDisciple);leader.factionId=f.id;leader.location={kind:'local',sceneId:'scene:qingheng-capital',x:24+i*5,y:9};leader.publicRole=`${f.name}掌门`;const hidden=makeWorldPerson(s,f.hiddenId,f.hiddenName,'scene:qingheng-capital',28,addDisciple);hidden.factionId=f.id;hidden.visibility='author-private';hidden.location={kind:'local',sceneId:'scene:qingheng-capital',x:24+i*5,y:43};hidden.publicRole='旧誓守护者';recordFactSR(s,`fact:author:${f.id}`,{kind:'author-world-card',public:false,personId:f.hiddenId,factionId:f.id,text:`${f.hiddenName}是${f.name}隐藏大乘；${f.intervention}`,intervention:f.intervention});}
 const emperor=makeWorldPerson(s,'person:dasheng-emperor','晟明祐','scene:qingheng-capital',27,addDisciple);emperor.location={kind:'local',sceneId:'scene:qingheng-capital',x:53,y:26};emperor.publicRole='大晟皇帝';const guard=makeWorldPerson(s,'person:dasheng-guardian','晟守玄','scene:qingheng-capital',28,addDisciple);guard.visibility='author-private';guard.location={kind:'local',sceneId:'scene:qingheng-capital',x:55,y:43};s.organizationsById['organization:dasheng']??={id:'organization:dasheng',name:'大晟',rulerId:emperor.personId,publicRealm:27,hiddenPersonId:guard.personId,hiddenRealm:28,scope:'多方并立的青衡王朝'};
 for(const [i,name]of ['魏氏','陆氏','苏氏'].entries()){const id=`organization:great-clan:${i+1}`;s.organizationsById[id]??={id,name,maximumRealm:27,hiddenDacheng:false,resourceObligation:'按产业与亲族投入，不能凭空动员无穷供给'};}
 for(const [sceneId,name,key,tradition]of [['scene:zhongtian-harbor','海桥商盟','haqiao','多族陆桥商路互保'],['scene:yanhuang-harbor','赤炉盟','chilu','河谷与火原共冶'],['scene:xuanshuo-harbor','寒灯社','handeng','寒原与河谷共护冬路'],['scene:cangliu-harbor','潮门商会','chaomen','海陆族共护航标']]){const id=`organization:${key}`;s.organizationsById[id]??={id,name,tradition,scope:'region',sourceStatus:'recommended',resources:{crystal:120,herb:36,food:60},history:[]};const p=makeWorldPerson(s,`person:${key}:envoy`,`${name}接洽人`,sceneId,12,addDisciple);p.location={kind:'local',sceneId,x:30,y:27};p.organizationId=id;}
}

export const HIGH_REALM_AUTHOR_CARDS={};
function initialiseHighCardsSR(){if(Object.keys(HIGH_REALM_AUTHOR_CARDS).length)return;Object.assign(HIGH_REALM_AUTHOR_CARDS,Object.fromEntries(Object.entries(HIGH_REALM_PATHS).map(([realmId,path])=>[realmId,{id:`card:high-realm:${realmId}:v1`,rootId:`root:high-realm:${realmId}:v1`,sourceStatus:'U-63-author-default',sceneId:path.sceneId,chapterName:path.name,materialId:path.materialId,materialName:path.materialName,materialInitial:2,chapterCost:{...path.chapterCost},materialCost:{...path.materialCost},chapterTicks:100,materialTicks:100,authorTruth:'典籍与灵材确为可靠实物；具名接洽人受有限产权与登记义务约束，不靠未答神道王朝或随机钥匙',publicClaim:`此处保留${path.name}与有限${path.materialName}，用途须先真实研习`,hiddenCausality:'登记矿料来自港口维护储备，灵材限两份；前期无人接触不会暗中补发或减损，使用阶段遵循固定恢复规则',manipulationTag:false,clues:['本人近处查验封存实录','研习后核对矿料用途和实际剩余量'],alternatives:['尚未炼化可取消并返还具体预留','材料耗尽保留旧修为与知识，不追插旧案幕后人'],persistentConsequences:['独立材料实例与来源余量守恒','已研续篇不因换地图或关网页消失'],condition:path.condition,recovery:path.recovery}])));Object.freeze(HIGH_REALM_AUTHOR_CARDS);}
function highRealmHints(scene){const entry=Object.entries(HIGH_REALM_PATHS).find(([,d])=>d.sceneId===scene.id);if(!entry)return [];const [realmId,d]=entry;const prefix=scene.id==='scene:qingheng-capital'?'qingheng':scene.id==='scene:otherworld-outpost'?'otherworld':scene.id.split(':')[1].split('-')[0];return [{id:`chapter:${realmId}`,realmId,command:'acquireHighRealmChapter',objectId:`object:${prefix}:archive`,label:`封存实录有可靠《${d.name}》，需近处研取100步`},{id:`material:${realmId}`,realmId,command:'acquireHighRealmMaterial',objectId:`object:${prefix}:crystals`,label:`矿料登记处有有限${d.materialName}，先学用途再采购100步`}];}
const clone=x=>structuredClone(x),distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),zero=()=>Object.fromEntries(Object.keys(RESOURCES).map(k=>[k,0]));
const historicalOnlyPerson=p=>p?.compatibilityMode==='historical-only'||p?.recordScope==='historical-only';
export function hydrateWorldPositionSR(s,p){
 if(historicalOnlyPerson(p))return p;
 const saved=p.location;delete p.location;
 if(saved&&(!p.position?.kind))p.position=saved.kind==='travel'?{kind:'worldTravel',travelId:saved.travelId}:{kind:'scene',sceneId:saved.sceneId,x:saved.x,y:saved.y};
 if(!p.position?.kind){const sc=p===s.master?p.scenic:p.mind?.scenic;p.position={kind:'scene',sceneId:HOME,x:sc?.x||12,y:sc?.y||27};}
 Object.defineProperty(p,'location',{configurable:true,get(){const pos=p.position;if(pos.kind==='worldTravel')return {kind:'travel',travelId:pos.travelId};const sc=p===s.master?p.scenic:p.mind?.scenic;return {kind:'local',sceneId:pos.sceneId,x:pos.sceneId===HOME&&sc?sc.x:pos.x,y:pos.sceneId===HOME&&sc?sc.y:pos.y};},set(value){p.position=value.kind==='travel'?{kind:'worldTravel',travelId:value.travelId}:{kind:'scene',sceneId:value.sceneId,x:value.x,y:value.y};}});
 return p;
}
export function makeWorldPerson(s,id,name,sceneId,realm=6,addDisciple){
 if(s.personsById[id])return s.personsById[id];
 let p;
 if(addDisciple){const oldIds=s.homeMemberIds.slice(),oldLogs=s.logs.slice();p=addDisciple(s,{name,root:'土灵根',portrait:2,talent:1.05,goal:'守住生计',traits:[65,64,52,62,60]});delete s.personsById[p.personId];s.homeMemberIds=oldIds;s.logs=oldLogs;p.personId=id;s.personsById[id]=p;}
 else {const model=Object.values(s.personsById).find(p=>p.mind);if(!model)throw Error('世界人物初始化缺少共同人物工厂');p=clone(model);p.id=s.society.nextPersonId++;p.personId=id;if(p.appearance?.recipe)p.appearance.recipe.id=`appearance:${id}:v1`;p.name=name;p.job=null;p.mind.memories=[];p.mind.away=null;p.mind.learning=null;s.personsById[id]=p;}
 hydrateWorldPositionSR(s,p);p.realm=realm;p.xp=0;p.lifeStatus='alive';p.bodyState='fit';p.location={kind:'local',sceneId,x:12,y:27};if(sceneId!==HOME&&p.mind?.scenic)delete p.mind.scenic;p.beliefs??={};p.knownFacts??=[];p.mind.activity='rest';return p;
}
function ensureValleyEncounterPerson(s,addDisciple){
 const def=VALLEY_ENCOUNTER;if(s.personsById[def.personId])return;
 const person=makeWorldPerson(s,def.personId,def.name,def.sceneId,def.realm,addDisciple);
 person.entityKind='beast';person.publicRole='林间伤人山兽';person.wound=0;person.energy=100;person.activityId=null;person.combatSessionId=null;
 person.location={kind:'local',sceneId:def.sceneId,x:def.x,y:def.y};
 person.artsById={};person.knownFacts=[];person.mind.relationships={};person.mind.mentorId=null;person.mind.peakId=null;person.mind.office=null;person.mind.away=null;person.mind.journey=null;
 delete person.schedule;delete person.lifeHistory;delete person.deathFactId;
}
export function initSRWorld(s,addDisciple){
 initialiseHighCardsSR();
 for(const t of ['travelsById','claimsById','investigationsById','divinationsById','factionsById','opportunitiesById'])s[t]??={};
 s.scenesById??={};s.routesById??={};s.locationsById??={};for(const [id,sceneId]of [['location:stonebridge','scene:quarry'],['location:qingxi','scene:market'],['location:yunxiu','scene:yunxiu-courtyard'],['location:tingyu','scene:ruins'],['location:qixia','scene:qixia']]){const location=s.locationsById[id]??={id,name:WORLD_SCENES[sceneId].name};location.localSceneId??=sceneId;}for(const scene of Object.values(WORLD_SCENES))s.scenesById[scene.id]??={...clone(scene),coordinateUnit:'metre',regionId:'region:yunxiu'};for(const r of WORLD_ROUTES)s.routesById[r.id]??={...clone(r),condition:'open',revision:0};
 for(const p of Object.values(s.personsById))if(!historicalOnlyPerson(p))hydrateWorldPositionSR(s,p);
 ensureValleyEncounterPerson(s,addDisciple);
 if(s.srWorld){initGeographySR(s,(id,name,sceneId,realm)=>makeWorldPerson(s,id,name,sceneId,realm,addDisciple),worldOpsSR());initTransportSR(s,WORLD_ROUTES);prepareVeilSR(s);initWorldContentSR(s,(id,name,sceneId,realm)=>makeWorldPerson(s,id,name,sceneId,realm,addDisciple));delete s.srWorld.routes;Object.defineProperty(s.srWorld,'routes',{configurable:true,get:()=>s.routesById});return s;}
 s.srWorld={version:1,knownScenes:[HOME,'scene:valley','scene:qixia'],activeTravelId:null,nextTravel:1,nextActivity:1,lastTick:s.worldTick,localSceneId:HOME,interaction:null,knownLocations:{},portrait:{help:0,harm:0,promises:0},personRelations:{},cooldownUntil:0,rootHistory:[]};
 for(const [index,f] of LOCAL_FACTIONS.entries()){s.factionsById[f.id]??={...clone(f),reputation:0,relationships:{},history:[],authoritySource:'R-26',resources:clone(f.stock)};const p=makeWorldPerson(s,f.contactId,f.contact,f.sceneId,f.realm,addDisciple);p.factionId=f.id;const feet=[{x:17,y:27},{x:29,y:31},{x:36,y:30},{x:48,y:26},{x:33,y:34},{x:33,y:27},{x:18,y:39}][index];p.location={kind:'local',sceneId:f.sceneId,...feet};}
 prepareVeilSR(s);s.master.location??={kind:'local',sceneId:HOME,x:s.master.scenic?.x||12,y:s.master.scenic?.y||27};
 for(const p of s.disciples)p.location??={kind:'local',sceneId:HOME,x:p.mind.scenic?.x||12,y:p.mind.scenic?.y||27};
 Object.defineProperty(s.srWorld,'routes',{configurable:true,get:()=>s.routesById});initGreatPowers(s,addDisciple);initGeographySR(s,(id,name,sceneId,realm)=>makeWorldPerson(s,id,name,sceneId,realm,addDisciple),worldOpsSR(),{placeAuthorBodies:true});initTransportSR(s,WORLD_ROUTES);initWorldContentSR(s,(id,name,sceneId,realm)=>makeWorldPerson(s,id,name,sceneId,realm,addDisciple));for(const card of Object.values(HIGH_REALM_AUTHOR_CARDS))recordFactSR(s,`fact:author:${card.id}`,{kind:'author-high-realm-card',public:false,...clone(card),id:`fact:author:${card.id}`});
 recordClaimSR(s,{id:'claim:shen:direct',topic:'shen-revenge',speakerId:MASTER,sourceId:'source:survivor-memory',text:'韩厉川为夺沈氏灵脉产业发动袭击；双亲掩护我出逃。',verification:'corroborated',truthType:'truth'});
 for(const id of ['valley','market','quarry','ruins','qixia'])if(s.world.visits?.[id])discoverSceneSR(s,`scene:${id}`);
 if(s.story.step>=1)discoverSceneSR(s,'scene:market');if(s.story.step>=3)discoverSceneSR(s,'scene:ruins');
 return s;
}
export function discoverSceneSR(s,id){if(!WORLD_SCENES[id])throw Error('地点未交付');if(!s.srWorld.knownScenes.includes(id))s.srWorld.knownScenes.push(id);}
export function setRouteConditionSR(s,id,condition){if(!['open','damaged','blocked'].includes(condition)||!s.routesById[id])throw Error('路况参数异常');const r=s.routesById[id];if(r.condition!==condition){r.condition=condition;r.revision++;}}
export function recordFactSR(s,id,data){if(!s.factsById[id]){s.factsById[id]={id,atTick:s.worldTick,...clone(data)};markAftermathKnowledge(s,id);}return s.factsById[id];}
export function recordClaimSR(s,data){const id=data.id||`claim:world:${Object.keys(s.claimsById).length+1}`;if(s.claimsById[id])return s.claimsById[id];const c=stampInitialClaimReceipts(s,{id,topic:data.topic||'local',text:data.text||'',speakerId:data.speakerId||MASTER,sourceId:data.sourceId||id,rootSourceId:data.rootSourceId||data.sourceId||id,issuedTick:s.worldTick,observedTick:data.observedTick??s.worldTick,recipients:data.recipients||[MASTER],evidenceFactIds:data.evidenceFactIds||[],verification:data.verification||'unverified',truthType:data.truthType||'truth',...clone(data)});s.claimsById[id]=c;for(const fid of c.evidenceFactIds)markAftermathKnowledge(s,fid);return c;}
function beginLegacyClaimReceipts(claim){
 if(claim.receiptFormatVersion===1)return;
 if(claim.receiptFormatVersion!==undefined||claim.receivedTickByPersonId!==undefined)throw Error('消息送达格式异常');
 claim.receiptFormatVersion=1;
 claim.receiptOrigin='legacy';
 claim.createdTick=null;
 claim.initialRecipientIds=[];
 claim.legacyRecipientIds=[...claim.recipients];
 claim.deliveryFactIds=[];
 claim.receivedTickByPersonId={};
}
export function publishFactSR(s,factId,recipientId=MASTER){const f=s.factsById[factId];if(!f)throw Error('实际事实尚不存在');return recordClaimSR(s,{id:`claim:fact:${factId}:${recipientId}`,topic:f.topic||f.kind,sourceId:factId,text:f.text||f.kind,evidenceFactIds:[factId],verification:'corroborated',recipients:[recipientId]});}
function pathFor(s,from,to,detour=false){const dist={[from]:0},paths={[from]:[]},open=[from];while(open.length){open.sort((a,b)=>dist[a]-dist[b]);const n=open.shift();if(n===to)return paths[n];for(const e of WORLD_ROUTES){if(detour&&e.id==='route:bridge'||!detour&&e.detour&&s.routesById['route:bridge'].condition==='open'||s.routesById[e.id].condition==='blocked')continue;const next=e.a===n?e.b:e.b===n?e.a:null;if(!next)continue;if(e.transport&&(!s.srWorld.transportPermits?.[e.id]||!transportRouteUsableSR(s,e)))continue;const ticks=e.ticks*(s.routesById[e.id].condition==='damaged'?1.5:1);if(dist[next]===undefined||dist[next]>dist[n]+ticks){dist[next]=dist[n]+ticks;paths[next]=[...paths[n],{...e,ticks}];if(!open.includes(next))open.push(next);}}}return null;}
function routePlanFromSR(s,from,destination,route='main'){const p=pathFor(s,from,destination,route==='detour');const weather=s.weatherByRegionId?.['region:yunxiu'],speed=weather?.phase==='rain'?.8:weather?.phase==='fog'?.9:1;const durationTicks=p?Math.ceil(p.reduce((n,e)=>n+e.ticks,0)/speed):0;if(p)for(const e of p)e.travelTicks=Math.ceil(e.ticks/speed);return {path:p,durationTicks,cost:{food:p?p.reduce((n,e)=>n+e.cost,0):0,...(p?.some(e=>e.fare)?{jade:p.reduce((n,e)=>n+(e.fare||0),0)}:{}),...(p?.some(e=>e.crystals)?{crystal:p.reduce((n,e)=>n+(e.crystals||0),0)}:{})},energy:Math.max(3,Math.ceil(durationTicks/70)),reachable:!!p};}
export function travelPreviewSR(s,destination,route='main',mode='walk'){const loc=s.master.location;const from=loc?.kind==='local'?loc.sceneId:s.srWorld.localSceneId,p=routePlanFromSR(s,from,destination,route);if(!p.path)return p;const selected=transportModePlanSR(s,mode,p.path,p.durationTicks,p.energy,p.cost),tickets=ticketPlanSR(s,p.path,1,s.worldTick,from);return {...p,...selected,travelDurationTicks:selected.durationTicks,durationTicks:selected.durationTicks+tickets.waitTicks,waitTicks:tickets.waitTicks,ticketPlans:tickets.plans};}
export function avatarRoutePlanSR(s,fromSceneId,destination){if(!s.srWorld?.knownScenes.includes(fromSceneId)||!s.srWorld.knownScenes.includes(destination)||fromSceneId===destination)throw Error('化身只能沿本人已知且实际交付的通路出行');const p=routePlanFromSR(s,fromSceneId,destination);if(!p.path)return p;const tickets=ticketPlanSR(s,p.path,1,s.worldTick,fromSceneId);return {...p,travelDurationTicks:p.durationTicks,durationTicks:p.durationTicks+tickets.waitTicks,waitTicks:tickets.waitTicks,ticketPlans:tickets.plans};}
export function reserveAvatarRouteTicketsSR(s,plan,travelId,avatarId){const t=s.travelsById[travelId];if(!t)throw Error('先记录化身真实旅程再登记票据');t.ticketIds=reserveJourneyTicketsSR(s,plan.ticketPlans||[],{travelId,participantIds:[avatarId],originSceneId:t.from});return t.ticketIds;}
export function releaseAvatarRouteTicketsSR(s,travelId){releaseJourneyTicketsSR(s,travelId);}
function idle(s,{allowWalk=false}={}){if(s.srWorld.activeTravelId||s.srWorld.interaction&&!(allowWalk&&s.srWorld.interaction.kind==='walk')||s.combat?.status==='active'||s.srCrises?.activeTreatment||s.master.activityId)throw Error('先结束掌门正在执行的身体活动');}
export function viewSceneExitsSR(s){
 const loc=s.master.location;if(loc?.kind!=='local')return [];
 return LOCAL_SCENE_EXITS.filter(exit=>exit.sceneId===loc.sceneId).map(saved=>{const exit=sceneExitPointSR(s,saved.id);
  const plan=travelPreviewSR(s,exit.destination),near=distance(loc,exit)<=exit.radius;
  const busy=!!(s.srWorld.activeTravelId||s.srWorld.interaction&&(s.srWorld.interaction.kind!=='walk'||near)||near&&loc.sceneId===HOME&&s.master.scenic?.path?.length||s.combat?.status==='active'||s.srCrises?.activeTreatment||s.master.activityId&&s.activitiesById[s.master.activityId]?.kind!=='facility');
  const available=plan.reachable&&!busy;
  return {...exit,near,available,reason:busy?'先结束当前活动':!plan.reachable?'道路暂时不通':near?'可沿山道出发':`先走近${exit.name}`,durationTicks:plan.durationTicks,cost:{...plan.cost}};
 });
}
export function useSceneExitSR(s,exitId,options={}){
 const exit=sceneExitPointSR(s,exitId),loc=s.master.location;
 if(!exit||loc?.kind!=='local'||loc.sceneId!==exit.sceneId)throw Error('先到达这条山道所在的场景');
 idle(s,{allowWalk:distance(loc,exit)>exit.radius});
 if(distance(loc,exit)<=exit.radius&&exit.sceneId===HOME&&s.master.scenic?.path?.length)throw Error('先走到山道脚点，再沿山路出发');
 if(distance(loc,exit)>exit.radius){
  if(exit.sceneId===HOME){if(!startScenicWalk(s.master,{x:exit.x,y:exit.y},s))throw Error('通往山门的道路暂时受阻');}
  else moveWorldSR(s,exit.x,exit.y);
  return {phase:'approaching',exitId:exit.id,destination:exit.destination,reason:`正在走向${exit.name}，到达后可出发`};
 }
 const travel=travelSR(s,exit.destination,options);travel.exitId=exit.id;
 return {phase:'traveling',exitId:exit.id,travelId:travel.id,destination:travel.destination,durationTicks:travel.durationTicks};
}
export function worldResourceStockSR(s){return s.master?.location?.kind==='local'&&s.master.location.sceneId===HOME?s.stockpilesById['stockpile:yunxiu']:s.stockpilesById['stockpile:sr-party'];}
export function worldResourcePaySR(s,cost){const st=worldResourceStockSR(s);if(!st||Object.entries(cost).some(([k,v])=>!RESOURCES[k]||!Number.isFinite(v)||v<0||(st.resources[k]||0)<v))throw Error('身边实际物资不足；院外不能使用远方公库');for(const[k,v]of Object.entries(cost))st.resources[k]=subtractAmounts(st.resources[k],v);}
function grantIssueSR(s,reward,cost={}){const st=worldResourceStockSR(s);if(!st)return '身边缺少实际行囊';if(Object.entries(reward).some(([k,v])=>!RESOURCES[k]||!Number.isFinite(v)||v<0))return '产出参数无效';const total=addAmounts(...Object.values(st.resources)),add=addAmounts(...Object.values(reward)),spent=addAmounts(...Object.values(cost));return addAmounts(total,-spent,add)>st.capacity?'身边实际行囊容量不足，先交付或减轻携带':null;}
export function worldResourceGrantSR(s,reward){const issue=grantIssueSR(s,reward);if(issue)throw Error(issue);const st=worldResourceStockSR(s);if(!st)throw Error('身边缺少实际行囊');const total=addAmounts(...Object.values(st.resources)),add=addAmounts(...Object.values(reward));if(addAmounts(total,add)>st.capacity)throw Error('身边实际行囊容量不足，先交付或减轻携带');for(const[k,v]of Object.entries(reward))st.resources[k]=addAmounts(st.resources[k],v);}
function packCargoSR(s,requested){const st=s.stockpilesById['stockpile:sr-party'],home=s.stockpilesById['stockpile:yunxiu'];const cargo=requested||{jade:30,herb:12,food:12,wood:10,stone:10,crystal:2};const actual={};let left=subtractAmounts(st.capacity,addAmounts(...Object.values(st.resources)));for(const[k,v]of Object.entries(cargo)){if(!RESOURCES[k]||!Number.isFinite(v)||v<0)throw Error('携带物资无效');const q=requested?v:Math.min(v,home.resources[k]);if(q>home.resources[k])throw Error('公库物资不足以装入行囊');if(requested&&q>left)throw Error('随行物资箱400份容量不足');actual[k]=Math.min(q,left);left=subtractAmounts(left,actual[k]);}for(const[k,v]of Object.entries(actual)){home.resources[k]=subtractAmounts(home.resources[k],v);st.resources[k]=addAmounts(st.resources[k],v);}return actual;}
export function localPartyCompanionsSR(s){
 const loc=s.master.location;if(loc?.kind!=='local'||loc.sceneId===HOME)return [];
 const saved=s.travelsById[s.srWorld.localPartyTravelId];
 const journey=saved?.status==='arrived'&&saved.destination===loc.sceneId?saved:Object.values(s.travelsById).filter(t=>t.status==='arrived'&&t.destination===loc.sceneId&&t.participantIds?.includes(MASTER)).sort((a,b)=>(b.completedTick||0)-(a.completedTick||0)||b.id.localeCompare(a.id))[0];
 return (journey?.participantIds||[]).filter(id=>{const p=s.personsById[id];return id!==MASTER&&s.homeMemberIds.includes(id)&&p?.lifeStatus==='alive'&&p.location?.kind==='local'&&p.location.sceneId===loc.sceneId&&p.mind?.away?.kind==='sr'&&p.mind.away.id===journey.id;});
}
function companionTravelIssueSR(s,personId){
 const person=s.personsById[personId],location=person?.location,body=s.activitiesById[person?.activityId];
 if(!person||!s.homeMemberIds.includes(personId))return '此人已不在当前门籍。';
 if(person.lifeStatus!=='alive')return '本人已身死，原有记录保留。';
 if(location?.kind!=='local'||location.sceneId!==s.master.location?.sceneId)return '本人尚未实际到达同一出发地点。';
 if(person.mind.away&&!localPartyCompanionsSR(s).includes(personId))return '已有自己的行程，当前不接受另一次出行。';
 if(person.combatSessionId||person.activityId&&body?.kind!=='facility')return '当前身体事务不能中断，须先完成或取消。';
 if(person.energy<30)return '精力不足，需先休整后再商议。';
 if(person.mind.caution>=85||person.mind.traits[0]<35)return '本人认为当前出行风险过高，暂不愿同行。';
 return '';
}
function localPartyViewSR(s){
 const location=s.master.location,travel=s.travelsById[s.srWorld.activeTravelId],home=!travel&&location?.kind==='local'&&location.sceneId===HOME;
 const companionIds=travel?travel.participantIds.filter(id=>id!==MASTER):localPartyCompanionsSR(s);
 return {maxCompanions:2,travelId:travel?.id||s.srWorld.localPartyTravelId||null,companionIds,members:companionIds.map(personId=>({personId,name:s.personsById[personId].name,location:clone(s.personsById[personId].location)})),candidates:home?s.homeMemberIds.map(personId=>{
  const person=s.personsById[personId],reason=companionTravelIssueSR(s,personId);
  return {personId,name:person.name,available:!reason,reason:reason||'愿意按当前出行准备自主同行。'};
 }):[]};
}
export function travelSR(s,destination,{companions,route='main',mode='walk',cargo}={}){
 companions??=localPartyCompanionsSR(s);
 idle(s);if(!s.srWorld.knownScenes.includes(destination))throw Error('掌门尚未获得此地位置');if(s.master.location.sceneId===destination)throw Error('已在此地');const plan=travelPreviewSR(s,destination,route,mode);if(!plan.reachable)throw Error('道路中断，可改道或修路');if(!Array.isArray(companions)||companions.length>2||new Set(companions).size!==companions.length)throw Error('最多邀请两名不同同行者');
 for(const id of companions){const reason=companionTravelIssueSR(s,id);if(reason)throw Error(`${s.personsById[id]?.name||'此人'}无法或不愿同行：${reason}`);}
 const ticketPlan=ticketPlanSR(s,plan.path,companions.length+1,s.worldTick,s.master.location.sceneId);plan.durationTicks=plan.travelDurationTicks+ticketPlan.waitTicks;plan.waitTicks=ticketPlan.waitTicks;if(companions.length&&plan.path.some(e=>e.fare))plan.cost.jade=(plan.cost.jade||0)*(companions.length+1);if(plan.path.some(e=>e.transport)&&s.master.realm<10)throw Error('跨洲航栈与界桥需筑基稳定功体，普通前期路线仍可走');if(s.master.energy<plan.energy)throw Error(`出行需精力${plan.energy}`);worldResourcePaySR(s,plan.cost);s.master.energy-=plan.energy;useTravelModeSR(s,mode);
 const id=`travel:sr:${s.srWorld.nextTravel++}`,from=s.master.location.sceneId;
 for(const personId of companions)releaseBodyActivity(s,s.personsById[personId]);
 const t={id,from,destination,routeName:route==='detour'?'山腰绕行':'已知道路',routeIds:plan.path.map(e=>e.id),routeRevisions:plan.path.map(e=>s.routesById[e.id].revision),startedTick:s.worldTick,durationTicks:plan.durationTicks,progressTicks:0,lastTick:s.worldTick,status:plan.path[0]?.transport&&plan.waitTicks?'waiting':'traveling',mode,waitTicks:plan.waitTicks,waitingAtOrigin:!!(plan.path[0]?.transport&&plan.waitTicks),firstDepartureTick:ticketPlan.plans[0]?.departureTick||s.worldTick,participantIds:[MASTER,...companions],originPositions:Object.fromEntries([MASTER,...companions].map(pid=>[pid,clone(s.personsById[pid].location)])),cost:plan.cost,cargoStockpileId:'stockpile:sr-party',blockedReason:null};
 s.stockpilesById[t.cargoStockpileId]??={id:t.cargoStockpileId,ownerId:MASTER,custodianId:MASTER,capacity:400,access:'private',position:{kind:'travel',travelId:id},resources:zero()};if(from===HOME){t.loadedCargo=packCargoSR(s,cargo);recordFactSR(s,`fact:cargo:${id}`,{kind:'cargo-transfer',actorId:MASTER,sourceStockpileId:'stockpile:yunxiu',targetStockpileId:t.cargoStockpileId,cargo:t.loadedCargo,text:'物资实际从公库装入行囊，一处扣除一处增加'});}s.stockpilesById[t.cargoStockpileId].position=t.status==='waiting'?{sceneId:from,x:s.master.location.x,y:s.master.location.y}:{kind:'travel',travelId:id};s.travelsById[id]=t;t.ticketIds=reserveJourneyTicketsSR(s,ticketPlan.plans,{travelId:id,participantIds:t.participantIds,originSceneId:from});s.srWorld.activeTravelId=id;
 for(const pid of t.participantIds){const p=s.personsById[pid];if(from===HOME){s.srWorld.homeReturnPositions??={};s.srWorld.homeReturnPositions[pid]={x:p.location.x,y:p.location.y};}if(t.status!=='waiting')p.location={kind:'travel',travelId:id};if(p.mind){p.mind.away={kind:'sr',id};p.mind.activity='travel';p.job=null;}}
 s.master.action='travel';s.master.path=[];s.master.learning=null;s.master.journey={kind:'sr',routeId:destination,status:'traveling',remaining:t.durationTicks/10,total:t.durationTicks/10};s.world.exploration=null;log(s,`沿${t.routeName}前往${WORLD_SCENES[destination].name}，需${t.durationTicks}世界步，携粮${plan.cost.food}份。`);return t;
}
function finishTravel(s,t){s.srWorld.localPartyTravelId=t.destination===HOME?null:t.id;if(t.cargoStockpileId&&s.stockpilesById[t.cargoStockpileId])s.stockpilesById[t.cargoStockpileId].position={sceneId:t.destination,x:t.destination===HOME?(s.master.scenic?.x||s.srWorld.homeReturnPositions?.[MASTER]?.x||12):7,y:t.destination===HOME?(s.master.scenic?.y||s.srWorld.homeReturnPositions?.[MASTER]?.y||27):27};t.status='arrived';t.completedTick=s.worldTick;s.srWorld.activeTravelId=null;s.srWorld.localSceneId=t.destination;for(const [i,pid] of t.participantIds.entries()){const p=s.personsById[pid];p.location=t.returning&&t.originPositions?.[pid]?clone(t.originPositions[pid]):{kind:'local',sceneId:t.destination,x:7+i*1.8,y:27};if(p.mind){p.mind.activity='rest';p.mind.away=t.destination===HOME?null:{kind:'sr',id:t.id};}s.srWorld.knownLocations[pid]={sceneId:t.destination,observedTick:s.worldTick,sourceId:t.id};}if(t.returning&&t.destination!==HOME&&t.cargoStockpileId){const l=s.master.location;s.stockpilesById[t.cargoStockpileId].position={sceneId:l.sceneId,x:l.x,y:l.y};}s.master.journey=t.destination===HOME?null:{kind:'sr',routeId:t.destination,status:'exploring',remaining:0,total:t.durationTicks/10};s.master.action='rest';if(t.destination==='scene:otherworld-outpost'){s.srWorld.adaptations??={};s.srWorld.adaptations[MASTER]??={sceneId:t.destination,effectFactor:.65,arrivedTick:s.worldTick};}log(s,`抵达${WORLD_SCENES[t.destination].name}；出行者只存在于此处。`);if(t.destination===HOME){for(const pid of t.participantIds){const p=s.personsById[pid],sc=p===s.master?p.scenic:p.mind.scenic;if(sc){p.position={kind:'scene',sceneId:HOME,x:sc.x,y:sc.y};}else{const feet=s.srWorld.homeReturnPositions?.[pid]||{x:12,y:27};p.position={kind:'scene',sceneId:HOME,...feet};}}}placeExitArrival(s,t);}
function placeExitArrival(s,t){
 if(!t.exitId||t.returning)return;
 const savedExit=LOCAL_SCENE_EXITS.find(item=>item.sceneId===t.destination&&item.destination===t.from),exit=savedExit&&sceneExitPointSR(s,savedExit.id);if(!exit)return;
 for(const [index,personId]of t.participantIds.entries()){
  const person=s.personsById[personId],point={x:exit.x+index*1.2,y:exit.y};
  person.location={kind:'local',sceneId:t.destination,...point};
  if(t.destination===HOME){const feet=person===s.master?person.scenic:person.mind?.scenic;if(feet){Object.assign(feet,point,{path:[],goal:null});}}
 }
 const cargo=s.stockpilesById[t.cargoStockpileId];if(cargo)cargo.position={sceneId:t.destination,x:exit.x,y:exit.y};
}
// SR015/039: cancelling before boarding does not create movement; a return cannot be restarted to shorten it.
function returnTravelSR(s,payload){
 const t=s.travelsById[s.srWorld.activeTravelId];if(!t)return travelSR(s,HOME,payload);
 if(t.returning)return t;
 const tickets=(t.ticketIds||[]).map(id=>s.srTransport.tickets[id]);
 if(!t.waitingAtOrigin&&tickets.some(ticket=>['boarded','used'].includes(ticket?.status)))throw Error('已乘公共运具离港；先实际抵达，再购买返程班次，不能在途中无票返回');
 releaseJourneyTicketsSR(s,t.id);
 if(t.waitingAtOrigin){
  // No feet or cargo left the origin. Keep their exact persisted positions and finish only the cancelled plan.
  t.status='returned';t.completedTick=s.worldTick;t.returning=true;t.cancelledBeforeDeparture=true;t.outboundDestination=t.destination;t.destination=t.from;t.waitingAtOrigin=false;
  s.srWorld.activeTravelId=null;s.srWorld.localSceneId=t.from;s.master.action='rest';
  s.master.journey=t.from===HOME?null:{kind:'sr',routeId:t.from,status:'exploring',remaining:0,total:0};
  for(const pid of t.participantIds){const p=s.personsById[pid];if(p.mind){p.mind.activity='rest';p.mind.away=t.from===HOME?null:{kind:'sr',id:t.id};}}
  recordFactSR(s,`fact:travel-cancel:${t.id}`,{kind:'travel-cancellation',actorId:MASTER,sceneId:t.from,text:'尚未登船，身体与行囊留在原地；未登船席位已释放，已付票款不退款'});
  return t;
 }
 t.returning=true;t.outboundDestination=t.destination;t.destination=t.from;t.durationTicks=Math.max(1,t.progressTicks);t.progressTicks=0;t.lastTick=s.worldTick;t.routeIds=[];t.routeName='沿来路返回';t.status='traveling';t.blockedReason=null;
 s.master.journey.remaining=t.durationTicks/10;s.master.journey.total=t.durationTicks/10;return t;
}
function blockedPoint(scene,p){return p.x<2||p.x>62||p.y<2||p.y>46||scene.objects.some(o=>o.kind!=='person'&&Math.abs(p.x-o.x)<o.width/2+.45&&Math.abs(p.y-o.y)<o.height/2+.45);}
function localPath(scene,start,end){if(blockedPoint(scene,end))return null;const round=p=>({x:Math.round(p.x*2)/2,y:Math.round(p.y*2)/2}),a=round(start),b=round(end),key=p=>`${p.x},${p.y}`,q=[a],prev=new Map([[key(a),null]]);let hit=null;for(let i=0;i<q.length&&i<13000;i++){const p=q[i];if(distance(p,b)<.6){hit=p;break;}for(const[dx,dy]of[[.5,0],[-.5,0],[0,.5],[0,-.5]]){const n={x:p.x+dx,y:p.y+dy},k=key(n);if(!prev.has(k)&&!blockedPoint(scene,n)){prev.set(k,p);q.push(n);}}}if(!hit)return null;const result=[end];for(let p=hit;p&&key(p)!==key(a);p=prev.get(key(p)))result.push(p);return result.reverse();}
export function moveWorldSR(s,x,y){
 idle(s,{allowWalk:true});const loc=s.master.location;if(loc.kind!=='local'||loc.sceneId===HOME)throw Error('此处使用山院移动');if(!Number.isFinite(x)||!Number.isFinite(y))throw Error('位置无效');
 const scene=WORLD_SCENES[loc.sceneId],path=localPath(scene,loc,{x,y});if(!path)throw Error('目标或路径被真实物件阻挡');
 const followers=localPartyCompanionsSR(s).map((personId,index)=>{
  const person=s.personsById[personId],offset={x:x-1.1,y:y+(index%2?-.8:.8)},goal=blockedPoint(scene,offset)?{x,y}:offset,route=localPath(scene,person.location,goal);
  if(person.activityId||!route)throw Error(`${person.name}当前无法沿实际道路跟随。`);
  return {personId,path:route};
 });
 s.srWorld.interaction={id:`activity:sr:${s.srWorld.nextActivity++}`,kind:'walk',startedTick:s.worldTick,lastTick:s.worldTick,sceneId:loc.sceneId,path,...(followers.length?{followers}:{})};return s.srWorld.interaction;
}
function advanceLocalWalk(person,path,budget){
 const position=person.position;
 while(path.length&&budget>0){const next=path[0],length=distance(position,next);if(length<=budget){position.x=next.x;position.y=next.y;path.shift();budget-=length;}else{position.x+=(next.x-position.x)*budget/length;position.y+=(next.y-position.y)*budget/length;budget=0;}}
}
function validateLocalPartyWalkSR(s){
 const w=s.srWorld,id=w.localPartyTravelId;
 if(id!==undefined&&id!==null){const t=s.travelsById[id];if(!t||t.status!=='arrived'||!t.participantIds?.includes(MASTER))throw Error('SR世界存档异常：本地同行原旅队引用');}
 const walk=w.interaction;if(walk?.followers===undefined)return;
 const followers=walk.followers;
 const invalid=walk.kind!=='walk'||!Array.isArray(followers)||followers.length>2||new Set(followers.map(f=>f.personId)).size!==followers.length||followers.some(f=>{
  const scene=WORLD_SCENES[walk.sceneId];
  return !scene||!s.homeMemberIds.includes(f.personId)||s.personsById[f.personId]?.location?.sceneId!==walk.sceneId||!Array.isArray(f.path)||f.path.some(p=>!Number.isFinite(p?.x)||!Number.isFinite(p?.y)||blockedPoint(scene,p));
 });
 if(invalid)throw Error('SR世界存档异常：同行实际步行路径');
}
function localPersonIssue(s,objectId){
 const personId=LOCAL_PERSON_OBJECTS[objectId];if(!personId)return null;
 const person=s.personsById[personId],loc=s.master.location,target=person?.location;
 if(!person||person.lifeStatus==='dead'||historicalOnlyPerson(person)||loc?.kind!=='local'||target?.kind!=='local'||loc.sceneId!==target.sceneId)return '此处暂未见到可交谈的守地人';
 return distance(loc,target)>3.1?`先走近${person.name}本人再交谈`:null;
}
export function worldSceneObjectsSR(s,sceneId){
 return (WORLD_SCENES[sceneId]?.objects||[]).map(object=>{
  if(object.id==='object:prison:gate'){
   const completed=s.story.preparations.witness,alive=s.personsById['person:shen-witness']?.lifeStatus==='alive',ready=s.master.realm>=10;
   return {...clone(object),encounterId:'rescue',approach:{...PRISON_FORECOURT.approach},near:s.master.location?.sceneId===sceneId&&sceneObjectNearSR(s.master.location,object),available:!completed&&alive&&ready,reason:completed?'知情者已获救，既有结果保留。':!alive?'知情者已身死，现有雇佣单与其他证据仍可查验。':!ready?'先完成可靠筑基准备，再应对偏牢守卫。':'走近偏牢前场后可决定应战。'};
  }
  if(object.id===VALLEY_ENCOUNTER.objectId){
   const person=s.personsById[VALLEY_ENCOUNTER.personId],loc=person?.location,here=loc?.kind==='local'&&loc.sceneId===sceneId,present=person?.lifeStatus==='alive'&&here;
   return {...clone(object),personId:VALLEY_ENCOUNTER.personId,entityKind:'beast',encounterId:VALLEY_ENCOUNTER.id,interactionRadius:VALLEY_ENCOUNTER.radius,...(here?{x:loc.x,y:loc.y}:{}),near:!!(present&&s.master.location?.sceneId===sceneId&&distance(s.master.location,loc)<=VALLEY_ENCOUNTER.radius),available:!!present,reason:person?.lifeStatus==='dead'?'山魈已身死，林间战果保留':present?'走近后可决定应战':'林间暂未见到山魈',approach:{...VALLEY_ENCOUNTER.approach}};
  }
  const personId=LOCAL_PERSON_OBJECTS[object.id],person=personId&&s.personsById[personId];
  const present=!!(person&&person.lifeStatus!=='dead'&&!historicalOnlyPerson(person)&&person.location?.kind==='local'&&person.location.sceneId===sceneId);
  return {...clone(object),...(personId?{personId,...(present?{x:person.location.x,y:person.location.y}:{}),available:present,reason:present?'':'此处暂未见到可交谈的守地人'}:{}),
   ...(object.choices.some(choice=>choice.action==='gather')?{resourceRemaining:s.srWorld.resourcePatches?.[object.id]??(object.id.endsWith(':crystals')?120:18)}:{})};
 });
}
/** Rectangular world objects use the same edge-distance test in UI and commands. */
export function sceneObjectNearSR(location,object){return !!(location&&object&&Math.max(Math.abs(location.x-object.x)-object.width/2,Math.abs(location.y-object.y)-object.height/2)<=object.interactionRadius);}
function objectHere(s,id){
 const loc=s.master.location;if(loc.kind!=='local')throw Error('先实际到达地点');
 const o=worldSceneObjectsSR(s,loc.sceneId).find(o=>o.id===id);if(!o)throw Error('此地没有这个物件');
 if(o.personId){const issue=localPersonIssue(s,id);if(issue)throw Error(issue);}
 else if(!sceneObjectNearSR(loc,o))throw Error(`先走近${o.name}再行动`);
 return o;
}
const SOURCE_INFO={
 'object:market:ledger':{topic:'shao',text:'邵衡接收并转卖沈氏产业所得，近日经赤嶂粮道经手货物。',discover:['scene:supply','scene:quarry'],personId:'person:shao-heng'},
 'object:market:carrier':{topic:'shao',text:'独立托运副簿与货物印记显示邵衡收款，货栈保留原凭证。',discover:['scene:supply','scene:prison'],personId:'person:shao-heng'},
 'object:quarry:artisan':{topic:'xing',text:'阵匠记录邢烈事前调配援手，与韩厉川约定分利。',discover:['scene:ward','scene:ruins'],personId:'person:xing-lie'},
 'object:quarry:tools':{topic:'xing',text:'旧雇佣单及另一押货人的签收可替代已失踪或死亡证人。',discover:['scene:ward'],personId:'person:xing-lie'},
 'object:ruins:seal':{topic:'array',text:'旧拓刻显示敌方改动，可循父亲手札解除护脉阵。',discover:['scene:ward']},
 'object:ruins:notes':{topic:'foundation',text:'父亲可靠续篇与母亲药理页可用于筑基，不要求公议许可。',discover:['scene:qixia']},
 'object:prison:record':{topic:'witness',text:'偏牢看守与知情者的位置已记录，可准备救出而非强制同行。',discover:['scene:supply']},
 'object:supply:dispatch':{topic:'shao',text:'邵衡在粮道驻棚收取转卖分账；责任人只有固定三名。',discover:['scene:ward','scene:prison'],personId:'person:shao-heng'},
 'object:ward:records':{topic:'xing',text:'邢烈在外阵驻棚调拨援手，掌门可承担风险直接挑战。',discover:['scene:qixia'],personId:'person:xing-lie'},
 'object:valley:cave':{topic:'herbalist',text:'洞口药篓与足印朝听雨侧洞延伸；水声异常，旧约碑仍可查。',personId:'person:su-yelan'},
 'object:valley:bridge':{topic:'route',text:'桥况可实查；断桥能修复，也可走山腰绕行。',discover:['scene:quarry']}
};
export function investigateSR(s,sourceId){idle(s);objectHere(s,sourceId);const info=SOURCE_INFO[sourceId];if(!info)throw Error('此处没有待查验来源');const id=`investigation:${sourceId}`;if(s.investigationsById[id]?.status==='completed')return s.investigationsById[id];worldResourcePaySR(s,{food:1});const a={id,kind:'investigate',sourceId,sceneId:s.master.location.sceneId,startedTick:s.worldTick,lastTick:s.worldTick,durationTicks:35,progressTicks:0,status:'executing',rootSourceId:sourceId};s.investigationsById[id]=a;s.srWorld.interaction=a;return a;}
function finishInvestigation(s,a){const info=SOURCE_INFO[a.sourceId];const fact=recordFactSR(s,`fact:investigation:${a.sourceId}`,{kind:'observation',topic:info.topic,sourceId:a.sourceId,text:info.text,observerId:MASTER,sceneId:a.sceneId,...(['shao','xing'].includes(info.topic)?{caseFactId:'fact:shen:massacre-act',knownByPersonIds:[MASTER]}:{})});publishFactSR(s,fact.id);for(const id of info.discover||[])discoverSceneSR(s,id);if(info.personId){const p=s.personsById[info.personId];const sceneId=info.personId==='person:shao-heng'?'scene:supply':info.personId==='person:xing-lie'?'scene:ward':'scene:valley';s.srWorld.knownLocations[info.personId]={sceneId,observedTick:a.startedTick,sourceId:a.sourceId};}if(a.sourceId===VEIL_SOURCE)observeVeilSR(s);if(info.topic==='foundation'&&!s.doctrine.books.includes('foundation'))s.doctrine.books.push('foundation');a.status='completed';a.completedTick=s.worldTick;a.evidenceFactIds=[fact.id];s.srWorld.interaction=null;log(s,info.text);}

const VEIL_SOURCE='object:quarry:tools',VEIL_TARGET='person:xing-lie';
function prepareVeilSR(s){s.srWorld.divinationVeil??={version:1,revision:0,status:'unprepared',sourceId:VEIL_SOURCE,personId:VEIL_TARGET,sceneId:'scene:quarry',observed:false,expiresTick:null};const id='stockpile:quarry-veil';s.stockpilesById[id]??={id,ownerId:'person:duan-jin',custodianId:'person:duan-jin',access:'private',capacity:30,position:{sceneId:'scene:quarry',x:39,y:19},resources:{...zero(),jade:4,crystal:1},source:'段谨预留的单次商路遮息耗材'};return s.srWorld.divinationVeil;}
function observeVeilSR(s){const v=prepareVeilSR(s),p=s.personsById['person:duan-jin'],bank=s.stockpilesById['stockpile:quarry-veil'];if(v.status==='unprepared'&&p?.lifeStatus!=='dead'&&p?.location?.sceneId===v.sceneId&&bank.resources.jade>=4&&bank.resources.crystal>=1){bank.resources.jade-=4;bank.resources.crystal-=1;v.status='active';v.startedTick=s.worldTick;v.expiresTick=s.worldTick+1200;v.revision++;recordFactSR(s,'fact:author:quarry-veil',{kind:'author-divination-countermeasure',public:false,personId:p.personId,sourceStockpileId:bank.id,cost:{jade:4,crystal:1},sourceId:VEIL_SOURCE,targetId:VEIL_TARGET,text:'段谨因实际公开查验雇佣单而使用自己仅有的一次遮息材料，保护外务通路；遮息产生可查重影，不翻转已有文书事实'});}if(v.status==='active'){v.observed=true;const f=recordFactSR(s,'fact:quarry-veil-trace',{kind:'divination-interference-trace',sourceId:VEIL_SOURCE,personId:VEIL_TARGET,sceneId:v.sceneId,text:'匠具边有新燃晶粉和双重息纹；此通路气机读数可能重影，约六十米误差。可近处消解或改查阵匠歇脚屋的独立记录。'});publishFactSR(s,f.id);}}
function activeVeilSR(s,personId){const v=s.srWorld.divinationVeil;return v?.status==='active'&&v.personId===personId&&s.worldTick<v.expiresTick?v:null;}
export function counterDivinationSR(s){idle(s);objectHere(s,VEIL_SOURCE);const v=s.srWorld.divinationVeil;if(!v?.observed||!activeVeilSR(s,VEIL_TARGET))throw Error('需现场实查仍在生效的双重息纹，过期阵迹不再收费');worldResourcePaySR(s,{herb:2,stone:2});const a={id:`activity:sr:${s.srWorld.nextActivity++}`,kind:'counter-divination',sceneId:v.sceneId,sourceId:VEIL_SOURCE,startedTick:s.worldTick,lastTick:s.worldTick,durationTicks:40,progressTicks:0,status:'executing'};s.srWorld.interaction=a;return a;}
function finishCounterDivinationSR(s,a){objectHere(s,a.sourceId);const v=s.srWorld.divinationVeil;v.status='countered';v.counteredTick=s.worldTick;v.revision++;const f=recordFactSR(s,'fact:quarry-veil-countered',{kind:'divination-countermeasure',sourceId:VEIL_SOURCE,personId:VEIL_TARGET,sceneId:v.sceneId,text:'本人在匠具旁用实际药材与石料消解双重息纹，后续听息恢复约二十五米范围；旧误差观测仍保留。'});publishFactSR(s,f.id);a.status='completed';a.completedTick=s.worldTick;s.srWorld.interaction=null;}
function visibleMessageEvidenceSR(s,messages){
 return messages.flatMap(c=>c.evidenceFactIds).filter((id,i,a)=>a.indexOf(id)===i&&knownFactForObserver(s,MASTER,id));
}
function divinationProjectionSR(s,messages,knownLocations){const evidence=visibleMessageEvidenceSR(s,messages),anchorOptions=evidence.flatMap(factId=>{const f=s.factsById[factId],personId=f.personId||({shao:'person:shao-heng',xing:VEIL_TARGET,herbalist:'person:su-yelan'})[f.topic];return personId&&knownLocations[personId]?[{factId,text:f.text,personId,personName:s.personsById[personId]?.name}]:[];}),v=s.srWorld.divinationVeil;return {anchorOptions,budget:{cost:{herb:3,crystal:1},energy:6,minimumEnergy:10,durationTicks:60,minimumRealm:6,minimumUnderstanding:40},observations:evidence.map(id=>s.factsById[id]).filter(f=>f.kind==='divination-observation').map(f=>({factId:f.id,personId:f.personId,sceneId:f.sceneId,rangeMetres:f.rangeMetres,errorSignal:f.errorSignal||null,observedTick:f.observedTick,text:f.text})),countermeasures:v?.observed?[{sourceId:VEIL_SOURCE,sceneId:v.sceneId,position:s.master.location?.sceneId===v.sceneId?{x:39,y:19}:null,label:'近处消解双重息纹（2药材、2石料、40步）',command:'counterDivination',active:!!activeVeilSR(s,v.personId),cost:{herb:2,stone:2},durationTicks:40}]:[]};}

export function divinationSR(s,personId,anchorFactId){idle(s);if(s.master.realm<6||(s.master.knowledge?.qingyuan||0)<40||s.master.energy<10)throw Error('需炼气六层、家传听息基础理解40与10精力');if(!knownFactForObserver(s,MASTER,anchorFactId))throw Error('卜算需掌门实际取得的锚点');const anchor=s.factsById[anchorFactId],topic=personId==='person:shao-heng'?'shao':personId==='person:xing-lie'?'xing':personId==='person:su-yelan'?'herbalist':null;if(anchor.personId!==personId&&(!topic||anchor.topic!==topic))throw Error('锚点与目标无实际联系，不能用任意凭证卜算陌生人');if(!s.personsById[personId])throw Error('目标身份未登记');const id=`divination:${personId}:${anchorFactId}:revision:${s.srWorld.divinationVeil?.revision||0}`;if(s.divinationsById[id]?.status==='completed')return s.divinationsById[id];worldResourcePaySR(s,{herb:3,crystal:1});s.master.energy-=6;const a={id,kind:'divine',personId,anchorFactId,startedTick:s.worldTick,lastTick:s.worldTick,durationTicks:60,progressTicks:0,status:'executing',rangeMetres:25};s.divinationsById[id]=a;s.srWorld.interaction=a;return a;}
export function shareClaimSR(s,claimId,recipientId){idle(s);const claim=s.claimsById[claimId],p=s.personsById[recipientId];if(!claim?.recipients.includes(MASTER)||!p||p.lifeStatus==='dead'||historicalOnlyPerson(p))throw Error('无权披露或接收者不可达');if(claim.recipients.includes(recipientId))return false;const m=s.master.location,l=p.location;if(m?.kind!=='local'||l?.kind!=='local'||m.sceneId!==l.sceneId||distance(m,l)>3.1)throw Error('需实际会面并走到三米内传话，不可隔空分享');const a={id:`activity:sr:${s.srWorld.nextActivity++}`,kind:'share',claimId,recipientId,sceneId:m.sceneId,startedTick:s.worldTick,lastTick:s.worldTick,durationTicks:50,progressTicks:0,status:'executing'};s.srWorld.interaction=a;return a;}
export function engageWorldSR(s,objectId){
 if(objectId==='object:prison:gate'){
  idle(s);objectHere(s,objectId);
  if(s.story.preparations.witness)throw Error('知情者已获救，既有结果保留。');
  if(s.personsById['person:shen-witness']?.lifeStatus!=='alive')throw Error('知情者已身死，现有雇佣单与其他证据仍可查验。');
  return startSRCombat(s,'rescue',{sceneId:s.master.location?.sceneId,companions:localPartyCompanionsSR(s)});
 }
 if(objectId!==VALLEY_ENCOUNTER.objectId)throw Error('此处没有可主动应战的对象');
 return startSRCombat(s,VALLEY_ENCOUNTER.id,{sceneId:s.master.location?.sceneId,companions:localPartyCompanionsSR(s)});
}
function settleWorldCombatOutcomeSR(s,c){
 if(c.encounterId!=='rescue'||c.status!=='won')return;
 const person=s.personsById['person:shen-witness'];if(!person||person.lifeStatus!=='alive')return;
 person.location={kind:'local',sceneId:'scene:prison',x:30,y:27};person.mind.activity='rest';person.mind.reason='守牢者已被实际击败，获得离牢退路，自主决定后续留去';
 s.story.preparations.witness=true;
 const fact=recordFactSR(s,'fact:preparation:witness',{kind:'rescue',actorId:MASTER,personId:person.personId,sceneId:'scene:prison',sessionId:c.sessionId,text:'掌门实际击败守牢者并救出知情者陆怀生；其韩厉川蓄势习惯见闻延长决战预警'});
 publishFactSR(s,fact.id);
}
configureCampaign({onSRCombatOutcome:settleWorldCombatOutcomeSR});
export function interactWorldSR(s,objectId,choice='inspect'){
 if(choice==='engage')return engageWorldSR(s,objectId);
 const o=objectHere(s,objectId);if(!o.choices.some(c=>c.action===choice))throw Error('该物件不提供此行动');if(SOURCE_INFO[objectId]&&choice==='inspect'||SOURCE_INFO[objectId]&&choice==='talk')return investigateSR(s,objectId);idle(s);
 const key=`fact:interaction:${objectId}:${choice}`;
 if(s.factsById[key]&&choice!=='trade'&&choice!=='memorial'&&choice!=='gather')return s.factsById[key];
 let cost={},durationTicks=30;if(choice==='collectEstate'){const st=s.stockpilesById['stockpile:revenge-estate'];if(!s.story.completed||!st||st.resources.jade<60||st.resources.insight<12)throw Error('已收束后才有石室遗产，已取财物不再刷新');const issue=grantIssueSR(s,{jade:60,insight:12});if(issue)throw Error(issue);durationTicks=15;}if(choice==='ransom'){const p=s.personsById['person:shen-witness'];if(!p||p.lifeStatus==='dead')throw Error('知情者已身死；旧雇佣单仍提供替代，不刷新替身');cost={jade:50,herb:8,food:6};durationTicks=100;}if(choice==='settle'){cost={food:20,wood:12};durationTicks=80;}if(choice==='neutral'){const proof=Object.values(s.claimsById).some(c=>c.recipients.includes(MASTER)&&c.verification==='corroborated'&&['shao','xing','shen-revenge'].includes(c.topic));if(!proof)throw Error('需向护送者说明已知事实，中立交涉不审批复仇');cost={jade:15,food:4};durationTicks=60;}if(choice==='studyMap'){if(!s.story.completed)throw Error('前期篇章收束后可正式登记远洲航路，不依赖此项完成复仇');cost={jade:12};durationTicks=100;}if(choice==='cooperate'){cost={wood:4,stone:4,food:2};durationTicks=80;}if(choice==='adapt'){cost={herb:6,crystal:2};durationTicks=120;}if(choice==='repair'){cost={wood:8,stone:5};durationTicks=70;}if(choice==='open'){cost={wood:6,stone:6};durationTicks=80;}if(choice==='trade'){cost={jade:18};durationTicks=25;const f=s.factionsById['faction:yunxiu-herb'];if(f.resources.herb<6)throw Error('顾氏现有供货不足，不会随开菜单补货');}
 const rewards=choice==='gather'?(objectId.endsWith(':crystals')?{crystal:6,insight:2}:{herb:6}):choice==='trade'?{herb:6}:choice==='cooperate'?{jade:8,herb:4}:null;if(rewards){const issue=grantIssueSR(s,rewards,cost);if(issue)throw Error(issue);}if(choice==='cooperate'){const stock=cooperationStockSR(s,objectId,s.master.location.sceneId);if(stock.resources.jade<8||stock.resources.herb<4)throw Error('当地合约物资不足，无法无来源交换');}if(choice==='gather'&&(s.srWorld.resourcePatches?.[objectId]??(objectId.endsWith(':crystals')?120:18))<6)throw Error('已采尽，需真实恢复或另寻来源');if(objectId==='object:qixia:relics'&&s.personsById['person:han-lichuan']?.lifeStatus!=='dead')throw Error('韩厉川仍控制石室；可退去准备或亲自应战');worldResourcePaySR(s,cost);const a={id:`activity:sr:${s.srWorld.nextActivity++}`,kind:'interact',objectId,choice,sceneId:s.master.location.sceneId,startedTick:s.worldTick,lastTick:s.worldTick,durationTicks,progressTicks:0,status:'executing',cost};s.srWorld.interaction=a;if(LOCAL_PERSON_OBJECTS[objectId])s.srWorld.lastInteraction=null;return a;
}
function cooperationStockSR(s,objectId,sceneId){const ownerId=({'scene:zhongtian-harbor':'person:haqiao:envoy','scene:yanhuang-harbor':'person:chilu:envoy','scene:xuanshuo-harbor':'person:handeng:envoy','scene:cangliu-harbor':'person:chaomen:envoy'})[sceneId]||'person:dasheng-emperor';const id=`stockpile:cooperation:${objectId.replaceAll(':','-')}`;return s.stockpilesById[id]??={id,ownerId,custodianId:ownerId,access:'private',capacity:100,position:{sceneId,x:39,y:18},resources:{...zero(),jade:24,herb:12},source:'作者登记当地接洽人的有限交换物资'};}
function finishInteraction(s,a){if(a.choice==='collectEstate'){const estate=s.stockpilesById['stockpile:revenge-estate'];estate.resources.jade-=60;estate.resources.insight-=12;worldResourceGrantSR(s,{jade:60,insight:12});publishFactSR(s,recordFactSR(s,'fact:revenge:estate-collected',{kind:'cargo-transfer',actorId:MASTER,sceneId:a.sceneId,sourceStockpileId:estate.id,targetStockpileId:'stockpile:sr-party',text:'双亲遗产实际从石室箱移入随行物资，原箱清空且不会再次生成'}).id);}if(a.choice==='ransom'){const p=s.personsById['person:shen-witness'];if(!p||p.lifeStatus==='dead'){a.status='failed';a.reason='知情者已在救出前身死，已用物资保留事实，替代雇佣单仍可调查';s.srWorld.interaction=null;return;}p.location={kind:'local',sceneId:'scene:prison',x:30,y:27};p.mind.activity='rest';p.mind.reason='已获得离牢退路，自主决定后续留去';s.story.preparations.witness=true;publishFactSR(s,recordFactSR(s,'fact:preparation:witness',{kind:'rescue',actorId:MASTER,personId:p.personId,sceneId:a.sceneId,text:'掌门实际赎出知情者陆怀生；其韩厉川蓄势习惯见闻延长决战预警'}).id);}if(a.choice==='settle'){s.story.preparations.supply=true;const f=s.factionsById['faction:chizhang'];const diverted=f.resources.food;f.resources.food=0;const stockId='stockpile:supply-workers';s.stockpilesById[stockId]??={id:stockId,ownerId:'person:chizhang-steward',custodianId:'person:chizhang-steward',access:'private',capacity:100,position:{sceneId:a.sceneId,x:43,y:32},resources:zero()};s.stockpilesById[stockId].resources.food+=diverted;f.history.push({factId:'fact:preparation:supply',atTick:s.worldTick,response:'工钱与退路到位，运粮人停止向韩厉川送粮'});publishFactSR(s,recordFactSR(s,'fact:preparation:supply',{kind:'supply-cut',actorId:MASTER,sceneId:a.sceneId,text:'口粮与修路材料用于运粮人退路，敌方有限补给中断；决战减少护卫并降低生命'}).id);}if(a.choice==='neutral'){s.story.preparations.public=true;publishFactSR(s,recordFactSR(s,'fact:preparation:neutral',{kind:'neutrality',actorId:MASTER,sceneId:a.sceneId,text:'坊市护送者收到具体旧案说法与退路物资，承诺不支援韩厉川；不为沈家洗罪，不审批清算'}).id);}if(a.choice==='studyMap'){s.srWorld.transportPermits??={};for(const r of WORLD_ROUTES.filter(r=>r.transport)){s.srWorld.transportPermits[r.id]={registeredTick:s.worldTick,facilityId:`facility:${r.id}`,capacity:r.capacity,ownerId:r.transport==='worldgate'?'organization:worldgate':'organization:harbor-alliance'};discoverSceneSR(s,r.a);discoverSceneSR(s,r.b);}for(const g of GEOGRAPHY_REGIONS.filter(g=>!g.parent.startsWith('scene:geo-')))discoverSceneSR(s,g.sceneId);recordFactSR(s,'fact:world:chart',{kind:'navigation-charter',actorId:MASTER,text:'洲图和有偿航路已实查登记，各港口有真实容量、船主和有限界门；敕封王朝位置仍待确认'});}if(a.choice==='adapt'){s.srWorld.adaptations??={};s.srWorld.adaptations[MASTER]={sceneId:a.sceneId,effectFactor:.9,adaptedTick:s.worldTick};recordFactSR(s,'fact:world:adaptation',{kind:'adaptation',actorId:MASTER,sceneId:a.sceneId,text:'已实际研究异界灵息，保存原修为与知识，仅当地可用效果改变'});}if(a.choice==='cooperate'){s.srWorld.futureCooperations??={};s.srWorld.futureCooperations[a.objectId]={sceneId:a.sceneId,atTick:s.worldTick,cost:a.cost};const stock=cooperationStockSR(s,a.objectId,a.sceneId);stock.resources.jade-=8;stock.resources.herb-=4;for(const[k,v]of Object.entries(a.cost))stock.resources[k]+=v;worldResourceGrantSR(s,{jade:8,herb:4});recordFactSR(s,`fact:future:${a.objectId}`,{kind:'cooperation',actorId:MASTER,sceneId:a.sceneId,text:'按当地既存契约交付有限物资，获得真实交换；不改大陆归属与未答王朝选择'});}const key=`fact:interaction:${a.objectId}:${a.choice}${a.choice==='gather'?`:${a.startedTick}`:''}`;if(a.choice==='repair')setRouteConditionSR(s,'route:bridge','open');if(a.choice==='open'){s.story.gateCleared=true;s.story.preparations.array=true;recordFactSR(s,'fact:ward:cleared',{kind:'array-open',actorId:MASTER,text:'护脉阵已解除',sceneId:a.sceneId});}if(a.choice==='gather'){const patch=s.srWorld.resourcePatches??={};const crystal=a.objectId.endsWith(':crystals'),left=patch[a.objectId]??(crystal?120:18);if(left<6){a.status='failed';a.reason='已采尽，需等真实恢复';s.srWorld.interaction=null;return;}patch[a.objectId]=left-6;worldResourceGrantSR(s,crystal?{crystal:6,insight:2}:{herb:6});}if(a.choice==='trade'){s.factionsById['faction:yunxiu-herb'].resources.herb-=6;worldResourceGrantSR(s,{herb:6});}if(a.objectId==='object:qingheng:archive'&&a.choice==='inspect'){recordFactSR(s,'fact:great:public-bottom',{kind:'public-archive',actorId:MASTER,sceneId:a.sceneId,text:'六大宗门明面合体，各有大乘旧誓守护者；大晟有大乘，顶级世家最高合体，无大乘。封存姓名不等于实时位置，旧案不追加这些人。'});publishFactSR(s,'fact:great:public-bottom');}if(WORLD_SCENES[a.sceneId]?.future&&a.choice==='inspect'){recordFactSR(s,`fact:future:observation:${a.objectId}`,{kind:'geographic-observation',actorId:MASTER,sceneId:a.sceneId,text:`实地查验${WORLD_SCENES[a.sceneId].name}的${WORLD_SCENES[a.sceneId].objects.find(o=>o.id===a.objectId).name}；这里有既存组织、归属与多族旧约，不是空白无主地`});publishFactSR(s,`fact:future:observation:${a.objectId}`);}if(a.objectId==='object:qixia:relics'){recordFactSR(s,'fact:revenge:relics',{kind:'relics',actorId:MASTER,text:'双亲遗物已取回',sceneId:a.sceneId});}if(a.objectId==='object:market:notice'){discoverSceneSR(s,'scene:quarry');discoverSceneSR(s,'scene:ruins');}if(a.objectId==='object:valley:guardian'&&a.choice==='talk'){recordFactSR(s,'fact:rain:guardian',{kind:'agreement',actorId:MASTER,text:'守地妖修青萝愿按旧约交换药草，不要求毁封取药',sceneId:a.sceneId});publishFactSR(s,'fact:rain:guardian');}recordFactSR(s,key,{kind:'interaction',actorId:MASTER,sceneId:a.sceneId,text:`${WORLD_SCENES[a.sceneId].objects.find(o=>o.id===a.objectId).name}：${a.choice}`,cost:a.cost});a.status='completed';a.completedTick=s.worldTick;s.srWorld.interaction=null;}
export function activateRootSR(s,{id,kind='event-chain',scheme=false,rare=false,authorCardId=id}){s.opportunitiesById??={};if(s.opportunitiesById[id]?.playerActivationTick!==undefined)return s.opportunitiesById[id];const r={id,rootKind:kind,scheme,rare,authorCardId,manipulationTag:scheme,manipulationReasonIds:scheme?['consequential-deception']:[],contentVersion:'sr-content-v1.2',playerActivationTick:s.worldTick,status:'active'};s.opportunitiesById[id]=r;s.srWorld.rootHistory.push(id);return r;}
export function tickSRWorld(s){const w=s.srWorld;if(!w||w.lastTick>=s.worldTick)return;const delta=s.worldTick-w.lastTick;w.lastTick=s.worldTick;for(const [realmId,chapter]of Object.entries(s.srCultivation?.highChapters||{})){const card=HIGH_REALM_AUTHOR_CARDS[realmId];if(card)activateRootSR(s,{id:card.rootId,scheme:false,rare:true,authorCardId:card.id});}tickTransportSR(s);tickWorldContentSR(s,c=>activateRootSR(s,{id:c.rootId,scheme:c.manipulationTag,authorCardId:c.id}));if(s.story.step>=1)discoverSceneSR(s,'scene:market');if(s.story.step>=3)discoverSceneSR(s,'scene:ruins');const t=s.travelsById[w.activeTravelId];if(t){if(t.ticketIds?.length)t.firstDepartureTick=s.srTransport.tickets[t.ticketIds[0]].departureTick;if(t.routeIds.some(id=>s.routesById[id].condition==='blocked')){t.status='blocked';t.blockedReason='前方道路断裂，可返回或重新规划绕行';}else{if(t.waitingAtOrigin&&s.worldTick<t.firstDepartureTick){t.progressTicks=Math.min(t.durationTicks,t.progressTicks+delta);s.master.journey.remaining=(t.durationTicks-t.progressTicks)/10;tickGeographySR(s,worldOpsSR());return;}if(t.waitingAtOrigin){for(const pid of t.participantIds)s.personsById[pid].location={kind:'travel',travelId:t.id};t.waitingAtOrigin=false;if(t.cargoStockpileId)s.stockpilesById[t.cargoStockpileId].position={kind:'travel',travelId:t.id};}t.status='traveling';t.progressTicks=Math.min(t.durationTicks,t.progressTicks+delta);t.lastTick=s.worldTick;s.master.journey.remaining=(t.durationTicks-t.progressTicks)/10;if(t.progressTicks===t.durationTicks)finishTravel(s,t);}}
 if(t?.ticketIds?.length){const first=s.srTransport.tickets[t.ticketIds[0]];if(first)t.firstDepartureTick=first.departureTick;}const a=w.interaction;if(a?.kind==='interact'&&LOCAL_PERSON_OBJECTS[a.objectId]){const reason=localPersonIssue(s,a.objectId);if(reason){a.status='interrupted';a.reason=reason;w.lastInteraction={id:a.id,objectId:a.objectId,status:a.status,reason,atTick:s.worldTick};w.interaction=null;log(s,reason+'，交谈已中止。');tickGeographySR(s,worldOpsSR());return;}}if(!a){tickGeographySR(s,worldOpsSR());return;}if(a.kind==='walk'){const p=s.master.position;advanceLocalWalk(s.master,a.path,delta*.27);for(const follower of a.followers||[]){const person=s.personsById[follower.personId];if(person?.lifeStatus==='alive'&&person.location?.sceneId===a.sceneId&&!person.activityId)advanceLocalWalk(person,follower.path,delta*.27);}const cargo=s.stockpilesById['stockpile:sr-party'];if(cargo)cargo.position={sceneId:p.sceneId,x:p.x,y:p.y};if(!a.path.length&&(a.followers||[]).every(f=>!f.path.length||s.personsById[f.personId]?.lifeStatus!=='alive'))w.interaction=null;tickGeographySR(s,worldOpsSR());return;}a.progressTicks=Math.min(a.durationTicks,a.progressTicks+delta);a.lastTick=s.worldTick;if(a.progressTicks<a.durationTicks){tickGeographySR(s,worldOpsSR());return;}if(a.kind==='geography')finishGeographySR(s,a,worldOpsSR());else if(a.kind==='transport-capability')finishTransportCapabilitySR(s,a,worldOpsSR());else if(a.kind==='content')finishWorldContentSR(s,a,{stock:worldResourceStockSR,pay:worldResourcePaySR,grant:worldResourceGrantSR});else if(a.kind==='investigate')finishInvestigation(s,a);else if(a.kind==='interact')finishInteraction(s,a);else if(a.kind==='counter-divination')finishCounterDivinationSR(s,a);else if(a.kind==='divine'){const veil=activeVeilSR(s,a.personId);a.rangeMetres=veil?60:25;const known=w.knownLocations[a.personId],sceneId=known?.sceneId||'scene:valley';const f=recordFactSR(s,`fact:${a.id}`,{kind:'divination-observation',text:`气机指向${WORLD_SCENES[sceneId]?.name||'已知道路'}一带，约${a.rangeMetres}米范围；${veil?'读数出现双重息纹，误差扩大，可现场查验匠具阵迹或核对独立来源；':''}观测不是实时生命判定。`,sceneId,errorSignal:veil?'double-trace':null,rangeMetres:a.rangeMetres,observedTick:s.worldTick,personId:a.personId});publishFactSR(s,f.id);a.status='completed';a.evidenceFactIds=[f.id];w.interaction=null;}else if(a.kind==='share'){const recipient=s.personsById[a.recipientId],m=s.master.location,l=recipient?.location;if(recipient?.lifeStatus==='dead'||historicalOnlyPerson(recipient)||m?.kind!=='local'||l?.kind!=='local'||m.sceneId!==l.sceneId||distance(m,l)>3.1){a.status='interrupted';a.reason='对方离场或不可交谈';w.interaction=null;return;}const c=s.claimsById[a.claimId];if(!c.recipients.includes(a.recipientId)){beginLegacyClaimReceipts(c);const deliveryFactId=`fact:claim-delivery:${a.id}`;if(s.factsById[deliveryFactId])throw Error('传话结果编号重复');s.factsById[deliveryFactId]={id:deliveryFactId,kind:'claim-delivery',claimId:c.id,personId:a.recipientId,actorId:MASTER,activityId:a.id,sceneId:a.sceneId,startedTick:a.startedTick,durationTicks:a.durationTicks,atTick:s.worldTick};c.recipients.push(a.recipientId);c.deliveryFactIds.push(deliveryFactId);c.receivedTickByPersonId[a.recipientId]=s.worldTick;}for(const fid of c.evidenceFactIds)markAftermathKnowledge(s,fid);const p=s.personsById[a.recipientId];p.beliefs??={};p.beliefs[c.topic]={claimId:c.id,rootSourceId:c.rootSourceId,updatedTick:s.worldTick,confidence:c.verification==='corroborated'&&c.evidenceFactIds.some(id=>knownFactForObserver(s,a.recipientId,id))?'supported':'uncertain'};a.status='completed';w.interaction=null;}tickGeographySR(s,worldOpsSR());}
function rainMerchantComparisonForMasterSR(s){
 // SR-XF-020-AC-01: compare only records the master actually obtained in person.
 // The merchant's author-only truthType never becomes a player judgement.
 const caveKnown=knownFactForObserver(s,MASTER,'fact:investigation:object:valley:cave');
 const guardianKnown=knownFactForObserver(s,MASTER,'fact:rain:guardian');
 return {
  records:[
    ['fact:investigation:object:valley:cave','掌门在洞口查验'],
    ['fact:rain:guardian','掌门与青萝当面交谈']
  ].filter(([id])=>knownFactForObserver(s,MASTER,id)).map(([id,sourceName])=>({sourceName,text:s.factsById[id].text,observedTick:s.factsById[id].atTick})),
  inference:guardianKnown?'姚仲原话未提青萝当面说明的旧约；侧洞药量和采出后能否救急仍待核实。':'侧洞药量和采出后能否救急仍待核实。',
  routeHint:!caveKnown&&!guardianKnown?'可亲赴云岫山谷查验洞口，并与守地人当面交谈；两处都耗实际世界时间。':!caveKnown?'仍可到山谷洞口查验药篓与水势。':!guardianKnown?'仍可在山谷与守地人当面交谈旧约。':null
 };
}
function worldMessagesForMasterSR(s){
 return knowledgeView(s,{observerId:MASTER}).map(known=>{
  const claim=s.claimsById[known.id],source=claim.sourceId;
  const sourceId=SOURCE_INFO[source]||knownFactForObserver(s,MASTER,source)?source:null;
  const comparison=claim.id==='claim:rain:merchant'?rainMerchantComparisonForMasterSR(s):null;
  return {id:known.id,topic:claim.topic,text:known.text,sourcePersonId:known.sourcePersonId,
   speakerId:known.sourcePersonId,speakerName:s.personsById[known.sourcePersonId]?.name||'记录',
   sourceId,observedTick:known.observedAtTick,observedAtTick:known.observedAtTick,
   receivedAtTick:known.receivedAtTick,locationHint:known.locationHint,certainty:known.certainty,
   canShare:claim.recipients?.includes(MASTER)===true,
   evidenceFactIds:(claim.evidenceFactIds||[]).filter(id=>knownFactForObserver(s,MASTER,id)),
   ...(comparison?{comparison}:{})};
 });
}
function knownLocationForMasterSR(s,personId,location,visibleClaims){
 if(!s.personsById[personId]||!WORLD_SCENES[location?.sceneId]||!Number.isSafeInteger(location.observedTick)||location.observedTick>s.worldTick)return false;
 const source=location.sourceId,travel=s.travelsById[source];
 if(travel?.participantIds?.includes(personId)&&travel.destination===location.sceneId&&travel.completedTick===location.observedTick)return true;
 const investigation=s.investigationsById[`investigation:${source}`],info=SOURCE_INFO[source];
 const investigatedScene=personId==='person:shao-heng'?'scene:supply':personId==='person:xing-lie'?'scene:ward':'scene:valley';
 if(info?.personId===personId&&investigation?.status==='completed'&&investigation.startedTick===location.observedTick&&location.sceneId===investigatedScene&&knownFactForObserver(s,MASTER,`fact:investigation:${source}`))return true;
 if(source==='source:survivor-memory')return personId==='person:han-lichuan'&&location.sceneId==='scene:qixia'&&visibleClaims.has('claim:shen:direct');
 if(source==='legacy:ledger')return personId==='person:shao-heng'&&location.sceneId==='scene:supply'&&s.story?.clues?.includes('ledger');
 if(source==='legacy:testimony')return personId==='person:xing-lie'&&location.sceneId==='scene:ward'&&s.story?.clues?.includes('testimony');
 const fact=s.factsById[source];
 return fact?.kind==='delayed-message'&&fact.personId===personId&&fact.sceneId===location.sceneId&&fact.observedTick===location.observedTick&&Object.values(s.claimsById).some(claim=>visibleClaims.has(claim.id)&&claim.sourceId===source&&claim.evidenceFactIds?.includes(source));
}
export function knownLocationsForMasterSR(s,messages=worldMessagesForMasterSR(s)){
 const visibleClaims=new Set(messages.map(m=>m.id)),locations={};
 for(const [personId,location] of Object.entries(s.srWorld.knownLocations||{}))if(knownLocationForMasterSR(s,personId,location,visibleClaims))locations[personId]={sceneId:location.sceneId,observedTick:location.observedTick};
 return locations;
}
export function viewSRWorld(s){if(!s.srWorld)return null;const w=s.srWorld,t=s.travelsById[w.activeTravelId],loc=s.master.location,scene=loc?.kind==='local'?WORLD_SCENES[loc.sceneId]:null;const messages=worldMessagesForMasterSR(s),knownLocations=knownLocationsForMasterSR(s,messages);return {exits:viewSceneExitsSR(s),party:localPartyViewSR(s),lastInteraction:w.lastInteraction?clone(w.lastInteraction):null,geography:viewGeographySR(s),transport:viewTransportSR(s),content:viewWorldContentSR(s),divination:divinationProjectionSR(s,messages,knownLocations),scene:scene?{...clone(scene),width:scene.id===HOME?96:64,height:scene.id===HOME?96:48,persistentChange:s.scenesById[scene.id]?.persistentChange||null,bridgeCondition:s.routesById['route:bridge']?.condition||null,objects:[...worldSceneObjectsSR(s,scene.id),...(scene.id==='scene:quarry'&&s.srMother?.knownClues?.length?[obj('object:quarry:mother-anchor','调息诀锚点刻痕（需实地断锚）','person',35,19,1,1,[])]:[])],contentHints:[...highRealmHints(scene),...(scene.id==='scene:ruins'?[{id:'independent-copy',label:'父亲手札藏处保留缺页诀旧拓本，可近处校勘',objectId:'object:ruins:notes'}]:scene.id==='scene:quarry'?[{id:'old-patient',label:'阵匠屋前可询问旧病者的调息经历',objectId:'object:quarry:artisan'}]:[])],player:{personId:MASTER,name:s.master.name,position:clone(loc),...clone(loc)},actors:Object.values(s.personsById).filter(p=>p.personId!==MASTER&&(scene.id!==HOME||!['waiting','departed'].includes(p.courtyardVisit?.phase))&&!historicalOnlyPerson(p)&&p.visibility!=='author-private'&&p.lifeStatus!=='dead'&&p.location?.kind==='local'&&p.location.sceneId===scene.id).map(p=>({personId:p.personId,name:p.name,entityKind:p.entityKind||'person',appearance:clone(p.appearance),position:clone(p.location),...clone(p.location)}))}:null,travel:t?{id:t.id,status:t.status,destination:WORLD_SCENES[t.destination].name,destinationId:t.destination,remainingTicks:t.durationTicks-t.progressTicks,routeName:t.routeName,reason:t.blockedReason,returnAvailable:!t.returning&&(t.waitingAtOrigin||!(t.ticketIds||[]).some(id=>['boarded','used'].includes(s.srTransport.tickets[id]?.status))),returnReason:t.returning?'正在按已走路程返回':!t.waitingAtOrigin&&(t.ticketIds||[]).some(id=>['boarded','used'].includes(s.srTransport.tickets[id]?.status))?'公共运具已离港，须抵达后购买返程班次':'可按实际行程中止；已付票款不退'}:null,destinations:w.knownScenes.filter(id=>id!==loc?.sceneId).map(id=>{const p=travelPreviewSR(s,id);return{id,name:WORLD_SCENES[id].name,known:true,reachable:p.reachable,durationTicks:p.durationTicks,travelDurationTicks:p.travelDurationTicks||p.durationTicks,waitTicks:p.waitTicks||0,ticketPlans:(p.ticketPlans||[]).map(t=>({routeId:t.routeId,departureTick:t.departureTick,arrivalTick:t.arrivalTick,capacity:t.capacity,commercialSeats:t.commercialSeats,waitTicks:t.waitTicks,operatorId:t.operatorId})),costBasis:'单人walk/main预览；同行公共票价按人数，mode与绕路实际重算',sourceStatus:WORLD_SCENES[id].future?'U-63-author-default':'existing',cost:p.cost,reason:p.reachable?'需亲自赶路':'道路不通，改道或修复'};}),messages,investigations:Object.values(s.investigationsById).map(a=>({id:a.id,sourceId:a.sourceId,status:a.status,progressTicks:a.progressTicks,durationTicks:a.durationTicks})),divinationAnchors:visibleMessageEvidenceSR(s,messages),knownLocations,roots:w.rootHistory.map(id=>{const r=s.opportunitiesById[id];const learnedResolved=messages.some(m=>m.evidenceFactIds.some(fid=>s.factsById[fid]?.rootChainId===id&&['ending','crisis-result','content-result','guard-event-result'].includes(s.factsById[fid]?.kind)))||id==='root:shen-revenge:v12'&&s.story.completed||id==='root:rain-herbalist:v1'&&messages.some(m=>m.evidenceFactIds.some(fid=>fid==='fact:crisis:crisis:rain:su-yelan:result'||fid===s.crisesById['crisis:rain:su-yelan']?.deathFactId));return{id,kind:r.rootKind,activatedTick:r.playerActivationTick,status:r.status==='resolved'&&!learnedResolved?'active':r.status};}),reputation:{portrait:clone(w.portrait),factions:LOCAL_FACTIONS.map(f=>({id:f.id,name:f.name,contact:s.personsById[f.contactId]?.name||f.contact,request:f.request,industry:f.industry,reputation:s.factionsById[f.id].reputation})),persons:clone(w.personRelations)},worldEffects:{factor:loc?.sceneId==='scene:otherworld-outpost'?(w.adaptations?.[MASTER]?.effectFactor||.65):1,reason:loc?.sceneId==='scene:otherworld-outpost'?'当地灵息限制效果，原修为与已学保留':'主世界效果'},activity:w.interaction?{kind:w.interaction.kind,progressTicks:w.interaction.progressTicks||0,durationTicks:w.interaction.durationTicks||null}:null};}
export function srWorldCommand(s,payload={}){if(!payload||typeof payload!=='object'||Array.isArray(payload))throw Error('世界行动参数无效');hydrateSRWorld(s);switch(payload.action){case'geography':idle(s);return startGeographySR(s,payload,worldOpsSR());case'transport':idle(s);return startTransportCapabilitySR(s,payload,worldOpsSR());case'content':idle(s);return startWorldContentSR(s,payload,{stock:worldResourceStockSR,pay:worldResourcePaySR,grant:worldResourceGrantSR});case'exit':return useSceneExitSR(s,payload.exitId,payload);case'engage':return engageWorldSR(s,payload.objectId);case'travel':return travelSR(s,payload.destination,payload);case'return':return returnTravelSR(s,payload);case'cancel':if(!s.srWorld.interaction)throw Error('没有世界活动');if(s.srWorld.interaction.kind==='content')cancelWorldContentSR(s,s.srWorld.interaction);if(['geography','transport-capability'].includes(s.srWorld.interaction.kind))cancelExtendedWorldSR(s,s.srWorld.interaction);s.srWorld.interaction.status='interrupted';s.srWorld.interaction=null;return true;case'move':return moveWorldSR(s,payload.x,payload.y);case'interact':return interactWorldSR(s,payload.objectId,payload.choice);case'investigate':return investigateSR(s,payload.sourceId);case'counterDivination':return counterDivinationSR(s);case'divine':return divinationSR(s,payload.personId,payload.anchorFactId);case'share':return shareClaimSR(s,payload.claimId,payload.recipientId);default:throw Error('未知世界行动');}}
function validateClaimReceiptTicks(s,claim,fail){
 const fields=['receiptOrigin','createdTick','initialRecipientIds','legacyRecipientIds','deliveryFactIds','receivedTickByPersonId'];
 if(claim.receiptFormatVersion===undefined){if(fields.some(field=>Object.hasOwn(claim,field)))fail('消息送达时间');return;}
 const ticks=claim.receivedTickByPersonId,initial=claim.initialRecipientIds,legacy=claim.legacyRecipientIds,factIds=claim.deliveryFactIds;
 const uniqueIds=ids=>Array.isArray(ids)&&new Set(ids).size===ids.length&&ids.every(id=>typeof id==='string');
 if(claim.receiptFormatVersion!==1||!['created','legacy'].includes(claim.receiptOrigin)||!uniqueIds(initial)||!uniqueIds(legacy)||!uniqueIds(factIds)||!ticks||typeof ticks!=='object'||Array.isArray(ticks))fail('消息送达时间');
 if(claim.receiptOrigin==='created'&&(!Number.isSafeInteger(claim.createdTick)||claim.createdTick<claim.issuedTick||claim.createdTick>s.worldTick||legacy.length)||claim.receiptOrigin==='legacy'&&(claim.createdTick!==null||initial.length))fail('消息送达时间');
 if(claim.observedTick>claim.issuedTick)fail('消息送达时间');
 if(new Set(claim.recipients).size!==claim.recipients.length||claim.recipients.some(personId=>!s.personsById[personId]))fail('消息送达时间');
 const known=new Set([...initial,...legacy]),timed=new Set(initial);
 if(known.size!==initial.length+legacy.length)fail('消息送达时间');
 for(const personId of initial)if(ticks[personId]!==claim.createdTick)fail('消息送达时间');
 for(const id of factIds){
  const fact=s.factsById[id];
  if(!fact||fact.id!==id||fact.kind!=='claim-delivery'||fact.claimId!==claim.id||fact.actorId!==MASTER||fact.activityId!==id.slice('fact:claim-delivery:'.length)||!fact.activityId?.startsWith('activity:sr:')||!s.personsById[fact.personId]||!s.scenesById[fact.sceneId]||!Number.isSafeInteger(fact.startedTick)||fact.startedTick<claim.issuedTick||fact.durationTicks!==50||!Number.isSafeInteger(fact.atTick)||fact.atTick<fact.startedTick+fact.durationTicks||fact.atTick>s.worldTick||known.has(fact.personId))fail('消息送达时间');
  known.add(fact.personId);timed.add(fact.personId);
  if(ticks[fact.personId]!==fact.atTick)fail('消息送达时间');
 }
 if(known.size!==claim.recipients.length||claim.recipients.some(personId=>!known.has(personId))||Object.keys(ticks).length!==timed.size||Object.keys(ticks).some(personId=>!timed.has(personId)))fail('消息送达时间');
}

export function validateSRWorld(s){if(!s.srWorld)return true;validateLocalPartyWalkSR(s);if(s.srWorld.interaction?.kind==='share'&&historicalOnlyPerson(s.personsById[s.srWorld.interaction.recipientId]))throw Error('SR世界存档异常：历史记录不可作为进行中传话对象');validateGeographySR(s);validateTransportSR(s);validateWorldContentSR(s);const v=s.srWorld.divinationVeil;if(v&&(v.version!==1||!Number.isSafeInteger(v.revision)||v.revision<0||!['unprepared','active','countered'].includes(v.status)||typeof v.observed!=='boolean'||v.status==='active'&&(!Number.isSafeInteger(v.startedTick)||!Number.isSafeInteger(v.expiresTick)||v.expiresTick-v.startedTick!==1200)||v.personId!==VEIL_TARGET||v.sourceId!==VEIL_SOURCE))throw Error('SR卜算遮息来源或时钟异常');const fail=m=>{throw Error('SR世界存档异常：'+m);},w=s.srWorld;if(w.version!==1||!Number.isSafeInteger(w.lastTick)||w.lastTick>s.worldTick||!Array.isArray(w.knownScenes)||new Set(w.knownScenes).size!==w.knownScenes.length||w.knownScenes.some(id=>!WORLD_SCENES[id]))fail('版本、地点或时序');for(const [id,t]of Object.entries(s.travelsById)){if(!id.startsWith('travel:sr:'))continue;if(t.id!==id||!WORLD_SCENES[t.from]||!WORLD_SCENES[t.destination]||!['waiting','traveling','arrived','blocked','returned'].includes(t.status)||!Number.isSafeInteger(t.durationTicks)||t.durationTicks<1||!Number.isSafeInteger(t.progressTicks)||t.progressTicks<0||t.progressTicks>t.durationTicks||!Array.isArray(t.participantIds)||new Set(t.participantIds).size!==t.participantIds.length||t.participantIds.some(pid=>!s.personsById[pid]))fail('真实旅队');if(t.exitId!==undefined){const exit=LOCAL_SCENE_EXITS.find(item=>item.id===t.exitId);if(!exit||exit.sceneId!==t.from||exit.destination!==(t.returning?t.outboundDestination:t.destination))fail('山道出口与行程不符');}if(t.originPositions&&(typeof t.originPositions!=='object'||Object.keys(t.originPositions).length!==t.participantIds.length||t.participantIds.some(pid=>{const p=t.originPositions[pid];return !p||p.kind!=='local'||p.sceneId!==t.from||!Number.isFinite(p.x)||!Number.isFinite(p.y);})))fail('返程原出发位置');if(t.returning!==undefined&&typeof t.returning!=='boolean')fail('返程状态');if(['traveling','blocked'].includes(t.status)&&!t.waitingAtOrigin&&t.participantIds.some(pid=>s.personsById[pid].location?.travelId!==id))fail('人物旅队位置不一致');}for(const [id,c]of Object.entries(s.claimsById)){if(c.id!==id||typeof c.text!=='string'||!Array.isArray(c.recipients)||!Array.isArray(c.evidenceFactIds)||c.evidenceFactIds.some(fid=>!s.factsById[fid])||!Number.isSafeInteger(c.issuedTick)||c.issuedTick>s.worldTick||!Number.isSafeInteger(c.observedTick)||c.observedTick>s.worldTick)fail('消息来源或时间');validateClaimReceiptTicks(s,c,fail);}for(const [id,f]of Object.entries(s.factsById))if(f.kind==='claim-delivery'&&!s.claimsById[f.claimId]?.deliveryFactIds?.includes(id))fail('消息送达时间');if(w.activeTravelId&&!s.travelsById[w.activeTravelId])fail('旅队引用');for(const p of Object.values(s.personsById)){if(!p.location)continue;const l=p.location;if(l.kind==='local'&&(!WORLD_SCENES[l.sceneId]||!Number.isFinite(l.x)||!Number.isFinite(l.y))||l.kind==='travel'&&!s.travelsById[l.travelId])fail('位置');}return true;}

export const getCurrentWorldSceneId=s=>s.master?.position?.kind==='scene'?s.master.position.sceneId:null;

export function hydrateSRWorld(s){if(!s.srWorld)return s;for(const t of Object.values(s.travelsById||{}))if(t.id?.startsWith('travel:sr:')&&t.returning===undefined&&t.routeName==='沿来路返回'&&t.destination===t.from&&t.routeIds?.length===0&&['traveling','blocked'].includes(t.status))t.returning=true;s.scenesById??={};s.routesById??={};s.locationsById??={};for(const scene of Object.values(WORLD_SCENES))s.scenesById[scene.id]??={...clone(scene),coordinateUnit:'metre',regionId:'region:yunxiu'};for(const r of WORLD_ROUTES)s.routesById[r.id]??={...clone(r),condition:'open',revision:0};delete s.srWorld.routes;Object.defineProperty(s.srWorld,'routes',{configurable:true,get:()=>s.routesById});for(const p of Object.values(s.personsById))if(!historicalOnlyPerson(p))hydrateWorldPositionSR(s,p);ensureValleyEncounterPerson(s);prepareVeilSR(s);initGeographySR(s,(id,name,sceneId,realm)=>makeWorldPerson(s,id,name,sceneId,realm),worldOpsSR());initTransportSR(s,WORLD_ROUTES);initWorldContentSR(s,(id,name,sceneId,realm)=>makeWorldPerson(s,id,name,sceneId,realm));return s;}

export function worldEffectFactorSR(s,p=s.master){return p?.position?.sceneId==='scene:otherworld-outpost'?(s.srWorld.adaptations?.[p.personId]?.effectFactor||.65):1;}

export function avatarObservationPlanSR(s,sceneId,position,objectId){if(!s.srWorld?.knownScenes.includes(sceneId))throw Error('化身不能观察未知地区');const scene=WORLD_SCENES[sceneId],o=scene?.objects.find(o=>o.id===objectId);if(!o||o.kind==='person'||!Number.isFinite(position?.x)||!Number.isFinite(position?.y))throw Error('需要实际公开可查验物件');const candidates=[{x:o.x-o.width/2-.7,y:o.y},{x:o.x+o.width/2+.7,y:o.y},{x:o.x,y:o.y-o.height/2-.7},{x:o.x,y:o.y+o.height/2+.7}].map(target=>({target,path:localPath(scene,position,target)})).filter(c=>c.path);if(!candidates.length)throw Error('物件没有实际可达查验位置');candidates.sort((a,b)=>a.path.length-b.path.length);return {path:candidates[0].path,target:candidates[0].target,object:{id:o.id,name:o.name,x:o.x,y:o.y,kind:o.kind}};}
export {worldContentDiagnosticsSR};

/** Read-only local terrain sweep, sharing the same inflated objects as localPath. */
export function personLocalSegmentClearSR(s,personId,from,to){
 const loc=s.personsById[personId]?.location,scene=WORLD_SCENES[loc?.sceneId];
 if(loc?.kind!=='local'||!scene||loc.sceneId===HOME)return false;
 const count=Math.max(1,Math.ceil(Math.hypot(to.x-from.x,to.y-from.y)/.05));
 for(let i=0;i<=count;i++)if(blockedPoint(scene,{x:from.x+(to.x-from.x)*i/count,y:from.y+(to.y-from.y)*i/count}))return false;
 return true;
}

/** Shared local terrain path for an already placed world participant. */
export function personLocalPathSR(s,personId,target){
 const p=s.personsById[personId],loc=p?.location,scene=WORLD_SCENES[loc?.sceneId];
 if(loc?.kind!=='local'||!scene||loc.sceneId===HOME||!Number.isFinite(target?.x)||!Number.isFinite(target?.y))return null;
 return localPath(scene,loc,target);
}

function worldOpsSR(){return {record:recordFactSR,publish:publishFactSR,stock:worldResourceStockSR,here:objectHere,discover:discoverSceneSR,activate:activateRootSR,pay:worldResourcePaySR,grant:worldResourceGrantSR,fits:(s,cost,reward)=>!grantIssueSR(s,reward,cost)};}

function cancelExtendedWorldSR(s,a){if(a.cancelled)return;const source=s.stockpilesById[a.sourceStockpileId],bank=s.stockpilesById[a.settlementStockpileId],ratio=Math.min(1,a.progressTicks/a.durationTicks),refund={};for(const[k,v]of Object.entries(a.cost)){bank.resources[k]+=v*ratio;refund[k]=v*(1-ratio);}if(Object.values(source.resources).reduce((n,v)=>n+v,0)+Object.values(refund).reduce((n,v)=>n+v,0)<=source.capacity)for(const[k,v]of Object.entries(refund))source.resources[k]+=v;else{const id=`stockpile:cancelled:${a.id}`,l=s.master.location;s.stockpilesById[id]={id,ownerId:MASTER,custodianId:MASTER,access:'private',capacity:100,position:{sceneId:l.sceneId,x:l.x,y:l.y},resources:{...zero(),...refund}};}a.cancelled=true;recordFactSR(s,`fact:cancel:${a.id}`,{kind:'world-cancellation',actorId:MASTER,refund,consumedFraction:ratio,text:'实际活动取消，未工作材料退原源或落在本人脚点；已用投入保留事实'});}
