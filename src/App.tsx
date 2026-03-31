import { useState, useEffect, useRef } from "react";

const BRAND = { navy:"#1E3166", gold:"#C9963F", navyLight:"rgba(30,49,102,0.08)", goldLight:"rgba(201,150,63,0.08)" };
const catColors = { nutri:BRAND.navy, corpo:"#378ADD", mente:"#7F77DD", dopamina:"#D4537E" };
const catLabels = { nutri:"Nutrição", corpo:"Corpo", mente:"Mente", dopamina:"Controle dopamina" };

const HABITS = [
  { id:"alimentacao", label:"Alimentação adequada", maxPts:20, icon:"🥗", cat:"nutri",    pct:true  },
  { id:"hidratacao",  label:"Hidratação (2L+)",     maxPts:15, icon:"💧", cat:"nutri",    pct:false },
  { id:"atividade",   label:"Atividade física",     maxPts:25, icon:"🏃", cat:"corpo",    pct:false },
  { id:"banhogelado", label:"Banho gelado",          maxPts:20, icon:"🧊", cat:"dopamina", pct:false },
  { id:"sono",        label:"Sono de qualidade",    maxPts:15, icon:"🌙", cat:"mente",    pct:false },
  { id:"sol",         label:"Exposição ao sol",     maxPts:10, icon:"☀️", cat:"corpo",    pct:false },
  { id:"meditacao",   label:"Meditação/respiração", maxPts:10, icon:"🧘", cat:"dopamina", pct:false },
  { id:"excessos",    label:"Evitei excessos",      maxPts:15, icon:"✋", cat:"dopamina", pct:false },
  { id:"plano",       label:"Segui o plano",        maxPts:20, icon:"📋", cat:"nutri",    pct:true  },
];
const MAX_DAILY = HABITS.reduce((s,h) => s + h.maxPts, 0);
const PCT_OPTS = [20, 50, 80, 100];

const LEVELS = [
  { name:"Iniciante",    min:0,    max:500,  color:BRAND.navy  },
  { name:"Disciplinada", min:500,  max:1500, color:"#1D7A5A"  },
  { name:"Consistente",  min:1500, max:3000, color:BRAND.gold },
  { name:"Elite",        min:3000, max:5500, color:"#7F77DD"  },
  { name:"Lendária",     min:5500, max:9999, color:"#D4537E"  },
];

const ACHIEVEMENTS = [
  { id:"first",   label:"Primeiro passo",    desc:"Complete o check-in pela 1ª vez", icon:"🌱", cond: s => s.totalPts >= 1 },
  { id:"cold",    label:"Guerreira do gelo", desc:"Banho gelado 3 vezes",            icon:"🧊", cond: s => (s.coldShowers||0) >= 3 },
  { id:"perfect", label:"Dia perfeito",      desc:"100% dos hábitos em um dia",      icon:"⭐", cond: s => s.bestDay >= MAX_DAILY },
  { id:"s3",      label:"3 dias seguidos",   desc:"Sequência de 3 dias",             icon:"🔥", cond: s => s.streak >= 3 },
  { id:"s7",      label:"1 semana forte",    desc:"7 dias consecutivos",             icon:"💪", cond: s => s.streak >= 7 },
  { id:"lv2",     label:"Disciplinada",      desc:"Alcance o nível Disciplinada",    icon:"🎯", cond: s => s.totalPts >= 500 },
  { id:"lv4",     label:"Elite NUTROBELLE",  desc:"Alcance o nível Elite",           icon:"👑", cond: s => s.totalPts >= 3000 },
];

const CONTENT = [
  { id:"r1", type:"receita", title:"Bowl proteico de frango",    tag:"Almoço",        icon:"🍗", desc:"Frango grelhado, arroz integral, brócolis e molho de iogurte." },
  { id:"r2", type:"receita", title:"Omelete de espinafre",       tag:"Café da manhã", icon:"🥚", desc:"Ovos, espinafre, queijo branco e azeite." },
  { id:"r3", type:"receita", title:"Mousse de proteína",         tag:"Lanche",        icon:"🍫", desc:"Whey protein, cacau em pó e iogurte grego." },
  { id:"r4", type:"receita", title:"Salada mediterrânea",        tag:"Jantar",        icon:"🥗", desc:"Folhas, atum, tomate, azeitona e azeite extravirgem." },
  { id:"d1", type:"dieta",   title:"Plano alimentar — Semana 1", tag:"PDF",           icon:"📄", desc:"Cardápio completo da semana com quantidades e horários." },
  { id:"d2", type:"dieta",   title:"Guia de substituições",      tag:"PDF",           icon:"📄", desc:"Substitutos saudáveis para alimentos do cotidiano." },
  { id:"a1", type:"arquivo", title:"Orientações gerais",         tag:"Documento",     icon:"📋", desc:"Protocolo NUTROBELLE: regras, dicas e como aproveitar ao máximo." },
  { id:"a2", type:"arquivo", title:"Lista de compras",           tag:"Documento",     icon:"🛒", desc:"Alimentos recomendados para manter em casa." },
];

const MOTIVATIONAL = [
  "Você não precisa ser perfeita. Precisa ser consistente. 💚",
  "Cada hábito completado é uma vitória real. Celebre isso.",
  "O corpo que você quer está sendo construído hoje.",
  "Disciplina é amor próprio em ação.",
  "Um dia de cada vez. Você consegue.",
  "Sua evolução começa nas pequenas escolhas de hoje.",
];

const MONTHS = ["Janeiro","Fevereiro","Março","Abril","Maio","Junho","Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"];
const WDAYS  = ["Dom","Seg","Ter","Qua","Qui","Sex","Sáb"];
const GOAL_LABELS = { emagrecimento:"Emagrecimento", saude:"Melhora da saúde", energia:"Ganho de energia", habitos:"Mudança de hábitos" };

// ── helpers ───────────────────────────────────────────────
const todayKey = () => new Date().toISOString().slice(0,10);

function getLevel(pts) {
  for (let i = LEVELS.length-1; i >= 0; i--) if (pts >= LEVELS[i].min) return LEVELS[i];
  return LEVELS[0];
}
function getLevelProg(pts) {
  const l = getLevel(pts);
  return Math.min(100, Math.round(((pts - l.min) / (l.max - l.min)) * 100));
}
function habitPts(h, val) {
  if (!val) return 0;
  return h.pct ? Math.round(h.maxPts * (val / 100)) : h.maxPts;
}
function calcTodayPts(checked) {
  return HABITS.reduce((s,h) => s + habitPts(h, checked[h.id]), 0);
}
function getWeekDays() {
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    days.push(d.toISOString().slice(0,10));
  }
  return days;
}
function groupHabits() {
  return HABITS.reduce((g,h) => { (g[h.cat] = g[h.cat]||[]).push(h); return g; }, {});
}

// ── STORAGE (localStorage) ────────────────────────────────
const storage = {
  get: (key) => { try { return localStorage.getItem(key); } catch(_) { return null; } },
  set: (key, val) => { try { localStorage.setItem(key, val); } catch(_) {} },
};

// ── LOGO ──────────────────────────────────────────────────
function Logo({ size = 30 }) {
  const leaves = [[5,7],[8,5],[11,3],[14,2],[18,2],[21,3],[24,5],[27,7],[3,13],[6,12],[22,12],[29,13],[10,8],[19,8],[13,6],[20,7]];
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
      <path d="M16 30 C16 30 14 24 14 20 C14 17 16 15 16 15 C16 15 18 17 18 20 C18 24 16 30 16 30Z" stroke={BRAND.gold} strokeWidth="1.2" fill="none"/>
      <path d="M16 15 C13 12 8 10 5 7" stroke={BRAND.gold} strokeWidth="1.2" fill="none" strokeLinecap="round"/>
      <path d="M16 15 C19 12 24 10 27 7" stroke={BRAND.gold} strokeWidth="1.2" fill="none" strokeLinecap="round"/>
      <path d="M16 15 C15 11 14 7 13 4" stroke={BRAND.gold} strokeWidth="1.2" fill="none" strokeLinecap="round"/>
      <path d="M16 15 C17 11 18 7 19 4" stroke={BRAND.gold} strokeWidth="1.2" fill="none" strokeLinecap="round"/>
      <path d="M14 18 C10 16 6 15 3 13" stroke={BRAND.gold} strokeWidth="1" fill="none" strokeLinecap="round"/>
      <path d="M18 18 C22 16 26 15 29 13" stroke={BRAND.gold} strokeWidth="1" fill="none" strokeLinecap="round"/>
      {leaves.map(([x,y],i) => (
        <ellipse key={i} cx={x} cy={y} rx="1.8" ry="2.8" fill={BRAND.navy} transform={`rotate(${(x-16)*5} ${x} ${y})`}/>
      ))}
    </svg>
  );
}

// ── CALENDAR ─────────────────────────────────────────────
function CalendarView({ history }) {
  const now = new Date();
  const [vy, setVy] = useState(now.getFullYear());
  const [vm, setVm] = useState(now.getMonth());

  const prevMonth = () => { if (vm===0){setVm(11);setVy(y=>y-1);}else setVm(m=>m-1); };
  const nextMonth = () => { if (vm===11){setVm(0);setVy(y=>y+1);}else setVm(m=>m+1); };

  const firstDay = new Date(vy,vm,1).getDay();
  const dim = new Date(vy,vm+1,0).getDate();
  const todayStr = todayKey();
  const cells = [];
  for (let i=0;i<firstDay;i++) cells.push(null);
  for (let d=1;d<=dim;d++) {
    const k = `${vy}-${String(vm+1).padStart(2,"0")}-${String(d).padStart(2,"0")}`;
    cells.push({d,key:k});
  }
  const dotColor = key => {
    const pts = history[key]; if (!pts) return null;
    const p = pts/MAX_DAILY;
    return p>=1?"#1D9E75":p>=0.6?BRAND.gold:p>=0.3?"#FAC775":"#F09B7B";
  };
  return (
    <div style={{background:"#fff",border:"1px solid #eee",borderRadius:12,padding:"1rem"}}>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:12}}>
        <button onClick={prevMonth} style={{background:"none",border:"1px solid #eee",borderRadius:8,width:28,height:28,cursor:"pointer",fontSize:13}}>‹</button>
        <div style={{fontSize:13,fontWeight:500}}>{MONTHS[vm]} {vy}</div>
        <button onClick={nextMonth} style={{background:"none",border:"1px solid #eee",borderRadius:8,width:28,height:28,cursor:"pointer",fontSize:13}}>›</button>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",gap:2,marginBottom:4}}>
        {WDAYS.map(d=><div key={d} style={{textAlign:"center",fontSize:9,color:"#888",fontWeight:500}}>{d}</div>)}
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",gap:2}}>
        {cells.map((c,i) => {
          if (!c) return <div key={"e"+i}/>;
          const dc = dotColor(c.key);
          const isToday = c.key===todayStr;
          return (
            <div key={c.key} style={{aspectRatio:"1",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",borderRadius:6,background:isToday?"rgba(30,49,102,0.1)":(dc?dc+"22":"transparent"),border:isToday?"1.5px solid "+BRAND.navy:"1px solid transparent",gap:1}}>
              <span style={{fontSize:10,fontWeight:isToday?600:400,color:isToday?BRAND.navy:"#333"}}>{c.d}</span>
              {dc && <div style={{width:4,height:4,borderRadius:"50%",background:dc}}/>}
            </div>
          );
        })}
      </div>
      <div style={{display:"flex",gap:10,marginTop:10,justifyContent:"center",flexWrap:"wrap"}}>
        {[["#1D9E75","Perfeito"],[BRAND.gold,"Muito bom"],["#FAC775","Parcial"],["#F09B7B","Início"]].map(([c,l])=>(
          <div key={l} style={{display:"flex",alignItems:"center",gap:3}}>
            <div style={{width:6,height:6,borderRadius:"50%",background:c}}/>
            <span style={{fontSize:9,color:"#888"}}>{l}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── PCT SELECTOR ──────────────────────────────────────────
function PctSelector({ habit, value, onChange }) {
  return (
    <div style={{padding:"10px 12px",background:"#f8f8f8",borderRadius:"0 0 12px 12px",border:"1px solid "+catColors[habit.cat]+"40",borderTop:"none"}}>
      <div style={{fontSize:10,color:"#666",marginBottom:8}}>Quanto você seguiu hoje?</div>
      <div style={{display:"flex",gap:6}}>
        {PCT_OPTS.map(p => {
          const pts = Math.round(habit.maxPts*(p/100));
          const active = value===p;
          return (
            <button key={p} onClick={()=>onChange(active?0:p)}
              style={{flex:1,padding:"8px 0",borderRadius:8,background:active?BRAND.navy:"#fff",border:active?"none":"1px solid #ddd",color:active?"#fff":"#666",fontSize:11,fontWeight:active?500:400,cursor:"pointer",display:"flex",flexDirection:"column",alignItems:"center",gap:2}}>
              <span style={{fontSize:12,fontWeight:600}}>{p}%</span>
              <span style={{fontSize:9,opacity:0.8}}>+{pts}pts</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ── ONBOARDING ────────────────────────────────────────────
function Onboarding({ onComplete }) {
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [birth, setBirth] = useState("");
  const [weight, setWeight] = useState("");
  const [height, setHeight] = useState("");
  const [goal, setGoal] = useState("emagrecimento");
  const [notifTime, setNotifTime] = useState("08:00");

  const goals = [["emagrecimento","Emagrecimento 🎯"],["saude","Melhora da saúde 💚"],["energia","Ganho de energia ⚡"],["habitos","Mudança de hábitos 🌱"]];
  const canNext = step===0 ? name.trim().length>0 : true;

  const handleNext = () => {
    if (step < 2) setStep(s=>s+1);
    else onComplete({ name, birth, weight, height, goal, notifTime });
  };

  return (
    <div style={{maxWidth:420,margin:"0 auto",fontFamily:"system-ui,sans-serif",display:"flex",flexDirection:"column",minHeight:"100vh",background:"#fff"}}>
      <div style={{padding:"1.5rem 1.25rem 1rem",borderBottom:"1px solid #f0f0f0",display:"flex",alignItems:"center",gap:10}}>
        <Logo size={28}/>
        <div>
          <div style={{fontSize:15,fontWeight:600,color:BRAND.navy,letterSpacing:"0.5px"}}>NUTROBELLE</div>
          <div style={{fontSize:10,color:BRAND.gold,letterSpacing:"0.5px"}}>medicina personalizada</div>
        </div>
        <div style={{marginLeft:"auto",fontSize:11,color:"#888"}}>{step+1}/3</div>
      </div>
      <div style={{display:"flex",gap:4,padding:"12px 1.25rem 0"}}>
        {[0,1,2].map(i=><div key={i} style={{flex:1,height:3,borderRadius:99,background:i<=step?BRAND.navy:"#eee"}}/>)}
      </div>
      <div style={{flex:1,padding:"1.5rem 1.25rem"}}>
        {step===0 && <>
          <div style={{fontSize:20,fontWeight:600,color:"#111",marginBottom:4}}>Seja bem-vinda!</div>
          <div style={{fontSize:12,color:"#888",marginBottom:20}}>Vamos criar seu perfil na NUTROBELLE</div>
          <div style={{display:"flex",flexDirection:"column",gap:12}}>
            <div><div style={{fontSize:11,color:"#666",marginBottom:5}}>Nome completo</div>
              <input value={name} onChange={e=>setName(e.target.value)} placeholder="Seu nome" style={{width:"100%",boxSizing:"border-box",padding:"10px 12px",border:"1px solid #ddd",borderRadius:8,fontSize:14}}/>
            </div>
            <div><div style={{fontSize:11,color:"#666",marginBottom:5}}>Data de nascimento</div>
              <input type="date" value={birth} onChange={e=>setBirth(e.target.value)} style={{width:"100%",boxSizing:"border-box",padding:"10px 12px",border:"1px solid #ddd",borderRadius:8,fontSize:14}}/>
            </div>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
              <div><div style={{fontSize:11,color:"#666",marginBottom:5}}>Peso (kg)</div>
                <input type="number" value={weight} onChange={e=>setWeight(e.target.value)} placeholder="72" style={{width:"100%",boxSizing:"border-box",padding:"10px 12px",border:"1px solid #ddd",borderRadius:8,fontSize:14}}/>
              </div>
              <div><div style={{fontSize:11,color:"#666",marginBottom:5}}>Altura (cm)</div>
                <input type="number" value={height} onChange={e=>setHeight(e.target.value)} placeholder="165" style={{width:"100%",boxSizing:"border-box",padding:"10px 12px",border:"1px solid #ddd",borderRadius:8,fontSize:14}}/>
              </div>
            </div>
          </div>
        </>}
        {step===1 && <>
          <div style={{fontSize:20,fontWeight:600,color:"#111",marginBottom:4}}>Seu objetivo</div>
          <div style={{fontSize:12,color:"#888",marginBottom:20}}>O que te trouxe até a NUTROBELLE?</div>
          <div style={{display:"flex",flexDirection:"column",gap:8}}>
            {goals.map(([v,l]) => (
              <div key={v} onClick={()=>setGoal(v)} style={{padding:"14px 16px",borderRadius:12,border:goal===v?"1.5px solid "+BRAND.navy:"1px solid #eee",background:goal===v?BRAND.navyLight:"#fff",cursor:"pointer",fontSize:13,fontWeight:goal===v?500:400,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                {l}{goal===v && <span style={{color:BRAND.navy}}>✓</span>}
              </div>
            ))}
          </div>
        </>}
        {step===2 && <>
          <div style={{fontSize:20,fontWeight:600,color:"#111",marginBottom:4}}>Lembrete diário</div>
          <div style={{fontSize:12,color:"#888",marginBottom:20}}>Que horas você quer ser lembrada?</div>
          <input type="time" value={notifTime} onChange={e=>setNotifTime(e.target.value)}
            style={{width:"100%",boxSizing:"border-box",fontSize:22,textAlign:"center",padding:"16px",border:"1px solid #ddd",borderRadius:8}}/>
          <div style={{marginTop:14,padding:"12px 14px",borderRadius:12,background:BRAND.navyLight,border:"1px solid rgba(30,49,102,0.2)"}}>
            <div style={{fontSize:12,fontWeight:500,color:BRAND.navy,marginBottom:4}}>Lembretes automáticos</div>
            <div style={{fontSize:11,color:"#555",lineHeight:1.6}}>Você receberá uma notificação diária com uma mensagem motivacional personalizada para fazer seu check-in.</div>
          </div>
        </>}
      </div>
      <div style={{padding:"1rem 1.25rem 2rem",display:"flex",gap:10}}>
        {step>0 && <button onClick={()=>setStep(s=>s-1)} style={{flex:1,padding:"13px",borderRadius:12,background:"none",border:"1px solid #ddd",color:"#666",fontSize:13,cursor:"pointer"}}>Voltar</button>}
        <button onClick={handleNext} disabled={!canNext}
          style={{flex:2,padding:"13px",borderRadius:12,background:canNext?BRAND.navy:"#eee",border:"none",color:canNext?"#fff":"#aaa",fontSize:13,fontWeight:500,cursor:canNext?"pointer":"default"}}>
          {step<2?"Continuar":"Começar minha jornada 🚀"}
        </button>
      </div>
    </div>
  );
}

// ── MAIN ──────────────────────────────────────────────────
const INIT_STATE = { totalPts:0, streak:0, lastCheckinDate:null, checkedToday:{}, history:{}, bestDay:0, todayPts:0, coldShowers:0 };

export default function App() {
  const [tab, setTab] = useState("home");
  const [profile, setProfile] = useState(null);
  const [state, setState] = useState(INIT_STATE);
  const [loaded, setLoaded] = useState(false);
  const [toast, setToast] = useState(null);
  const [contentFilter, setContentFilter] = useState("todos");
  const [expandedPct, setExpandedPct] = useState(null);
  const notifRef = useRef(null);

  // Load from localStorage
  useEffect(() => {
    const p = storage.get("nb_profile");
    if (p) setProfile(JSON.parse(p));
    const s = storage.get("nb_state_v5");
    if (s) {
      const sv = JSON.parse(s);
      if (sv.lastCheckinDate !== todayKey()) { sv.checkedToday = {}; sv.todayPts = 0; }
      setState(sv);
    }
    setLoaded(true);
  }, []);

  useEffect(() => { if (loaded) storage.set("nb_state_v5", JSON.stringify(state)); }, [state, loaded]);
  useEffect(() => { if (profile) storage.set("nb_profile", JSON.stringify(profile)); }, [profile]);

  const showToast = (msg, color) => {
    setToast({ msg, color: color||BRAND.navy });
    setTimeout(() => setToast(null), 2600);
  };

  const scheduleNotif = (timeStr, name) => {
    if (!("Notification" in window) || Notification.permission !== "granted") return;
    if (notifRef.current) clearTimeout(notifRef.current);
    const [h,m] = timeStr.split(":").map(Number);
    const now = new Date(), tgt = new Date();
    tgt.setHours(h,m,0,0);
    if (tgt<=now) tgt.setDate(tgt.getDate()+1);
    notifRef.current = setTimeout(() => {
      new Notification("Oi, "+name+"! Hora do seu check-in 💚", {
        body: MOTIVATIONAL[Math.floor(Math.random()*MOTIVATIONAL.length)]
      });
    }, tgt - now);
  };

  const handleOnboarding = async (form) => {
    let notifOk = false;
    if ("Notification" in window) {
      const perm = await Notification.requestPermission();
      notifOk = perm === "granted";
    }
    const prof = { ...form, notifEnabled:notifOk, joinDate:todayKey() };
    setProfile(prof);
    if (notifOk) scheduleNotif(form.notifTime, form.name.split(" ")[0]);
    showToast("Bem-vinda, "+form.name.split(" ")[0]+"! 🎉");
  };

  const toggleHabit = (habit) => {
    setState(prev => {
      const today = todayKey(), already = !!prev.checkedToday[habit.id];
      const newChecked = { ...prev.checkedToday, [habit.id]: !already };
      const newTodayPts = calcTodayPts(newChecked);
      const newTotal = Math.max(0, prev.totalPts + (already ? -habit.maxPts : habit.maxPts));
      const newHistory = { ...prev.history, [today]: newTodayPts };
      let newCold = prev.coldShowers||0;
      if (habit.id==="banhogelado") newCold = already ? Math.max(0,newCold-1) : newCold+1;
      let newStreak = prev.streak;
      if (!already) {
        if (!prev.lastCheckinDate) newStreak = 1;
        else {
          const yest = new Date(); yest.setDate(yest.getDate()-1);
          const yKey = yest.toISOString().slice(0,10);
          if (prev.lastCheckinDate===yKey) newStreak = prev.streak+1;
          else if (prev.lastCheckinDate!==today) newStreak = 1;
        }
        showToast("+"+habit.maxPts+" pts — "+habit.label+"!");
      }
      return { ...prev, checkedToday:newChecked, todayPts:newTodayPts, totalPts:newTotal, streak:newStreak, lastCheckinDate:today, history:newHistory, bestDay:Math.max(prev.bestDay,newTodayPts), coldShowers:newCold };
    });
  };

  const changePct = (habit, newPct) => {
    setState(prev => {
      const today = todayKey();
      const oldPct = prev.checkedToday[habit.id]||0;
      const oldPts = habitPts(habit,oldPct), newPts = habitPts(habit,newPct);
      const newChecked = { ...prev.checkedToday, [habit.id]: newPct };
      const newTodayPts = calcTodayPts(newChecked);
      const newTotal = Math.max(0, prev.totalPts - oldPts + newPts);
      const newHistory = { ...prev.history, [today]: newTodayPts };
      let newStreak = prev.streak;
      if (newPct>0 && !oldPct) {
        if (!prev.lastCheckinDate) newStreak=1;
        else {
          const yest = new Date(); yest.setDate(yest.getDate()-1);
          const yKey = yest.toISOString().slice(0,10);
          if (prev.lastCheckinDate===yKey) newStreak=prev.streak+1;
          else if (prev.lastCheckinDate!==today) newStreak=1;
        }
        showToast("+"+newPts+" pts — "+habit.label+" "+newPct+"%!");
      } else if (newPct>oldPct && oldPct>0) {
        showToast("+"+(newPts-oldPts)+" pts extras!");
      }
      return { ...prev, checkedToday:newChecked, todayPts:newTodayPts, totalPts:newTotal, streak:newStreak, lastCheckinDate:today, history:newHistory, bestDay:Math.max(prev.bestDay,newTodayPts) };
    });
    setExpandedPct(null);
  };

  if (!loaded) return <div style={{padding:"2rem",textAlign:"center",fontSize:14,color:"#888"}}>Carregando...</div>;
  if (!profile) return <Onboarding onComplete={handleOnboarding}/>;

  const level = getLevel(state.totalPts);
  const prog = getLevelProg(state.totalPts);
  const dailyProg = Math.round((state.todayPts/MAX_DAILY)*100);
  const checkedCount = HABITS.filter(h=>state.checkedToday[h.id]).length;
  const unlocked = ACHIEVEMENTS.filter(a=>a.cond(state));
  const weekDays = getWeekDays();
  const weekTotal = weekDays.reduce((s,d)=>s+(state.history[d]||0),0);
  const grouped = groupHabits();
  const firstName = profile.name.split(" ")[0];
  const nextLvlIdx = Math.min(LEVELS.findIndex(l=>l.name===level.name)+1, LEVELS.length-1);
  const filtered = contentFilter==="todos" ? CONTENT : CONTENT.filter(c=>c.type===contentFilter);
  const TABS = [["home","🏠","Início"],["habits","✅","Hábitos"],["calendar","📅","Progresso"],["content","📚","Conteúdo"],["profile","👤","Perfil"]];

  const card = { background:"#fff", border:"1px solid #f0f0f0", borderRadius:12, padding:"1rem 1.25rem", marginBottom:12 };

  return (
    <div style={{maxWidth:420,margin:"0 auto",fontFamily:"system-ui,sans-serif",paddingBottom:80,background:"#fafafa",minHeight:"100vh"}}>
      {toast && <div style={{position:"fixed",top:16,left:"50%",transform:"translateX(-50%)",background:toast.color,color:"#fff",padding:"10px 20px",borderRadius:24,fontSize:13,fontWeight:500,zIndex:999,whiteSpace:"nowrap",boxShadow:"0 4px 12px rgba(0,0,0,0.15)"}}>{toast.msg}</div>}

      {/* Header */}
      <div style={{padding:"1rem 1.25rem 0.75rem",borderBottom:"1px solid #f0f0f0",background:"#fff"}}>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:8}}>
          <div style={{display:"flex",alignItems:"center",gap:10}}>
            <Logo size={30}/>
            <div>
              <div style={{fontSize:14,fontWeight:600,color:BRAND.navy,letterSpacing:"0.5px"}}>NUTROBELLE</div>
              <div style={{fontSize:9,color:BRAND.gold,letterSpacing:"0.5px"}}>medicina personalizada</div>
            </div>
          </div>
          <div style={{textAlign:"right"}}>
            <div style={{display:"inline-flex",alignItems:"center",gap:5,background:"#f5f5f5",borderRadius:20,padding:"4px 10px"}}>
              <span style={{width:6,height:6,borderRadius:"50%",background:level.color,display:"inline-block"}}/>
              <span style={{fontSize:11,fontWeight:500}}>{level.name}</span>
            </div>
            <div style={{fontSize:10,color:"#aaa",marginTop:2}}>{state.totalPts} pts</div>
          </div>
        </div>
        <div style={{display:"flex",justifyContent:"space-between",fontSize:10,color:"#aaa",marginBottom:3}}>
          <span>Próximo: {LEVELS[nextLvlIdx].name}</span><span>{prog}%</span>
        </div>
        <div style={{height:4,background:"#f0f0f0",borderRadius:99,overflow:"hidden"}}>
          <div style={{height:"100%",width:prog+"%",background:level.color,borderRadius:99,transition:"width 0.5s ease"}}/>
        </div>
      </div>

      {/* Tabs */}
      <div style={{display:"flex",borderBottom:"1px solid #f0f0f0",background:"#fff"}}>
        {TABS.map(([t,ic,lb])=>(
          <button key={t} onClick={()=>setTab(t)} style={{flex:1,padding:"9px 0",background:"none",border:"none",cursor:"pointer",fontSize:9,fontWeight:tab===t?600:400,color:tab===t?BRAND.navy:"#999",borderBottom:tab===t?"2px solid "+BRAND.navy:"2px solid transparent",display:"flex",flexDirection:"column",alignItems:"center",gap:2}}>
            <span style={{fontSize:15}}>{ic}</span>{lb}
          </button>
        ))}
      </div>

      {/* HOME */}
      {tab==="home" && (
        <div style={{padding:"1.25rem"}}>
          <div style={{fontSize:13,color:"#666",marginBottom:14}}>Olá, <strong style={{color:"#111"}}>{firstName}</strong>! 👋</div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:8,marginBottom:14}}>
            {[["Hoje",state.todayPts+" pts",checkedCount+"/"+HABITS.length+" hábitos"],["Sequência",state.streak,"dias seguidos"],["Semana",weekTotal,"pts"]].map(c=>(
              <div key={c[0]} style={{background:"#fff",borderRadius:10,padding:"12px 8px",textAlign:"center",border:"1px solid #f0f0f0"}}>
                <div style={{fontSize:10,color:"#888",marginBottom:3}}>{c[0]}</div>
                <div style={{fontSize:18,fontWeight:600,color:"#111"}}>{c[1]}</div>
                <div style={{fontSize:9,color:"#aaa",marginTop:2}}>{c[2]}</div>
              </div>
            ))}
          </div>
          <div style={card}>
            <div style={{display:"flex",alignItems:"center",gap:14}}>
              <svg width="66" height="66" viewBox="0 0 66 66">
                <circle cx="33" cy="33" r="26" fill="none" stroke="#f0f0f0" strokeWidth="6"/>
                <circle cx="33" cy="33" r="26" fill="none" stroke={dailyProg===100?"#1D9E75":BRAND.navy} strokeWidth="6"
                  strokeDasharray={(dailyProg/100*163.4)+" 163.4"} strokeLinecap="round" transform="rotate(-90 33 33)" style={{transition:"stroke-dasharray 0.5s"}}/>
                <text x="33" y="37" textAnchor="middle" fontSize="13" fontWeight="600" fill="#111">{dailyProg}%</text>
              </svg>
              <div style={{flex:1}}>
                <div style={{fontSize:13,fontWeight:500,marginBottom:3}}>Check-in de hoje</div>
                <div style={{fontSize:11,color:"#888",marginBottom:8}}>{state.todayPts} de {MAX_DAILY} pts</div>
                <button onClick={()=>setTab("habits")} style={{padding:"7px 14px",borderRadius:8,background:"none",border:"1px solid "+BRAND.navy,color:BRAND.navy,fontSize:11,fontWeight:500,cursor:"pointer"}}>
                  Registrar hábitos →
                </button>
              </div>
            </div>
          </div>
          <div style={card}>
            <div style={{fontSize:12,fontWeight:500,marginBottom:12}}>Últimos 7 dias</div>
            <div style={{display:"flex",alignItems:"flex-end",gap:4,height:56}}>
              {weekDays.map(d=>{
                const pts=state.history[d]||0, pct=Math.max(pts?8:0,Math.round((pts/MAX_DAILY)*100));
                const isToday=d===todayKey();
                const wd=new Date(d+"T12:00:00").toLocaleDateString("pt-BR",{weekday:"short"}).replace(".","");
                return (
                  <div key={d} style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",gap:3}}>
                    <div style={{fontSize:8,color:"#aaa"}}>{pts||""}</div>
                    <div style={{width:"100%",height:pct+"%",background:isToday?BRAND.navy:(pts?BRAND.navy+"70":"#f0f0f0"),borderRadius:"3px 3px 2px 2px",minHeight:pts?6:3}}/>
                    <div style={{fontSize:8,color:isToday?BRAND.navy:"#999",fontWeight:isToday?600:400,textTransform:"capitalize"}}>{wd}</div>
                  </div>
                );
              })}
            </div>
          </div>
          {state.streak>=2 && (
            <div style={{background:BRAND.goldLight,border:"1px solid rgba(201,150,63,0.3)",borderRadius:12,padding:"12px 14px",display:"flex",alignItems:"center",gap:10}}>
              <span style={{fontSize:20}}>🔥</span>
              <div>
                <div style={{fontSize:12,fontWeight:500}}>{state.streak} dias em sequência!</div>
                <div style={{fontSize:11,color:"#666"}}>Consistência é o maior ativo de quem transforma.</div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* HABITS */}
      {tab==="habits" && (
        <div style={{padding:"1.25rem"}}>
          <div style={{fontSize:11,color:"#888",marginBottom:14}}>Máximo diário: <strong style={{color:"#111"}}>{MAX_DAILY} pts</strong> · Hoje: <strong style={{color:BRAND.navy}}>{state.todayPts} pts</strong></div>
          {Object.keys(grouped).map(cat=>(
            <div key={cat} style={{marginBottom:18}}>
              <div style={{display:"flex",alignItems:"center",gap:6,marginBottom:8}}>
                <div style={{width:3,height:13,borderRadius:2,background:catColors[cat]}}/>
                <div style={{fontSize:11,fontWeight:500,color:catColors[cat]}}>{catLabels[cat]}</div>
              </div>
              <div style={{display:"flex",flexDirection:"column",gap:7}}>
                {grouped[cat].map(h=>{
                  const val=state.checkedToday[h.id], done=h.pct?val>0:!!val, pts=habitPts(h,val), isExp=expandedPct===h.id;
                  return (
                    <div key={h.id}>
                      <div onClick={()=>h.pct?setExpandedPct(isExp?null:h.id):toggleHabit(h)}
                        style={{display:"flex",alignItems:"center",gap:12,padding:"12px 14px",borderRadius:isExp?"12px 12px 0 0":12,background:done?catColors[h.cat]+"12":"#fff",border:"1px solid "+(done?catColors[h.cat]+"50":"#f0f0f0"),borderBottom:isExp?"none":"",cursor:"pointer"}}>
                        <span style={{fontSize:17}}>{h.icon}</span>
                        <div style={{flex:1}}>
                          <div style={{fontSize:13,fontWeight:done?500:400,color:"#111"}}>{h.label}</div>
                          <div style={{fontSize:10,color:done?catColors[h.cat]:"#aaa",marginTop:1}}>
                            {done?(h.pct?val+"% do plano · +"+pts+" pts":"Concluído"):(h.pct?"Selecione o % · até +"+h.maxPts+" pts":"+"+h.maxPts+" pts")}
                          </div>
                        </div>
                        {h.pct?(
                          <div style={{fontSize:10,color:BRAND.navy,padding:"3px 8px",borderRadius:20,background:BRAND.navyLight,border:"1px solid rgba(30,49,102,0.15)"}}>
                            {val?val+"%":"— %"} {isExp?"▲":"▼"}
                          </div>
                        ):(
                          <div style={{width:20,height:20,borderRadius:"50%",border:done?"none":"1.5px solid #ddd",background:done?catColors[h.cat]:"transparent",display:"flex",alignItems:"center",justifyContent:"center"}}>
                            {done&&<span style={{color:"#fff",fontSize:11}}>✓</span>}
                          </div>
                        )}
                      </div>
                      {isExp && <PctSelector habit={h} value={val||0} onChange={p=>changePct(h,p)}/>}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
          {dailyProg===100 && <div style={{padding:"14px",borderRadius:12,background:BRAND.goldLight,border:"1px solid "+BRAND.gold,textAlign:"center"}}>
            <div style={{fontSize:20,marginBottom:4}}>⭐</div>
            <div style={{fontSize:13,fontWeight:500,color:BRAND.gold}}>Dia perfeito — {MAX_DAILY} pts!</div>
          </div>}
        </div>
      )}

      {/* PROGRESS */}
      {tab==="calendar" && (
        <div style={{padding:"1.25rem"}}>
          <CalendarView history={state.history}/>
          <div style={{marginTop:12,display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:14}}>
            {[["Dias registrados",Object.keys(state.history).length],["Melhor dia",state.bestDay+" pts"],["Sequência",state.streak+" dias"],["Conquistas",unlocked.length+"/"+ACHIEVEMENTS.length]].map(c=>(
              <div key={c[0]} style={{background:"#fff",borderRadius:10,padding:"12px",textAlign:"center",border:"1px solid #f0f0f0"}}>
                <div style={{fontSize:10,color:"#888",marginBottom:3}}>{c[0]}</div>
                <div style={{fontSize:16,fontWeight:600,color:"#111"}}>{c[1]}</div>
              </div>
            ))}
          </div>
          <div style={{fontSize:12,fontWeight:500,marginBottom:8}}>Jornada de níveis</div>
          {LEVELS.map(l=>{
            const reached=state.totalPts>=l.min, cur=level.name===l.name;
            return <div key={l.name} style={{display:"flex",alignItems:"center",gap:10,padding:"10px 12px",borderRadius:8,background:cur?l.color+"12":"#f8f8f8",border:cur?"1px solid "+l.color:"1px solid #f0f0f0",opacity:reached?1:0.4,marginBottom:5}}>
              <div style={{width:8,height:8,borderRadius:"50%",background:reached?l.color:"#ddd"}}/>
              <div style={{flex:1}}>
                <div style={{fontSize:12,fontWeight:cur?600:400}}>{l.name}{cur?" ← você":""}</div>
                <div style={{fontSize:10,color:"#aaa"}}>{l.min===0?"Ponto de partida":l.min+"+ pts"}</div>
              </div>
            </div>;
          })}
        </div>
      )}

      {/* CONTENT */}
      {tab==="content" && (
        <div style={{padding:"1.25rem"}}>
          <div style={{fontSize:12,fontWeight:500,marginBottom:12}}>Seu conteúdo personalizado</div>
          <div style={{display:"flex",gap:6,marginBottom:14,flexWrap:"wrap"}}>
            {[["todos","Todos"],["receita","Receitas"],["dieta","Dieta"],["arquivo","Arquivos"]].map(([v,l])=>(
              <button key={v} onClick={()=>setContentFilter(v)} style={{padding:"6px 14px",borderRadius:20,background:contentFilter===v?BRAND.navy:"#f0f0f0",border:"none",color:contentFilter===v?"#fff":"#666",fontSize:11,cursor:"pointer"}}>{l}</button>
            ))}
          </div>
          {filtered.map(item=>(
            <div key={item.id} style={{...card,display:"flex",alignItems:"flex-start",gap:12}}>
              <span style={{fontSize:22}}>{item.icon}</span>
              <div style={{flex:1}}>
                <div style={{display:"flex",alignItems:"center",gap:6,marginBottom:4}}>
                  <div style={{fontSize:13,fontWeight:500}}>{item.title}</div>
                  <div style={{fontSize:9,padding:"2px 7px",borderRadius:20,background:"#f0f0f0",color:"#888"}}>{item.tag}</div>
                </div>
                <div style={{fontSize:11,color:"#888",lineHeight:1.5}}>{item.desc}</div>
              </div>
              <button onClick={()=>showToast("Conteúdo aberto!")} style={{background:"none",border:"1px solid "+BRAND.navy,borderRadius:8,padding:"5px 10px",fontSize:11,color:BRAND.navy,cursor:"pointer",flexShrink:0}}>Ver</button>
            </div>
          ))}
        </div>
      )}

      {/* PROFILE */}
      {tab==="profile" && (
        <div style={{padding:"1.25rem"}}>
          <div style={card}>
            <div style={{display:"flex",alignItems:"center",gap:14,marginBottom:14}}>
              <div style={{width:52,height:52,borderRadius:"50%",background:BRAND.navyLight,border:"2px solid "+BRAND.navy,display:"flex",alignItems:"center",justifyContent:"center",fontSize:20,fontWeight:600,color:BRAND.navy}}>
                {firstName[0].toUpperCase()}
              </div>
              <div>
                <div style={{fontSize:15,fontWeight:600}}>{profile.name}</div>
                <div style={{fontSize:11,color:"#888",marginTop:2}}>🎯 {GOAL_LABELS[profile.goal]}</div>
                <div style={{fontSize:10,color:"#aaa",marginTop:2}}>Desde {new Date(profile.joinDate+"T12:00:00").toLocaleDateString("pt-BR",{month:"long",year:"numeric"})}</div>
              </div>
            </div>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,borderTop:"1px solid #f0f0f0",paddingTop:12}}>
              {[["Peso inicial",profile.weight?profile.weight+" kg":"—"],["Altura",profile.height?profile.height+" cm":"—"],["Nível",level.name],["Conquistas",unlocked.length+"/"+ACHIEVEMENTS.length]].map(c=>(
                <div key={c[0]} style={{background:"#f8f8f8",borderRadius:8,padding:"10px",textAlign:"center"}}>
                  <div style={{fontSize:10,color:"#888",marginBottom:3}}>{c[0]}</div>
                  <div style={{fontSize:14,fontWeight:500}}>{c[1]}</div>
                </div>
              ))}
            </div>
          </div>
          <div style={card}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
              <div style={{fontSize:12,fontWeight:500}}>Pontos por dia — 7 dias</div>
              <div style={{fontSize:11,color:BRAND.gold,fontWeight:500}}>{weekTotal} pts</div>
            </div>
            {weekDays.map(d=>{
              const pts=state.history[d]||0, pct=Math.round((pts/MAX_DAILY)*100), isToday=d===todayKey();
              const label=new Date(d+"T12:00:00").toLocaleDateString("pt-BR",{weekday:"short",day:"numeric",month:"short"});
              return (
                <div key={d} style={{display:"flex",alignItems:"center",gap:10,marginBottom:6}}>
                  <div style={{fontSize:10,color:isToday?BRAND.navy:"#888",width:94,fontWeight:isToday?600:400,textTransform:"capitalize"}}>{label}{isToday?" · hoje":""}</div>
                  <div style={{flex:1,height:7,background:"#f0f0f0",borderRadius:99,overflow:"hidden"}}>
                    <div style={{height:"100%",width:pct+"%",background:pct===100?"#1D9E75":BRAND.navy,borderRadius:99,opacity:0.8}}/>
                  </div>
                  <div style={{fontSize:10,color:"#aaa",width:28,textAlign:"right"}}>{pts}</div>
                </div>
              );
            })}
          </div>
          <div style={card}>
            <div style={{fontSize:12,fontWeight:500,marginBottom:10}}>Lembrete diário</div>
            <div style={{display:"flex",alignItems:"center",gap:10}}>
              <span style={{fontSize:16}}>🔔</span>
              <div style={{flex:1}}>
                <div style={{fontSize:12}}>{profile.notifEnabled?"Ativo":"Inativo"} · {profile.notifTime}</div>
                <div style={{fontSize:10,color:"#888",marginTop:2}}>Mensagem motivacional diária</div>
              </div>
              <input type="time" value={profile.notifTime} onChange={async e=>{
                const t=e.target.value;
                setProfile(p=>({...p,notifTime:t}));
                if(!profile.notifEnabled){const perm=await Notification.requestPermission();if(perm==="granted"){setProfile(p=>({...p,notifEnabled:true}));scheduleNotif(t,firstName);showToast("Lembrete ativado!");}}
                else{scheduleNotif(t,firstName);showToast("Horário atualizado!");}
              }} style={{fontSize:12,padding:"6px 10px",borderRadius:8,border:"1px solid #ddd",background:"#f8f8f8",cursor:"pointer"}}/>
            </div>
          </div>
          <div style={card}>
            <div style={{fontSize:12,fontWeight:500,marginBottom:10}}>{unlocked.length} conquistas desbloqueadas</div>
            <div style={{display:"flex",flexWrap:"wrap",gap:8}}>
              {ACHIEVEMENTS.map(a=>{const got=a.cond(state);return(
                <div key={a.id} title={a.label} style={{width:40,height:40,borderRadius:8,background:"#f8f8f8",display:"flex",alignItems:"center",justifyContent:"center",fontSize:20,filter:got?"none":"grayscale(1)",opacity:got?1:0.3,border:got?"1px solid #ddd":"1px solid #f0f0f0"}}>
                  {a.icon}
                </div>
              );})}
            </div>
          </div>
        </div>
      )}

      {/* Bottom nav */}
      <div style={{position:"fixed",bottom:0,left:"50%",transform:"translateX(-50%)",width:"100%",maxWidth:420,background:"#fff",borderTop:"1px solid #f0f0f0",display:"flex",padding:"6px 0 10px"}}>
        {TABS.map(([t,ic,lb])=>(
          <button key={t} onClick={()=>setTab(t)} style={{flex:1,background:"none",border:"none",cursor:"pointer",display:"flex",flexDirection:"column",alignItems:"center",gap:2,padding:"3px 0"}}>
            <span style={{fontSize:15}}>{ic}</span>
            <span style={{fontSize:8,color:tab===t?BRAND.navy:"#aaa",fontWeight:tab===t?600:400}}>{lb}</span>
          </button>
        ))}
      </div>
    </div>
  );
}