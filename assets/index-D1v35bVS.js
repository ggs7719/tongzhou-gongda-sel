(function(){const t=document.createElement("link").relList;if(t&&t.supports&&t.supports("modulepreload"))return;for(const a of document.querySelectorAll('link[rel="modulepreload"]'))i(a);new MutationObserver(a=>{for(const o of a)if(o.type==="childList")for(const l of o.addedNodes)l.tagName==="LINK"&&l.rel==="modulepreload"&&i(l)}).observe(document,{childList:!0,subtree:!0});function s(a){const o={};return a.integrity&&(o.integrity=a.integrity),a.referrerPolicy&&(o.referrerPolicy=a.referrerPolicy),a.crossOrigin==="use-credentials"?o.credentials="include":a.crossOrigin==="anonymous"?o.credentials="omit":o.credentials="same-origin",o}function i(a){if(a.ep)return;a.ep=!0;const o=s(a);fetch(a.href,o)}})();const c={BOSS_MAX_HP:70,TEAM_MAX_STABILITY:60,QUESTIONS_PER_GAME:10,DIFFICULTY_DAMAGE:{1:10,2:14,3:18},DIFFICULTY_LABELS:{1:"簡單",2:"中等",3:"困難"},DEFAULT_DIFFICULTY_DISTRIBUTION:{1:3,2:4,3:3},ANSWER_TIME_LIMIT_SEC:20,TIMER_WARNING_SEC:5,SPEED_BONUS:[{maxElapsedSec:5,points:2},{maxElapsedSec:10,points:1}],ENERGY_MAX:3,ENERGY_GAIN_ON_CORRECT:1,ENERGY_HINT_COST:2,RESCUE_CARDS_TOTAL:2,RESCUE_DAMAGE_MULTIPLIER:.5,RESCUE_POINTS:4,COUNTERATTACK_DAMAGE:10,BOSS_SKILL_QUESTIONS:[3,6,9],BOSS_SKILL_EXTRA_DAMAGE:6,BOSS_SKILLS:{3:{name:"情緒風暴",desc:"情緒波動加劇，額外扣減 6 點團隊穩定度！"},6:{name:"衝突升溫",desc:"緊張氣氛升高，額外扣減 6 點團隊穩定度！"},9:{name:"壓力累積",desc:"臨界壓力來襲，額外扣減 6 點團隊穩定度！"}},COOP_SPLITS:{team:{id:"team",name:"齊心協力",subtitle:"團隊攻擊",damageMultiplier:1,selfPoints:3,stabilityDelta:0,allyPoints:0,summary:"傷害 ×1.0｜自己 +3 分"},support:{id:"support",name:"彼此扶持",subtitle:"支援隊友",damageMultiplier:.85,selfPoints:4,stabilityDelta:6,allyPoints:2,summary:"傷害 ×0.85｜穩定度 +6｜自己 +4 分｜隊友 +2 分"},solo:{id:"solo",name:"獨享果實",subtitle:"獨享分潤",damageMultiplier:.7,selfPoints:9,stabilityDelta:0,allyPoints:0,summary:"傷害 ×0.7｜自己 +9 分"}},AI_BASE_ACCURACY:{1:.8,2:.65,3:.5},AI_PERSONALITIES:{team:{id:"team",label:"團隊型",desc:"優先選擇齊心協力，穩步安撫守護獸",accuracyOffset:.02,splitWeights:{team:.72,support:.23,solo:.05},energyUseProb:.35},support:{id:"support",label:"支援型",desc:"擅長彼此扶持，替隊友補穩定度與分數",accuracyOffset:0,splitWeights:{team:.23,support:.72,solo:.05},energyUseProb:.4},solo:{id:"solo",label:"衝分型",desc:"偏好獨享果實，全力角逐共學之星 MVP",accuracyOffset:.03,splitWeights:{team:.12,support:.06,solo:.82},energyUseProb:.5}},AI_THINK_MIN_MS:1e3,AI_THINK_MAX_MS:2800,AI_SPLIT_DELAY_MS:900,PLAYER_COLORS:[{id:"mint",name:"薄荷青",hex:"#14b8a6"},{id:"coral",name:"珊瑚粉",hex:"#f472b6"},{id:"amber",name:"暖陽黃",hex:"#f59e0b"},{id:"lavender",name:"薰衣紫",hex:"#8b5cf6"},{id:"sky",name:"晴空藍",hex:"#38bdf8"},{id:"sage",name:"鼠尾草",hex:"#4ade80"}],PLAYER_AVATARS:[{id:"leaf",label:"葉子"},{id:"tea",label:"茶杯"},{id:"book",label:"書本"},{id:"music",label:"音符"},{id:"brush",label:"畫筆"},{id:"taichi",label:"太極"},{id:"dice",label:"骰子"},{id:"backpack",label:"背包"}],GAME_MODES:{semi_coop:{id:"semi_coop",name:"A 半合作共好分潤",enabled:!0,enableSplit:!0,enablePersonalScore:!0,enableMVP:!0,enableRescue:!0},coop:{id:"coop",name:"B 純合作打王（預計）",enabled:!1,enableSplit:!1,enablePersonalScore:!1,enableMVP:!1,enableRescue:!0},versus:{id:"versus",name:"C 純競爭搶答（預計）",enabled:!1,enableSplit:!1,enablePersonalScore:!0,enableMVP:!0,enableRescue:!1}}},ne="tongzhou_custom_packs_v1";function R(e,{isDemo:t=!1,idOverride:s=null}={}){const i=s||e.pack_id||`pack-${Date.now()}`,a=(e.name||e.pack_name||"未命名題庫").trim(),o=String(e.version||"1.0"),l=(e.questions||[]).map(r=>({id:String(r.id||"").trim(),category:String(r.category||"").trim(),type:r.type==="choice4"?"choice":String(r.type||"choice").trim(),difficulty:Number(r.difficulty),question:String(r.question||"").trim(),options:Array.isArray(r.options)?r.options.map(u=>String(u).trim()):[],correct_index:Number(r.correct_index),explanation:String(r.explanation||"").trim(),source:String(r.source||"").trim(),image_url:String(r.image_url||"").trim(),tags:Array.isArray(r.tags)?r.tags:[]}));return{pack_id:i,name:a,version:o,isDemo:t,questions:l}}function ge(e){const t=e.replace(/^\uFEFF/,""),s=[];let i=[],a="",o=!1;for(let l=0;l<t.length;l+=1){const r=t[l],u=t[l+1];o?r==='"'&&u==='"'?(a+='"',l+=1):r==='"'?o=!1:a+=r:r==='"'?o=!0:r===","?(i.push(a),a=""):r==="\r"&&u===`
`?(i.push(a),s.push(i),i=[],a="",l+=1):r===`
`||r==="\r"?(i.push(a),s.push(i),i=[],a=""):a+=r}return(a.length>0||i.length>0)&&(i.push(a),s.push(i)),s.filter(l=>l.some(r=>r.trim()!==""))}function be(e,t="自訂匯入題庫"){const s=ge(e);if(s.length<2)return{ok:!1,errors:["CSV 檔案沒有資料列（至少需含標題列與 10 題）。"],pack:null};const i=s[0].map(p=>p.trim().toLowerCase()),o=["id","category","type","difficulty","question","option_a","option_b","option_c","option_d","correct"].filter(p=>!i.includes(p));if(o.length>0)return{ok:!1,errors:[`標題列缺少必要欄位：${o.join(", ")}`],pack:null};const l=p=>i.indexOf(p),r=[],u=[],d=new Set;for(let p=1;p<s.length;p+=1){const g=s[p],$=p+1,b=I=>{const E=l(I);return E>=0&&E<g.length?g[E].trim():""},S=b("id"),K=b("category"),D=b("type"),w=D==="choice4"?"choice":D,X=b("difficulty"),M=Number(X),J=b("question"),B=b("option_a"),U=b("option_b"),Z=b("option_c"),ee=b("option_d"),ue=b("correct").toUpperCase(),pe=b("explanation"),fe=b("source"),me=b("image_url"),te=b("tags"),x=`第 ${$} 列${S?`（${S}）`:""}`;S?d.has(S)&&r.push(`${x}：id「${S}」重複`):r.push(`${x}：缺少 id`),d.add(S),K||r.push(`${x}：缺少 category（分類）`),J||r.push(`${x}：缺少 question（題目）`),["choice","true_false","image_choice"].includes(w)||r.push(`${x}：type「${D}」不合法（僅支援 choice / choice4 / true_false / image_choice）`),(!Number.isInteger(M)||M<1||M>3)&&r.push(`${x}：difficulty「${X}」必須為 1、2 或 3`);let k=[];if(w==="true_false"?!B||!U?r.push(`${x}：是非題必須填寫 option_a 與 option_b`):Z||ee?r.push(`${x}：是非題不可填寫 option_c 或 option_d`):k=[B,U]:(k=[B,U,Z,ee],k.some(I=>!I)&&r.push(`${x}：四選一題型必須填滿 option_a 至 option_d`)),k.length>0&&k.every(Boolean)){const I=k.map(E=>E.toLowerCase());new Set(I).size!==I.length&&r.push(`${x}：選項內容有重複`)}const j={A:0,B:1,C:2,D:3,1:0,2:1,3:2,4:3}[ue];(j===void 0||j>(w==="true_false"?1:3))&&r.push(`${x}：correct「${b("correct")}」超出範圍（${w==="true_false"?"僅支援 A/B 或 1/2":"僅支援 A-D 或 1-4"}）`),u.push({id:S,category:K,type:w,difficulty:M,question:J,options:k,correct_index:j??0,explanation:pe,source:fe,image_url:me,tags:te?te.split(/[;,|]/).map(I=>I.trim()).filter(Boolean):[]})}return u.length<c.QUESTIONS_PER_GAME&&r.push(`題庫總題數為 ${u.length} 題，少於開局所需的 ${c.QUESTIONS_PER_GAME} 題。`),r.length>0?{ok:!1,errors:r,pack:null}:{ok:!0,errors:[],pack:R({pack_id:`custom-${Date.now()}`,name:t.trim()||"自訂匯入題庫",version:"1.0",questions:u},{isDemo:!1})}}function ye(e,t=[]){const s=[...new Set(e.questions.map(o=>o.category))],i=t.length>0?e.questions.filter(o=>t.includes(o.category)):e.questions,a={1:0,2:0,3:0};for(const o of i)a[o.difficulty]!==void 0&&(a[o.difficulty]+=1);return{categories:s,totalInPool:i.length,byDifficulty:a}}function Y(e,t=Math.random){const s=[...e];for(let i=s.length-1;i>0;i-=1){const a=Math.floor(t()*(i+1));[s[i],s[a]]=[s[a],s[i]]}return s}function he(e,t=Math.random){if(e.type==="true_false")return{...e,options:[...e.options]};const s=e.options.map((a,o)=>({text:a,isCorrect:o===e.correct_index})),i=Y(s,t);return{...e,options:i.map(a=>a.text),correct_index:i.findIndex(a=>a.isCorrect)}}function xe(e,{categories:t=[],distribution:s=c.DEFAULT_DIFFICULTY_DISTRIBUTION,rng:i=Math.random}={}){const a=t.length>0?e.questions.filter(d=>t.includes(d.category)):e.questions,o={1:a.filter(d=>d.difficulty===1),2:a.filter(d=>d.difficulty===2),3:a.filter(d=>d.difficulty===3)},l={};for(const d of[1,2,3]){const p=Number(s[d]||0);o[d].length<p&&(l[d]=p-o[d].length)}if(Object.keys(l).length>0)return{ok:!1,error:`篩選後題數不足（${Object.entries(l).map(([p,g])=>`${c.DIFFICULTY_LABELS[p]}缺 ${g} 題`).join("、")}），請調整分類或難度配比。`,missing:l,questions:[]};const r=[];for(const d of[1,2,3]){const p=Number(s[d]||0),g=Y(o[d],i).slice(0,p);r.push(...g)}const u=Y(r,i).map(d=>he(d,i));return{ok:!0,error:null,missing:{},questions:u}}function ve(e=typeof localStorage<"u"?localStorage:null){if(!e)return[];try{const t=e.getItem(ne);if(!t)return[];const s=JSON.parse(t);return Array.isArray(s)?s.map(i=>R(i,{isDemo:!1})):[]}catch{return[]}}function G(e,t=typeof localStorage<"u"?localStorage:null){t&&t.setItem(ne,JSON.stringify(e.filter(s=>!s.isDemo)))}function Se({players:e,questions:t,packName:s,modeId:i="semi_coop",bossMaxHp:a=c.BOSS_MAX_HP,teamMaxStability:o=c.TEAM_MAX_STABILITY,rng:l=Math.random}){if(!e||e.length<2||e.length>4)throw new Error("玩家人數必須為 2 至 4 人");if(!e.some(p=>!p.isAI))throw new Error("至少需要 1 位真人玩家");if(!t||t.length===0)throw new Error("題目不可為空");const r=c.GAME_MODES[i]||c.GAME_MODES.semi_coop,u=Math.floor(l()*e.length),d=e.map((p,g)=>({id:p.id||`p-${g+1}`,name:(p.name||`玩家 ${g+1}`).trim(),isAI:!!p.isAI,aiPersonality:p.aiPersonality||"team",color:p.color||c.PLAYER_COLORS[g%c.PLAYER_COLORS.length].hex,avatar:p.avatar||c.PLAYER_AVATARS[g%c.PLAYER_AVATARS.length].id,score:0,energy:0,turnsPlayed:0,correctCount:0,rescueSuccessCount:0,rescueAttemptCount:0,splitCounts:{team:0,support:0,solo:0},categoryStats:{},isMvp:!1}));return{modeId:r.id,mode:r,packName:s||"未命名題庫",startedAt:new Date().toISOString(),players:d,questions:t,totalQuestions:t.length,currentQuestionIndex:0,startPlayerIndex:u,currentPlayerIndex:u,bossHp:a,bossMaxHp:a,teamStability:o,teamMaxStability:o,rescueCardsRemaining:c.RESCUE_CARDS_TOTAL,phase:"question",outcome:null,turnState:ie(t[0],u),history:[]}}function ie(e,t){return{questionId:e.id,mainPlayerIndex:t,eliminatedIndices:[],hintUsed:!1,answeredIndex:null,isCorrect:null,elapsedSec:0,speedBonus:0,splitChoice:null,supportTargetId:null,rescueOffered:!1,rescuerIndex:null,rescueSuccess:null,damageDealt:0,stabilityDelta:0,triggeredSkill:null}}function v(e){return e.questions[e.currentQuestionIndex]||null}function A(e){return e.players[e.currentPlayerIndex]||null}function W(e){const t=(e.currentPlayerIndex+1)%e.players.length;return{player:e.players[t],index:t}}function ae(e,t,s){e.categoryStats[t]||(e.categoryStats[t]={total:0,correct:0}),e.categoryStats[t].total+=1,s&&(e.categoryStats[t].correct+=1)}function oe(e,t=Math.random){if(e.phase!=="question")return{ok:!1,reason:"非作答階段不可使用能量"};const s=v(e),i=A(e);if(s.type==="true_false")return{ok:!1,reason:"是非題不可使用覺察能量"};if(e.turnState.hintUsed)return{ok:!1,reason:"本題已使用過覺察能量"};if(i.energy<c.ENERGY_HINT_COST)return{ok:!1,reason:"覺察能量不足（需 2 點）"};const a=s.options.map((l,r)=>r).filter(l=>l!==s.correct_index&&!e.turnState.eliminatedIndices.includes(l));if(a.length===0)return{ok:!1,reason:"沒有可刪除的錯誤選項"};const o=a[Math.floor(t()*a.length)];return i.energy-=c.ENERGY_HINT_COST,e.turnState.eliminatedIndices.push(o),e.turnState.hintUsed=!0,{ok:!0,eliminatedIndex:o}}function _e(e){for(const t of c.SPEED_BONUS)if(e<=t.maxElapsedSec)return t.points;return 0}function Ie(e,t,s=0){if(e.phase!=="question")throw new Error("目前不是作答階段");const i=v(e),a=A(e),o=t==null,l=!o&&t===i.correct_index;if(a.turnsPlayed+=1,ae(a,i.category,l),e.turnState.answeredIndex=o?null:t,e.turnState.isCorrect=l,e.turnState.elapsedSec=s,l){a.correctCount+=1,a.energy=Math.min(c.ENERGY_MAX,a.energy+c.ENERGY_GAIN_ON_CORRECT);const r=e.mode.enablePersonalScore?_e(s):0;if(e.turnState.speedBonus=r,a.score+=r,e.mode.enableSplit)e.phase="coop_split";else{const u=c.DIFFICULTY_DAMAGE[i.difficulty]||10;e.bossHp=Math.max(0,e.bossHp-u),e.turnState.damageDealt=u,e.phase="explanation",C(e)}return e}return!o&&!e.turnState.eliminatedIndices.includes(t)&&e.turnState.eliminatedIndices.push(t),e.mode.enableRescue&&e.rescueCardsRemaining>0?(e.turnState.rescueOffered=!0,e.phase="rescue_prompt",e):(V(e),e.phase="explanation",C(e),e)}function Ae(e,t,s=null){if(e.phase!=="coop_split")throw new Error("目前不是共好分潤選擇階段");const i=c.COOP_SPLITS[t];if(!i)throw new Error(`未知的分潤選項：${t}`);const a=v(e),o=A(e),l=c.DIFFICULTY_DAMAGE[a.difficulty]||10,r=Math.round(l*i.damageMultiplier);if(e.bossHp=Math.max(0,e.bossHp-r),e.turnState.damageDealt=r,e.turnState.splitChoice=t,e.mode.enablePersonalScore&&(o.score+=i.selfPoints),o.splitCounts[t]+=1,t==="support"){const u=e.players.filter(g=>g.id!==o.id);let d=u.find(g=>g.id===s);if(!d&&u.length===1&&(d=u[0]),!d)throw new Error("支援隊友必須指定一位其他隊友");const p=e.teamStability;e.teamStability=Math.min(e.teamMaxStability,e.teamStability+i.stabilityDelta),e.turnState.stabilityDelta=e.teamStability-p,e.turnState.supportTargetId=d.id,e.mode.enablePersonalScore&&(d.score+=i.allyPoints)}return e.phase="explanation",C(e),e}function ke(e,t=null){if(e.phase!=="rescue_prompt")throw new Error("目前不是救援階段");const s=v(e),{player:i,index:a}=W(e);if(e.turnState.rescuerIndex=a,t==null)return e.turnState.rescueSuccess=!1,V(e),e.phase="explanation",C(e),e;e.rescueCardsRemaining=Math.max(0,e.rescueCardsRemaining-1),i.rescueAttemptCount+=1;const o=t===s.correct_index;if(ae(i,s.category,o),e.turnState.rescueSuccess=o,o){const l=c.DIFFICULTY_DAMAGE[s.difficulty]||10,r=Math.round(l*c.RESCUE_DAMAGE_MULTIPLIER);e.bossHp=Math.max(0,e.bossHp-r),e.turnState.damageDealt=r,i.rescueSuccessCount+=1,e.mode.enablePersonalScore&&(i.score+=c.RESCUE_POINTS)}else V(e);return e.phase="explanation",C(e),e}function V(e){const t=e.currentQuestionIndex+1;let s=c.COUNTERATTACK_DAMAGE;c.BOSS_SKILL_QUESTIONS.includes(t)&&(s+=c.BOSS_SKILL_EXTRA_DAMAGE,e.turnState.triggeredSkill=c.BOSS_SKILLS[t]||null),e.teamStability=Math.max(0,e.teamStability-s),e.turnState.stabilityDelta=-s}function C(e){e.bossHp<=0?F(e,"win"):e.teamStability<=0&&F(e,"lose_stability")}function $e(e){return e.outcome?(e.phase="finished",e):(e.history.push({...e.turnState}),e.currentQuestionIndex>=e.totalQuestions-1?(F(e,e.bossHp<=0?"win":"lose_timeout"),e.phase="finished",e):(e.currentQuestionIndex+=1,e.currentPlayerIndex=(e.startPlayerIndex+e.currentQuestionIndex)%e.players.length,e.turnState=ie(v(e),e.currentPlayerIndex),e.phase="question",e))}function we(e){return e.outcome?(e.history.push({...e.turnState}),e.phase="finished",e):$e(e)}function F(e,t){if(e.outcome=t,t==="win"&&e.mode.enableMVP){const s=Math.max(...e.players.map(i=>i.score));for(const i of e.players)i.isMvp=i.score===s}else for(const s of e.players)s.isMvp=!1}function Ee(e){const t=[...e.players].sort((o,l)=>l.score!==o.score?l.score-o.score:l.correctCount-o.correctCount),s=Math.max(...e.players.map(o=>o.splitCounts.solo)),i=Math.max(...e.players.map(o=>o.splitCounts.support+o.splitCounts.team)),a=Math.max(...e.players.map(o=>o.rescueSuccessCount));return{outcome:e.outcome,isWin:e.outcome==="win",rankedPlayers:t,mvps:e.players.filter(o=>o.isMvp),badges:{soloKingIds:s>0?e.players.filter(o=>o.splitCounts.solo===s).map(o=>o.id):[],bestTeammateIds:i>0?e.players.filter(o=>o.splitCounts.support+o.splitCounts.team===i).map(o=>o.id):[],rescueKingIds:a>0?e.players.filter(o=>o.rescueSuccessCount===a).map(o=>o.id):[]}}}function Ce(e=Math.random){const t=c.AI_THINK_MIN_MS,s=c.AI_THINK_MAX_MS;return Math.floor(t+e()*(s-t))}function Te(e,t,s,i=Math.random){if(t.type==="true_false"||s.turnState.hintUsed||e.energy<c.ENERGY_HINT_COST)return!1;const a=c.AI_PERSONALITIES[e.aiPersonality]||c.AI_PERSONALITIES.team,o=t.difficulty===3?1.3:t.difficulty===2?1:.6;return i()<a.energyUseProb*o}function re(e,t,s=[],i=Math.random){const a=c.AI_PERSONALITIES[e.aiPersonality]||c.AI_PERSONALITIES.team,o=c.AI_BASE_ACCURACY[t.difficulty]||.65,l=Math.min(.95,Math.max(.15,o+a.accuracyOffset)),r=i()<l;let u=t.correct_index;if(!r){const p=t.options.map((g,$)=>$).filter(g=>g!==t.correct_index&&!s.includes(g));p.length>0&&(u=p[Math.floor(i()*p.length)])}const d=Math.round((1.5+i()*6.5)*10)/10;return{optionIndex:u,elapsedSec:d}}function Pe(e,t,s,i,a=Math.random){const l={...(c.AI_PERSONALITIES[e.aiPersonality]||c.AI_PERSONALITIES.team).splitWeights};s<=25&&e.aiPersonality!=="solo"&&(l.support+=.25),s>=i&&(l.team+=l.support*.8,l.support*=.2);const r=l.team+l.support+l.solo,u=a()*r;let d="team";u<l.team?d="team":u<l.team+l.support?d="support":d="solo";let p=null;if(d==="support"){const g=t.filter($=>$.id!==e.id);g.length>0?p=[...g].sort((b,S)=>b.score-S.score)[0].id:d="team"}return{splitId:d,supportTargetId:p}}function Me(e,t,s=[],i=Math.random){const a=e.aiPersonality==="solo"?.35:.1;if(i()<a)return null;const{optionIndex:o}=re(e,t,s,i);return o}function Re(e){const t=String(e??"");return/[",\r\n]/.test(t)?`"${t.replace(/"/g,'""')}"`:t}function Le(e){const t=[...new Set(e.questions.map(r=>r.category))],s=e.outcome==="win"?"獲勝（已穩住守護獸）":e.outcome==="lose_stability"?"落敗（團隊穩定度歸零）":"落敗（10題未穩住守護獸）",i=new Date(e.startedAt||Date.now()).toLocaleString("zh-TW",{year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit"}),a=["玩家","類型","個人總分","主答題數","答對數",...t.map(r=>`${r}_答對率`),"共好_齊心協力次數","共好_彼此扶持次數","共好_獨享果實次數","救援成功次數","是否MVP","團隊勝敗","題庫包名稱","日期"],o=e.players.map(r=>{const u=t.map(d=>{const p=r.categoryStats[d];return!p||p.total===0?"—":`${Math.round(p.correct/p.total*100)}% (${p.correct}/${p.total})`});return[r.name,r.isAI?"AI":"真人",r.score,r.turnsPlayed,r.correctCount,...u,r.splitCounts.team,r.splitCounts.support,r.splitCounts.solo,r.rescueSuccessCount,r.isMvp?"是":"否",s,e.packName,i]});return`\uFEFF${[a,...o].map(r=>r.map(Re).join(",")).join(`\r
`)}`}function Oe(e){const t=Le(e),s=new Blob([t],{type:"text/csv;charset=utf-8;"}),i=URL.createObjectURL(s),a=document.createElement("a"),o=new Date().toISOString().slice(0,10);a.href=i,a.download=`同舟共答_結算報表_${o}.csv`,document.body.appendChild(a),a.click(),document.body.removeChild(a),URL.revokeObjectURL(i)}const se="tongzhou_audio_prefs_v1";class Ne{constructor(){this.ctx=null,this.muted=!1,this.bgmEnabled=!1,this.bgmTimer=null,this.loadPrefs()}loadPrefs(){try{const t=localStorage.getItem(se);if(t){const s=JSON.parse(t);this.muted=!!s.muted,this.bgmEnabled=!1}}catch{}}savePrefs(){try{localStorage.setItem(se,JSON.stringify({muted:this.muted}))}catch{}}ensureContext(){if(this.muted||typeof window>"u")return null;if(!this.ctx){const t=window.AudioContext||window.webkitAudioContext;t&&(this.ctx=new t)}return this.ctx&&this.ctx.state==="suspended"&&this.ctx.resume().catch(()=>{}),this.ctx}playTone(t,s=.14,i="sine",a=.12,o=0){const l=this.ensureContext();if(!l)return;const r=l.currentTime+o,u=l.createOscillator(),d=l.createGain();u.type=i,u.frequency.setValueAtTime(t,r),d.gain.setValueAtTime(.001,r),d.gain.exponentialRampToValueAtTime(a,r+.015),d.gain.exponentialRampToValueAtTime(.001,r+s),u.connect(d),d.connect(l.destination),u.start(r),u.stop(r+s+.02)}playCorrect(){this.playTone(587.33,.12,"triangle",.14,0),this.playTone(880,.2,"triangle",.14,.09)}playWrong(){this.playTone(293.66,.16,"sine",.12,0),this.playTone(220,.24,"sine",.12,.12)}playSplit(){this.playTone(523.25,.1,"sine",.12,0),this.playTone(659.25,.16,"sine",.12,.08)}playRescue(){this.playTone(523.25,.1,"triangle",.13,0),this.playTone(659.25,.1,"triangle",.13,.08),this.playTone(783.99,.2,"triangle",.14,.16)}playSkill(){this.playTone(196,.22,"sawtooth",.07,0),this.playTone(174.61,.28,"sawtooth",.07,.14)}playWin(){[523.25,659.25,783.99,1046.5].forEach((t,s)=>{this.playTone(t,.24,"triangle",.14,s*.1)})}playLose(){[392,349.23,329.63,261.63].forEach((t,s)=>{this.playTone(t,.24,"sine",.11,s*.13)})}toggleMute(){return this.muted=!this.muted,this.muted&&this.stopBgm(),this.savePrefs(),this.muted}toggleBgm(){return this.bgmEnabled=!this.bgmEnabled,this.bgmEnabled&&!this.muted?this.startBgm():this.stopBgm(),this.bgmEnabled}startBgm(){this.stopBgm();const t=[261.63,329.63,392,329.63,293.66,349.23,392,329.63];let s=0;this.bgmTimer=setInterval(()=>{!this.bgmEnabled||this.muted||(this.playTone(t[s%t.length],.45,"sine",.035,0),s+=1)},650)}stopBgm(){this.bgmTimer&&(clearInterval(this.bgmTimer),this.bgmTimer=null)}}const h=new Ne,L={leaf:'<svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M10 29C10 17 18 10 30 10C30 22 23 30 11 30" fill="#ffffff" fill-opacity="0.92"/><path d="M10 30C15 24 21 18 28 13" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg>',tea:'<svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="10" y="16" width="16" height="12" rx="4" fill="#ffffff" fill-opacity="0.92"/><path d="M26 18H29C30.6 18 32 19.3 32 21C32 22.7 30.6 24 29 24H26" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round"/><path d="M15 11C15 13 17 13 17 15M20 11C20 13 22 13 22 15" stroke="#ffffff" stroke-width="2" stroke-linecap="round"/></svg>',book:'<svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M9 12C13 10 17 11 20 13C23 11 27 10 31 12V28C27 26 23 27 20 29C17 27 13 26 9 28V12Z" fill="#ffffff" fill-opacity="0.92"/><path d="M20 13V29" stroke="currentColor" stroke-width="2"/></svg>',music:'<svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="14" cy="27" r="4" fill="#ffffff"/><circle cx="26" cy="24" r="4" fill="#ffffff"/><path d="M18 27V13L30 10V24" stroke="#ffffff" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',brush:'<svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M27 10L30 13L18 25L15 22L27 10Z" fill="#ffffff"/><path d="M14 23C11 24 10 28 10 30C13 30 16 29 17 26" fill="#ffffff" fill-opacity="0.9"/></svg>',taichi:'<svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="20" cy="20" r="11" stroke="#ffffff" stroke-width="2.5"/><path d="M20 9A5.5 5.5 0 0 1 20 20A5.5 5.5 0 0 0 20 31A11 11 0 0 1 20 9Z" fill="#ffffff"/><circle cx="20" cy="14.5" r="1.8" fill="currentColor"/><circle cx="20" cy="25.5" r="1.8" fill="#ffffff"/></svg>',dice:'<svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="10" y="10" width="20" height="20" rx="5" fill="#ffffff" fill-opacity="0.92"/><circle cx="16" cy="16" r="2" fill="currentColor"/><circle cx="24" cy="16" r="2" fill="currentColor"/><circle cx="20" cy="20" r="2" fill="currentColor"/><circle cx="16" cy="24" r="2" fill="currentColor"/><circle cx="24" cy="24" r="2" fill="currentColor"/></svg>',backpack:'<svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="11" y="13" width="18" height="17" rx="5" fill="#ffffff" fill-opacity="0.92"/><path d="M16 13V11C16 9.9 17 9 18 9H22C23 9 24 9.9 24 11V13" stroke="#ffffff" stroke-width="2.4"/><rect x="15" y="20" width="10" height="6" rx="2" fill="currentColor" fill-opacity="0.25"/></svg>'},De={team:'<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="24" cy="24" r="22" fill="#ccfbf1"/><path d="M15 29C15 20 21 15 32 15C32 25 26 31 16 31" fill="#14b8a6"/><path d="M16 31C21 26 25 22 30 18" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round"/></svg>',support:'<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="24" cy="24" r="22" fill="#fce7f3"/><path d="M24 34C24 34 14 27.5 14 20.5C14 17.5 16.5 15 19.5 15C21.4 15 23.1 16 24 17.5C24.9 16 26.6 15 28.5 15C31.5 15 34 17.5 34 20.5C34 27.5 24 34 24 34Z" fill="#ec4899"/></svg>',solo:'<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="24" cy="24" r="22" fill="#fef3c7"/><circle cx="24" cy="26" r="9" fill="#f59e0b"/><path d="M24 17C24 14 26 12 29 12" stroke="#10b981" stroke-width="3" stroke-linecap="round"/></svg>'},Be='<svg viewBox="0 0 240 140" fill="none" xmlns="http://www.w3.org/2000/svg"><rect width="240" height="140" rx="16" fill="#ecfdf5"/><circle cx="120" cy="62" r="28" fill="#a7f3d0"/><path d="M113 56C113 51.8 116.5 49 120 49C123.5 49 127 51.8 127 56C127 59.5 123 61 121 63V66" stroke="#065f46" stroke-width="3.5" stroke-linecap="round"/><circle cx="121" cy="74" r="2.2" fill="#065f46"/><text x="120" y="114" text-anchor="middle" fill="#047857" font-size="13" font-family="sans-serif">圖片暫時無法載入（仍可作答）</text></svg>',le="tongzhou_prefs_v1",O=document.getElementById("app"),Ue=[{id:"p1",name:"玩家 1",isAI:!1,aiPersonality:"team",color:"#14b8a6",avatar:"leaf"},{id:"p2",name:"小綠 AI",isAI:!0,aiPersonality:"team",color:"#f472b6",avatar:"tea"},{id:"p3",name:"暖暖 AI",isAI:!0,aiPersonality:"support",color:"#f59e0b",avatar:"book"}],n={screen:"menu",versionText:"",demoPacks:[],customPacks:ve(),prefs:je(),gameState:null,timerId:null,aiTimerId:null,remainingSec:c.ANSWER_TIME_LIMIT_SEC,guardianAnim:"float",tutorialStep:0,setupError:"",modal:null,bankErrors:[],bankSuccess:"",supportSelectPending:!1};function je(){const e={players:Ue,selectedPackId:"sel-assessment-demo",selectedCategories:[],distribution:{...c.DEFAULT_DIFFICULTY_DISTRIBUTION},bossMaxHp:c.BOSS_MAX_HP,largeText:!1,reducedMotion:!1,tutorialSeen:!1};try{const t=localStorage.getItem(le);return t?{...e,...JSON.parse(t)}:e}catch{return e}}function y(){try{localStorage.setItem(le,JSON.stringify(n.prefs))}catch{}}function H(){document.documentElement.classList.toggle("large-text",!!n.prefs.largeText),document.documentElement.classList.toggle("reduced-motion",!!n.prefs.reducedMotion)}function N(){return[...n.demoPacks,...n.customPacks]}function ce(){const e=N();return e.find(t=>t.pack_id===n.prefs.selectedPackId)||e[0]||null}function m(e){return String(e??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}function _(){n.timerId&&(clearInterval(n.timerId),n.timerId=null),n.aiTimerId&&(clearTimeout(n.aiTimerId),n.aiTimerId=null)}async function Ye(){H();try{const[e,t,s]=await Promise.allSettled([fetch("./version.json",{cache:"no-store"}),fetch("./packs/sel_assessment.json"),fetch("./packs/taiwan_knowledge.json")]);if(e.status==="fulfilled"&&e.value.ok){const a=await e.value.json();n.versionText=a.version||""}const i=[];t.status==="fulfilled"&&t.value.ok&&i.push(R(await t.value.json(),{isDemo:!0,idOverride:"sel-assessment-demo"})),s.status==="fulfilled"&&s.value.ok&&i.push(R(await s.value.json(),{isDemo:!0,idOverride:"taiwan-common-knowledge-demo"})),n.demoPacks=i}catch{}f()}function de(){_();const e=n.gameState;if(!e||e.phase!=="question")return;n.remainingSec=c.ANSWER_TIME_LIMIT_SEC;const t=A(e),s=v(e);if(n.timerId=setInterval(()=>{n.remainingSec=Math.max(0,n.remainingSec-1);const i=document.getElementById("timer-badge");i&&(i.textContent=`${n.remainingSec}s`,i.classList.toggle("warning",n.remainingSec<=c.TIMER_WARNING_SEC)),n.remainingSec<=0&&(_(),z(null))},1e3),t.isAI){const i=Ce();n.aiTimerId=setTimeout(()=>{if(!n.gameState||n.gameState.phase!=="question")return;Te(t,s,e)&&(oe(e),f());const{optionIndex:a,elapsedSec:o}=re(t,s,e.turnState.eliminatedIndices);_(),z(a,o)},i)}}function z(e,t=null){_();const s=n.gameState;if(!s||s.phase!=="question")return;const i=t!==null?t:Math.max(.5,c.ANSWER_TIME_LIMIT_SEC-n.remainingSec);if(Ie(s,e,i),s.turnState.isCorrect)h.playCorrect(),n.guardianAnim="shake",setTimeout(()=>{n.guardianAnim="float",f()},450),s.phase==="coop_split"&&A(s).isAI&&(n.aiTimerId=setTimeout(()=>{if(!n.gameState||n.gameState.phase!=="coop_split")return;const a=A(s),{splitId:o,supportTargetId:l}=Pe(a,s.players,s.teamStability,s.teamMaxStability);q(o,l)},c.AI_SPLIT_DELAY_MS));else if(h.playWrong(),s.turnState.triggeredSkill&&h.playSkill(),s.phase==="rescue_prompt"){const{player:a}=W(s);a.isAI&&(n.aiTimerId=setTimeout(()=>{if(!n.gameState||n.gameState.phase!=="rescue_prompt")return;const o=Me(a,v(s),s.turnState.eliminatedIndices);Q(o)},c.AI_SPLIT_DELAY_MS+400))}f()}function q(e,t=null){_();const s=n.gameState;if(!(!s||s.phase!=="coop_split")){if(e==="support"&&!t&&s.players.length>2){n.supportSelectPending=!0,f();return}n.supportSelectPending=!1,Ae(s,e,t),h.playSplit(),f()}}function Q(e){_();const t=n.gameState;!t||t.phase!=="rescue_prompt"||(ke(t,e),t.turnState.rescueSuccess?h.playRescue():(h.playWrong(),t.turnState.triggeredSkill&&h.playSkill()),f())}function Ge(){_();const e=n.gameState;e&&(we(e),e.phase==="finished"?(e.outcome==="win"?h.playWin():h.playLose(),n.screen="result",f()):(f(),de()))}function Ve(){const e=ce();if(!e){n.setupError="找不到可用的題庫包。",f();return}if(!n.prefs.players.some(s=>!s.isAI)){n.setupError="至少需要 1 位真人玩家才能開局。",f();return}const t=xe(e,{categories:n.prefs.selectedCategories,distribution:n.prefs.distribution});if(!t.ok){n.setupError=t.error,f();return}n.setupError="",y(),n.gameState=Se({players:n.prefs.players,questions:t.questions,packName:e.name,bossMaxHp:Number(n.prefs.bossMaxHp)||c.BOSS_MAX_HP}),n.screen="battle",n.supportSelectPending=!1,f(),de()}function T(e=!1){return`
    <div class="top-bar">
      <div style="display:flex;gap:8px;align-items:center;">
        ${e?'<button class="btn btn-secondary" data-action="ask-exit">離開對局</button>':'<span class="tag-pill">溫柔共學森林</span>'}
      </div>
      <div style="display:flex;gap:8px;">
        <button class="btn btn-secondary" data-action="toggle-mute" aria-label="靜音切換">
          ${h.muted?"🔇 靜音":"🔊 音效"}
        </button>
        <button class="btn btn-secondary" data-action="open-settings">⚙️ 設定</button>
      </div>
    </div>
  `}function P(){return n.versionText?`<div class="version-tag">版本 ${m(n.versionText)}</div>`:""}function Fe(){return`
    ${T(!1)}
    <div class="card" style="text-align:center;padding:24px 18px;">
      <img src="./assets/guardian-normal-v1.webp" alt="情緒守護獸" class="guardian-img hero anim-float" />
      <h1 style="margin:8px 0 4px;font-size:28px;">同舟共答</h1>
      <p style="margin:0 0 14px;color:var(--text-muted);font-size:var(--font-body);">
        2–4 人半合作共學問答｜穩住情緒守護獸，贏了再比共學之星
      </p>
      <div style="display:flex;flex-direction:column;gap:10px;">
        <button class="btn btn-primary btn-block" data-action="go-start">開始遊戲</button>
        <button class="btn btn-secondary btn-block" data-action="open-banks">📚 題庫管理（SEL 驗收 / 匯入 CSV）</button>
        <button class="btn btn-secondary btn-block" data-action="open-tutorial">📖 查看 30 秒玩法教學</button>
      </div>
      <div style="margin-top:16px;display:flex;flex-wrap:wrap;gap:6px;justify-content:center;">
        <span class="tag-pill">A 半合作共好分潤（已上線）</span>
        <span class="tag-pill" style="background:#f1f5f9;color:#64748b;">B 純合作打王（預計）</span>
        <span class="tag-pill" style="background:#f1f5f9;color:#64748b;">C 純競爭搶答（預計）</span>
      </div>
    </div>
    ${P()}
  `}function He(){const e=[{title:"1. 一起穩住情緒守護獸",desc:"2–4 人輪流作答 10 題。答對減少守護獸情緒強度，答錯會扣減「團隊穩定度」。穩定度歸 0 全員落敗！",img:"./assets/guardian-normal-v1.webp"},{title:"2. 答對後選擇「共好分潤」",desc:"齊心協力（高傷害）、彼此扶持（補團隊穩定度＋隊友加分）、獨享果實（自己高分但傷害較低）。合作還是衝分？",img:"./assets/guardian-hit-v1.webp"},{title:"3. 團隊贏了才頒「共學之星」",desc:"先安撫守護獸取得團隊勝利，個人總分最高者才獲得 MVP！別忘了善用「覺察能量」與 2 張「救援卡」。",img:"./assets/guardian-calm-v1.webp"}],t=e[n.tutorialStep]||e[0];return`
    ${T(!1)}
    <div class="card" style="text-align:center;padding:22px 18px;">
      <div class="tag-pill">玩法教學 ${n.tutorialStep+1} / 3</div>
      <img src="${t.img}" alt="${m(t.title)}" class="guardian-img hero" style="margin:12px auto;" />
      <h2 style="margin:4px 0 8px;">${m(t.title)}</h2>
      <p style="margin:0 0 18px;line-height:1.6;color:var(--text-muted);">${m(t.desc)}</p>
      <div style="display:flex;gap:10px;">
        <button class="btn btn-secondary" style="flex:1;" data-action="skip-tutorial">跳過教學</button>
        <button class="btn btn-primary" style="flex:2;" data-action="next-tutorial">
          ${n.tutorialStep<2?"下一張":"前往開局設定"}
        </button>
      </div>
    </div>
    ${P()}
  `}function ze(){const e=N(),t=ce(),s=t?ye(t,n.prefs.selectedCategories):{categories:[],byDifficulty:{1:0,2:0,3:0}},i=Number(n.prefs.distribution[1])+Number(n.prefs.distribution[2])+Number(n.prefs.distribution[3]);return`
    ${T(!1)}
    <div class="card" style="display:flex;flex-direction:column;gap:14px;">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <h2 style="margin:0;font-size:20px;">開局設定</h2>
        <button class="btn btn-secondary" data-action="back-menu">回主選單</button>
      </div>

      <div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <strong>玩家人數（${n.prefs.players.length} 人）</strong>
          <div style="display:flex;gap:6px;">
            <button class="btn btn-secondary" data-action="set-player-count" data-count="2" ${n.prefs.players.length===2?'style="border-color:var(--teal-primary);background:#f0fdfa;"':""}>2人</button>
            <button class="btn btn-secondary" data-action="set-player-count" data-count="3" ${n.prefs.players.length===3?'style="border-color:var(--teal-primary);background:#f0fdfa;"':""}>3人</button>
            <button class="btn btn-secondary" data-action="set-player-count" data-count="4" ${n.prefs.players.length===4?'style="border-color:var(--teal-primary);background:#f0fdfa;"':""}>4人</button>
          </div>
        </div>
        <div style="display:flex;flex-direction:column;gap:8px;">
          ${n.prefs.players.map((a,o)=>`
            <div style="display:flex;gap:8px;align-items:center;background:#f8fafc;padding:8px;border-radius:12px;">
              <button class="avatar-circle" style="background:${a.color};border:none;cursor:pointer;" data-action="cycle-avatar" data-idx="${o}" title="點擊更換頭像與顏色">
                ${L[a.avatar]||L.leaf}
              </button>
              <input type="text" value="${m(a.name)}" maxlength="12" data-player-name="${o}"
                style="flex:1;min-height:44px;padding:6px 10px;border-radius:10px;border:1px solid #cbd5e1;font-size:15px;" />
              <select data-player-role="${o}" style="min-height:44px;padding:6px;border-radius:10px;border:1px solid #cbd5e1;font-size:14px;">
                <option value="human" ${a.isAI?"":"selected"}>真人</option>
                <option value="ai-team" ${a.isAI&&a.aiPersonality==="team"?"selected":""}>AI 團隊型</option>
                <option value="ai-support" ${a.isAI&&a.aiPersonality==="support"?"selected":""}>AI 支援型</option>
                <option value="ai-solo" ${a.isAI&&a.aiPersonality==="solo"?"selected":""}>AI 衝分型</option>
              </select>
            </div>
          `).join("")}
        </div>
      </div>

      <div>
        <label style="font-weight:700;display:block;margin-bottom:6px;">題庫包</label>
        <select id="pack-select" style="width:100%;min-height:44px;padding:8px 12px;border-radius:12px;border:1px solid #cbd5e1;font-size:15px;">
          ${e.map(a=>`<option value="${m(a.pack_id)}" ${(t==null?void 0:t.pack_id)===a.pack_id?"selected":""}>${m(a.name)}（${a.questions.length} 題）</option>`).join("")}
        </select>
      </div>

      <div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
          <strong>分類篩選（不選＝全部分類）</strong>
          <button class="btn btn-secondary" style="min-height:36px;padding:4px 10px;font-size:13px;" data-action="clear-categories">全選</button>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;">
          ${s.categories.map(a=>`<button class="btn ${n.prefs.selectedCategories.includes(a)?"btn-primary":"btn-secondary"}" style="min-height:38px;padding:6px 12px;font-size:13px;" data-action="toggle-cat" data-cat="${m(a)}">${m(a)}</button>`).join("")}
        </div>
      </div>

      <div>
        <div style="display:flex;justify-content:space-between;margin-bottom:6px;">
          <strong>難度配比（合計 ${i} 題）</strong>
          <span style="font-size:12px;color:var(--text-muted);">池中可用：簡${s.byDifficulty[1]} / 中${s.byDifficulty[2]} / 難${s.byDifficulty[3]}</span>
        </div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;">
          ${[1,2,3].map(a=>`
            <label style="background:#f8fafc;padding:8px;border-radius:12px;text-align:center;font-size:13px;">
              ${c.DIFFICULTY_LABELS[a]}
              <input type="number" min="0" max="10" value="${n.prefs.distribution[a]}" data-diff-input="${a}"
                style="width:100%;margin-top:4px;min-height:40px;text-align:center;border-radius:8px;border:1px solid #cbd5e1;font-size:16px;font-weight:700;" />
            </label>
          `).join("")}
        </div>
      </div>

      <div>
        <strong style="display:block;margin-bottom:6px;">守護獸情緒強度（平衡校準）</strong>
        <div style="display:flex;gap:8px;">
          ${[65,70,75].map(a=>`
            <button class="btn ${Number(n.prefs.bossMaxHp)===a?"btn-primary":"btn-secondary"}" style="flex:1;" data-action="set-boss-hp" data-hp="${a}">${a}</button>
          `).join("")}
        </div>
      </div>

      ${n.setupError?`<div class="error-box">⚠️ ${m(n.setupError)}</div>`:""}

      <button class="btn btn-primary btn-block" data-action="start-battle" ${i!==10?"disabled":""}>
        ${i!==10?`請將難度總題數設為 10 題（目前 ${i} 題）`:"出發！進入共學森林"}
      </button>
    </div>
    ${P()}
  `}function qe(e){return e.outcome==="win"?"./assets/guardian-calm-v1.webp":e.turnState.triggeredSkill?"./assets/guardian-skill-v1.webp":e.turnState.isCorrect||e.turnState.rescueSuccess?"./assets/guardian-hit-v1.webp":"./assets/guardian-normal-v1.webp"}function Qe(){var r;const e=n.gameState,t=v(e),s=A(e),i=Math.max(0,Math.round(e.bossHp/e.bossMaxHp*100)),a=Math.max(0,Math.round(e.teamStability/e.teamMaxStability*100)),o=t.type==="true_false"?["○","✕"]:["A","B","C","D"],l=e.phase==="question"&&!s.isAI&&t.type!=="true_false"&&!e.turnState.hintUsed&&s.energy>=c.ENERGY_HINT_COST;return`
    ${T(!0)}

    <!-- 1. 題目（資訊優先序最高） -->
    <div class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
        <span class="tag-pill">第 ${e.currentQuestionIndex+1} / ${e.totalQuestions} 題｜${m(t.category)}</span>
        <span class="tag-pill" style="background:#fef3c7;color:#92400e;">${c.DIFFICULTY_LABELS[t.difficulty]}（基礎傷害 ${c.DIFFICULTY_DAMAGE[t.difficulty]}）</span>
      </div>
      <p class="question-text">${m(t.question)}</p>
      ${t.image_url?`<div id="q-img-wrap" style="margin-top:10px;text-align:center;">
               <img src="${m(t.image_url)}" alt="題目附圖" style="max-width:100%;max-height:180px;border-radius:12px;"
                 onerror="this.parentElement.innerHTML='${Be.replace(/'/g,"\\'")}';" />
             </div>`:""}
    </div>

    ${s.isAI&&e.phase==="question"?`<div class="ai-banner">🤖 輪到 ${m(s.name)}（${(r=c.AI_PERSONALITIES[s.aiPersonality])==null?void 0:r.label}）思考作答中，請勿代點</div>`:`<div style="text-align:center;font-weight:800;font-size:15px;color:var(--teal-dark);">輪到：${m(s.name)} 作答</div>`}

    <!-- 2. 選項 -->
    <div class="options-list">
      ${t.options.map((u,d)=>{const p=e.turnState.eliminatedIndices.includes(d),g=e.phase!=="question"||s.isAI||p;return`
            <button class="option-btn ${p?"eliminated":""}" data-action="answer-option" data-idx="${d}" ${g?"disabled":""}>
              <span class="option-badge badge-${d}">${o[d]||d+1}</span>
              <span>${m(u)}</span>
            </button>
          `}).join("")}
    </div>

    <!-- 3. 倒數與覺察能量 -->
    <div class="card" style="display:flex;justify-content:space-between;align-items:center;padding:10px 14px;">
      <div style="display:flex;align-items:center;gap:10px;">
        <span id="timer-badge" class="timer-badge ${n.remainingSec<=c.TIMER_WARNING_SEC?"warning":""}">${n.remainingSec}s</span>
        <span style="font-size:13px;color:var(--text-muted);">救援卡：<strong>${e.rescueCardsRemaining}</strong> 張</span>
      </div>
      <button class="btn btn-secondary" style="min-height:44px;font-size:13px;" data-action="use-energy" ${l?"":"disabled"}>
        ✨ 覺察能量刪選項（${s.energy}/3）
      </button>
    </div>

    <!-- 4. 守護獸情緒強度 & 團隊穩定度 -->
    <div class="card" style="display:flex;align-items:center;gap:12px;padding:12px 14px;">
      <img src="${qe(e)}" alt="情緒守護獸" class="guardian-img ${n.guardianAnim==="shake"?"anim-shake":"anim-float"}" style="width:76px;height:76px;" />
      <div style="flex:1;display:flex;flex-direction:column;gap:8px;">
        <div>
          <div style="display:flex;justify-content:space-between;font-size:13px;font-weight:700;margin-bottom:3px;">
            <span>情緒守護獸強度</span>
            <span>${e.bossHp} / ${e.bossMaxHp}</span>
          </div>
          <div class="bar-track"><div class="bar-fill" style="width:${i}%;background:var(--boss-coral);"></div></div>
        </div>
        <div>
          <div style="display:flex;justify-content:space-between;font-size:13px;font-weight:700;margin-bottom:3px;">
            <span>團隊穩定度</span>
            <span>${e.teamStability} / ${e.teamMaxStability}</span>
          </div>
          <div class="bar-track"><div class="bar-fill" style="width:${a}%;background:var(--stability-green);"></div></div>
        </div>
      </div>
    </div>

    <!-- 5. 玩家列 -->
    <div class="players-strip">
      ${e.players.map((u,d)=>`
        <div class="player-chip ${d===e.currentPlayerIndex?"active":""}">
          <span class="avatar-circle" style="background:${u.color};color:${u.color};">${L[u.avatar]||L.leaf}</span>
          <div style="min-width:0;">
            <div style="font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${m(u.name)}</div>
            <div style="color:var(--text-muted);">⭐ ${u.score} ｜ ⚡ ${u.energy}</div>
          </div>
        </div>
      `).join("")}
    </div>

    ${We(e)}
    ${P()}
  `}function We(e){if(e.phase==="coop_split"){const t=A(e),s=e.players.filter(i=>i.id!==t.id);return n.supportSelectPending&&s.length>1?`
        <div class="modal-backdrop">
          <div class="modal-card">
            <div class="modal-header">選擇要扶持的隊友（隊友 +2 分）</div>
            <div class="modal-body">
              ${s.map(i=>`
                <button class="btn btn-secondary btn-block" data-action="choose-support-target" data-id="${m(i.id)}">
                  扶持 ${m(i.name)}（目前 ${i.score} 分）
                </button>
              `).join("")}
              <button class="btn btn-danger btn-block" data-action="cancel-support-target">返回重選分潤</button>
            </div>
          </div>
        </div>
      `:`
      <div class="modal-backdrop">
        <div class="modal-card">
          <div class="modal-header">✅ 答對了！請選擇「共好分潤」</div>
          <div class="modal-body">
            <div style="font-size:14px;color:var(--text-muted);">
              ${m(t.name)} 獲得覺察能量 +1${e.turnState.speedBonus>0?`、速度獎勵 +${e.turnState.speedBonus} 分`:""}。
              ${t.isAI?"（AI 正在選擇分潤策略…）":""}
            </div>
            ${Object.values(c.COOP_SPLITS).map(i=>`
              <button class="split-card" data-action="choose-split" data-split="${i.id}" ${t.isAI?"disabled":""}>
                <div style="width:44px;height:44px;flex-shrink:0;">${De[i.id]}</div>
                <div>
                  <div style="font-weight:800;font-size:16px;">${i.name}（${i.subtitle}）</div>
                  <div style="font-size:13px;color:var(--text-muted);margin-top:2px;">${i.summary}</div>
                </div>
              </button>
            `).join("")}
          </div>
        </div>
      </div>
    `}if(e.phase==="rescue_prompt"){const t=v(e),{player:s}=W(e),i=t.type==="true_false"?["○","✕"]:["A","B","C","D"];return`
      <div class="modal-backdrop">
        <div class="modal-card">
          <div class="modal-header">🛟 啟動救援卡（剩餘 ${e.rescueCardsRemaining} 張）</div>
          <div class="modal-body">
            <div style="font-size:14px;">
              主答者未答對，輪到 <strong>${m(s.name)}</strong> 決定是否補答！
              <br/><span style="color:var(--text-muted);">救援成功：傷害 ×0.5、不扣穩定度、個人 +4 分（不進分潤）。</span>
            </div>
            <div style="font-weight:700;">${m(t.question)}</div>
            <div class="options-list">
              ${t.options.map((a,o)=>{const l=e.turnState.eliminatedIndices.includes(o);return`
                    <button class="option-btn ${l?"eliminated":""}" data-action="rescue-answer" data-idx="${o}" ${s.isAI||l?"disabled":""}>
                      <span class="option-badge badge-${o}">${i[o]||o+1}</span>
                      <span>${m(a)}</span>
                    </button>
                  `}).join("")}
            </div>
            <button class="btn btn-danger btn-block" data-action="rescue-skip" ${s.isAI?"disabled":""}>
              放棄救援（不耗卡，照常扣團隊穩定度）
            </button>
          </div>
        </div>
      </div>
    `}if(e.phase==="explanation"){const t=v(e),s=e.turnState;return`
      <div class="modal-backdrop">
        <div class="modal-card">
          <div class="modal-header">
            <span>${s.isCorrect||s.rescueSuccess?"✅ 穩住進度！":"❌ 守護獸反擊"}</span>
          </div>
          <div class="modal-body">
            ${s.triggeredSkill?`<div class="error-box">⚡ 守護獸技能發動：<strong>${m(s.triggeredSkill.name)}</strong>（${m(s.triggeredSkill.desc)}）</div>`:""}
            <div style="background:#f0fdfa;padding:12px;border-radius:14px;">
              <div style="font-weight:800;color:var(--teal-dark);margin-bottom:4px;">正確答案：${m(t.options[t.correct_index])}</div>
              <div style="font-size:14px;line-height:1.55;">${m(t.explanation||"（無額外解析）")}</div>
              ${t.source?`<div style="font-size:12px;color:var(--text-muted);margin-top:6px;">來源：${m(t.source)}</div>`:""}
            </div>
            <div style="font-size:14px;color:var(--text-muted);">
              本題傷害：<strong>${s.damageDealt}</strong>｜團隊穩定度變化：<strong>${s.stabilityDelta>=0?`+${s.stabilityDelta}`:s.stabilityDelta}</strong>
            </div>
            <button class="btn btn-primary btn-block" data-action="next-question">
              ${e.outcome?"查看結算結果":"下一題"}
            </button>
          </div>
        </div>
      </div>
    `}return""}function Ke(){const e=n.gameState,t=Ee(e),s=t.isWin?"🎉 成功穩住情緒守護獸！":e.outcome==="lose_stability"?"💧 團隊穩定度歸零，下次再一起練習":"⏳ 10 題結束尚未穩住，下次再一起練習";return`
    ${T(!1)}
    <div class="card" style="text-align:center;">
      <img src="${t.isWin?"./assets/guardian-calm-v1.webp":"./assets/guardian-normal-v1.webp"}" alt="結算守護獸" class="guardian-img" />
      <h2 style="margin:6px 0 4px;">${s}</h2>
      <p style="margin:0 0 10px;color:var(--text-muted);font-size:14px;">
        題庫：${m(e.packName)}｜剩餘情緒強度 ${e.bossHp}｜剩餘穩定度 ${e.teamStability}
      </p>
      ${t.isWin&&t.mvps.length>0?`<div style="background:#fef3c7;color:#92400e;padding:10px;border-radius:14px;font-weight:800;margin-bottom:12px;">
               👑 共學之星（MVP）：${t.mvps.map(i=>m(i.name)).join("、")}（${t.mvps[0].score} 分）
             </div>`:`<div style="background:#f1f5f9;color:#475569;padding:8px;border-radius:12px;font-size:13px;margin-bottom:12px;">
               團隊未獲勝，本局不頒發共學之星（MVP）
             </div>`}

      <div style="display:flex;flex-direction:column;gap:8px;text-align:left;">
        ${t.rankedPlayers.map((i,a)=>{const o=[];return i.isMvp&&o.push("👑 共學之星"),t.badges.soloKingIds.includes(i.id)&&o.push("🍎 衝分王"),t.badges.bestTeammateIds.includes(i.id)&&o.push("🤝 最佳隊友"),t.badges.rescueKingIds.includes(i.id)&&o.push("🛟 救援王"),`
              <div style="background:#f8fafc;padding:10px 12px;border-radius:14px;display:flex;justify-content:space-between;align-items:center;gap:8px;">
                <div>
                  <div style="font-weight:800;">#${a+1} ${m(i.name)} ${i.isAI?"(AI)":""}</div>
                  <div style="font-size:12px;color:var(--text-muted);">
                    主答 ${i.turnsPlayed} 題｜答對 ${i.correctCount} 題｜齊心 ${i.splitCounts.team} / 扶持 ${i.splitCounts.support} / 獨享 ${i.splitCounts.solo}｜救援 ${i.rescueSuccessCount}
                  </div>
                  ${o.length?`<div style="margin-top:4px;display:flex;flex-wrap:wrap;gap:4px;">${o.map(l=>`<span class="tag-pill">${l}</span>`).join("")}</div>`:""}
                </div>
                <div style="font-size:20px;font-weight:800;color:var(--teal-dark);">${i.score}分</div>
              </div>
            `}).join("")}
      </div>

      <div style="display:flex;flex-direction:column;gap:8px;margin-top:14px;">
        <button class="btn btn-primary btn-block" data-action="export-report">📥 下載結算報表 CSV（Excel 不亂碼）</button>
        <div style="display:flex;gap:8px;">
          <button class="btn btn-secondary" style="flex:1;" data-action="play-again">再來一局</button>
          <button class="btn btn-secondary" style="flex:1;" data-action="back-menu">回主選單</button>
        </div>
      </div>
    </div>
    ${P()}
  `}function Xe(){if(!n.modal)return"";if(n.modal==="confirm_exit")return`
      <div class="modal-backdrop">
        <div class="modal-card">
          <div class="modal-header">確認離開對局？</div>
          <div class="modal-body">
            <p style="margin:0;">目前對局進度將不會保存（題庫與設定會保留）。確定要結束本局嗎？</p>
            <div style="display:flex;gap:10px;">
              <button class="btn btn-secondary" style="flex:1;" data-action="close-modal">繼續作答</button>
              <button class="btn btn-danger" style="flex:1;" data-action="confirm-exit">確定離開</button>
            </div>
          </div>
        </div>
      </div>
    `;if(n.modal==="settings")return`
      <div class="modal-backdrop">
        <div class="modal-card">
          <div class="modal-header">
            <span>⚙️ 偏好設定</span>
            <button class="btn btn-secondary" style="min-height:38px;" data-action="close-modal">關閉</button>
          </div>
          <div class="modal-body">
            <button class="btn btn-secondary btn-block" data-action="toggle-large-text">
              樂齡大字模式：${n.prefs.largeText?"✅ 開啟":"⬜ 關閉"}
            </button>
            <button class="btn btn-secondary btn-block" data-action="toggle-reduced-motion">
              減少動態（關閉抖動）：${n.prefs.reducedMotion?"✅ 開啟":"⬜ 關閉"}
            </button>
            <button class="btn btn-secondary btn-block" data-action="toggle-mute">
              遊戲音效：${h.muted?"🔇 靜音":"🔊 開啟"}
            </button>
            <button class="btn btn-secondary btn-block" data-action="toggle-bgm">
              背景輕音樂（預設關）：${h.bgmEnabled?"🎵 開啟":"⬜ 關閉"}
            </button>
            <button class="btn btn-secondary btn-block" data-action="open-tutorial">
              📖 重看玩法教學圖卡
            </button>
          </div>
        </div>
      </div>
    `;if(n.modal==="banks"){const e=N();return`
      <div class="modal-backdrop">
        <div class="modal-card">
          <div class="modal-header">
            <span>📚 題庫管理</span>
            <button class="btn btn-secondary" style="min-height:38px;" data-action="close-modal">關閉</button>
          </div>
          <div class="modal-body">
            <div style="background:#f0fdfa;padding:10px 12px;border-radius:12px;font-size:13px;color:var(--teal-dark);">
              💡 重要題庫請記得點擊「匯出 JSON」自行備份；自訂題庫圖片版權由題庫提供者負責。
            </div>
            <div style="display:flex;flex-direction:column;gap:8px;border:1px solid #e2e8f0;padding:12px;border-radius:14px;">
              <strong>匯入 CSV 題庫</strong>
              <input id="csv-pack-name" type="text" placeholder="輸入題庫名稱（例如：竹北社大期末驗收）"
                style="min-height:44px;padding:8px 10px;border-radius:10px;border:1px solid #cbd5e1;" />
              <input id="csv-file-input" type="file" accept=".csv,text/csv" style="min-height:44px;" />
              ${n.bankSuccess?`<div class="tag-pill">${m(n.bankSuccess)}</div>`:""}
              ${n.bankErrors.length>0?`<div class="error-box">
                       <strong>匯入失敗（原題庫已保留）：</strong>
                       <ul style="margin:6px 0 0;padding-left:18px;">
                         ${n.bankErrors.map(t=>`<li>${m(t)}</li>`).join("")}
                       </ul>
                     </div>`:""}
            </div>
            <div style="display:flex;flex-direction:column;gap:8px;">
              ${e.map(t=>`
                <div style="background:#f8fafc;padding:10px 12px;border-radius:12px;display:flex;justify-content:space-between;align-items:center;gap:8px;">
                  <div>
                    <div style="font-weight:700;">${m(t.name)}</div>
                    <div style="font-size:12px;color:var(--text-muted);">${t.questions.length} 題｜${t.isDemo?"內建示範包（不可刪除）":"自訂匯入包"}</div>
                  </div>
                  <div style="display:flex;gap:6px;">
                    <button class="btn btn-secondary" style="min-height:38px;padding:4px 10px;font-size:12px;" data-action="export-pack-json" data-id="${m(t.pack_id)}">匯出 JSON</button>
                    ${t.isDemo?"":`<button class="btn btn-danger" style="min-height:38px;padding:4px 10px;font-size:12px;" data-action="delete-pack" data-id="${m(t.pack_id)}">刪除</button>`}
                  </div>
                </div>
              `).join("")}
            </div>
            <button class="btn btn-secondary btn-block" data-action="reset-custom-packs">清除所有自訂題庫（重置回示範包）</button>
          </div>
        </div>
      </div>
    `}return""}function f(){let e="";n.screen==="menu"?e=Fe():n.screen==="tutorial"?e=He():n.screen==="setup"?e=ze():n.screen==="battle"?e=Qe():n.screen==="result"&&(e=Ke()),O.innerHTML=`${e}${Xe()}`}O.addEventListener("click",e=>{const t=e.target.closest("[data-action]");if(!t)return;const s=t.dataset.action;if(s==="go-start")n.prefs.tutorialSeen?n.screen="setup":(n.tutorialStep=0,n.screen="tutorial"),f();else if(s==="open-tutorial")n.modal=null,n.tutorialStep=0,n.screen="tutorial",f();else if(s==="skip-tutorial")n.prefs.tutorialSeen=!0,y(),n.screen="setup",f();else if(s==="next-tutorial")n.tutorialStep<2?n.tutorialStep+=1:(n.prefs.tutorialSeen=!0,y(),n.screen="setup"),f();else if(s==="back-menu")_(),n.gameState=null,n.screen="menu",f();else if(s==="set-player-count"){const i=Number(t.dataset.count);for(;n.prefs.players.length<i;){const a=n.prefs.players.length,o=["team","support","solo"];n.prefs.players.push({id:`p${a+1}`,name:`夥伴 ${a+1}`,isAI:!0,aiPersonality:o[a%3],color:c.PLAYER_COLORS[a%c.PLAYER_COLORS.length].hex,avatar:c.PLAYER_AVATARS[a%c.PLAYER_AVATARS.length].id})}n.prefs.players.length>i&&(n.prefs.players=n.prefs.players.slice(0,i)),y(),f()}else if(s==="cycle-avatar"){const i=Number(t.dataset.idx),a=n.prefs.players[i],o=c.PLAYER_AVATARS.findIndex(r=>r.id===a.avatar),l=c.PLAYER_COLORS.findIndex(r=>r.hex===a.color);a.avatar=c.PLAYER_AVATARS[(o+1)%c.PLAYER_AVATARS.length].id,a.color=c.PLAYER_COLORS[(l+1)%c.PLAYER_COLORS.length].hex,y(),f()}else if(s==="toggle-cat"){const i=t.dataset.cat;n.prefs.selectedCategories.includes(i)?n.prefs.selectedCategories=n.prefs.selectedCategories.filter(a=>a!==i):n.prefs.selectedCategories=[...n.prefs.selectedCategories,i],y(),f()}else if(s==="clear-categories")n.prefs.selectedCategories=[],y(),f();else if(s==="set-boss-hp")n.prefs.bossMaxHp=Number(t.dataset.hp),y(),f();else if(s==="start-battle")Ve();else if(s==="answer-option")z(Number(t.dataset.idx));else if(s==="use-energy")oe(n.gameState).ok&&f();else if(s==="choose-split")q(t.dataset.split);else if(s==="choose-support-target")q("support",t.dataset.id);else if(s==="cancel-support-target")n.supportSelectPending=!1,f();else if(s==="rescue-answer")Q(Number(t.dataset.idx));else if(s==="rescue-skip")Q(null);else if(s==="next-question")Ge();else if(s==="export-report")Oe(n.gameState);else if(s==="play-again")n.screen="setup",f();else if(s==="ask-exit")n.modal="confirm_exit",f();else if(s==="confirm-exit")_(),n.modal=null,n.gameState=null,n.screen="menu",f();else if(s==="open-settings")n.modal="settings",f();else if(s==="open-banks")n.bankErrors=[],n.bankSuccess="",n.modal="banks",f();else if(s==="close-modal")n.modal=null,f();else if(s==="toggle-mute")h.toggleMute(),f();else if(s==="toggle-bgm")h.toggleBgm(),f();else if(s==="toggle-large-text")n.prefs.largeText=!n.prefs.largeText,H(),y(),f();else if(s==="toggle-reduced-motion")n.prefs.reducedMotion=!n.prefs.reducedMotion,H(),y(),f();else if(s==="export-pack-json"){const i=N().find(a=>a.pack_id===t.dataset.id);if(i){const a=new Blob([JSON.stringify(i,null,2)],{type:"application/json"}),o=URL.createObjectURL(a),l=document.createElement("a");l.href=o,l.download=`${i.pack_id}.json`,l.click(),URL.revokeObjectURL(o)}}else s==="delete-pack"?(n.customPacks=n.customPacks.filter(i=>i.pack_id!==t.dataset.id),G(n.customPacks),n.prefs.selectedPackId===t.dataset.id&&(n.prefs.selectedPackId="sel-assessment-demo",y()),f()):s==="reset-custom-packs"&&(n.customPacks=[],G([]),n.prefs.selectedPackId="sel-assessment-demo",y(),n.bankSuccess="已重置，僅保留內建示範題庫包。",f())});O.addEventListener("change",e=>{var s;const t=e.target;if(t.id==="pack-select")n.prefs.selectedPackId=t.value,n.prefs.selectedCategories=[],y(),f();else if(t.dataset.playerRole!==void 0){const i=Number(t.dataset.playerRole),a=t.value;a==="human"?n.prefs.players[i].isAI=!1:(n.prefs.players[i].isAI=!0,n.prefs.players[i].aiPersonality=a.replace("ai-","")),y(),f()}else if(t.dataset.diffInput!==void 0){const i=Number(t.dataset.diffInput);n.prefs.distribution[i]=Math.max(0,Math.min(10,Number(t.value)||0)),y(),f()}else if(t.id==="csv-file-input"){const i=(s=t.files)==null?void 0:s[0];if(!i)return;const a=document.getElementById("csv-pack-name"),o=(a==null?void 0:a.value.trim())||i.name.replace(/\.csv$/i,""),l=new FileReader;l.onload=()=>{const r=be(String(l.result||""),o);r.ok?(n.customPacks=[...n.customPacks,r.pack],G(n.customPacks),n.prefs.selectedPackId=r.pack.pack_id,n.prefs.selectedCategories=[],y(),n.bankErrors=[],n.bankSuccess=`✅ 成功匯入「${r.pack.name}」（共 ${r.pack.questions.length} 題）！`):(n.bankSuccess="",n.bankErrors=r.errors),f()},l.readAsText(i,"utf-8")}});O.addEventListener("input",e=>{const t=e.target;if(t.dataset.playerName!==void 0){const s=Number(t.dataset.playerName);n.prefs.players[s].name=t.value,y()}});Ye();
