import { useState, useEffect, useRef, useCallback } from "react";

const nowISO   = () => new Date().toISOString();
const todayStr = () => new Date().toISOString().split("T")[0];
const fmtDT    = d  => new Date(d).toLocaleString("uz-UZ");
const fmtD     = d  => new Date(d).toLocaleDateString("uz-UZ");
const fmtTime  = d  => new Date(d).toLocaleTimeString("uz-UZ",{hour:"2-digit",minute:"2-digit"});
const avatarColor = name => {
  const cols = ["#3b82f6","#8b5cf6","#10b981","#f59e0b","#ef4444","#06b6d4","#ec4899"];
  let h = 0; for(let c of (name||"A")) h = c.charCodeAt(0)+h*31;
  return cols[Math.abs(h)%cols.length];
};
const CURRENCIES = {
  UZS:{ sym:"so'm", rate:1      },
  USD:{ sym:"$",    rate:0.000078},
  RUB:{ sym:"₽",    rate:0.0072 },
  EUR:{ sym:"€",    rate:0.000072},
};
const LS = {
  get:(k,d)=>{ try{ const v=localStorage.getItem(k); return v!=null?JSON.parse(v):d; }catch{ return d; }},
  set:(k,v)=>{ try{ localStorage.setItem(k,JSON.stringify(v)); }catch{} },
};


const SEED_MENU=[
  {id:1,name:"Osh (Palov)",cat:"food",price:35000,avail:true},
  {id:2,name:"Shashlik (2 tayoq)",cat:"food",price:28000,avail:true},
  {id:3,name:"Lag'mon",cat:"food",price:22000,avail:true},
  {id:4,name:"Manti (6 dona)",cat:"food",price:25000,avail:true},
  {id:5,name:"Qozon kabob",cat:"food",price:32000,avail:true},
  {id:6,name:"Mastava",cat:"food",price:18000,avail:true},
  {id:7,name:"Coca-Cola 0.5L",cat:"drink",price:8000,avail:true},
  {id:8,name:"Limonad",cat:"drink",price:12000,avail:true},
  {id:9,name:"Domlama choy",cat:"drink",price:6000,avail:true},
  {id:10,name:"Qovoq sharbati",cat:"drink",price:10000,avail:true},
  {id:11,name:"Halva",cat:"sweet",price:9000,avail:true},
  {id:12,name:"Tort (1 bo'lak)",cat:"sweet",price:15000,avail:true},
  {id:13,name:"Napolyeon",cat:"sweet",price:18000,avail:true},
];
const SEED_TABLES=[
  {id:1,name:"Stol 1",type:"regular",cap:4,status:"free"},
  {id:2,name:"Stol 2",type:"regular",cap:4,status:"free"},
  {id:3,name:"Stol 3",type:"regular",cap:6,status:"free"},
  {id:4,name:"Stol 4",type:"regular",cap:2,status:"free"},
  {id:5,name:"VIP Xona 1",type:"vip",cap:10,status:"free"},
  {id:6,name:"VIP Xona 2",type:"vip",cap:15,status:"free"},
];
const SEED_STOCK=[
  {id:1,name:"Go'sht (mol)",unit:"kg",qty:15,minQty:3,cost:85000},
  {id:2,name:"Guruch",unit:"kg",qty:20,minQty:5,cost:12000},
  {id:3,name:"Sabzi",unit:"kg",qty:8,minQty:2,cost:5000},
  {id:4,name:"Piyoz",unit:"kg",qty:10,minQty:2,cost:3000},
  {id:5,name:"Un",unit:"kg",qty:25,minQty:5,cost:7000},
  {id:6,name:"Yog'",unit:"l",qty:6,minQty:2,cost:22000},
  {id:7,name:"Coca-Cola (yashik)",unit:"dona",qty:3,minQty:2,cost:120000},
];

const uKey=(u,s)=>`rpos_${s}__${u}`;
const loadUserData=u=>{
  const mk=s=>uKey(u,s);
  if(localStorage.getItem(mk("menu"))===null){
    LS.set(mk("menu"),SEED_MENU); LS.set(mk("tables"),SEED_TABLES);
    LS.set(mk("orders"),{}); LS.set(mk("sales"),[]); LS.set(mk("books"),[]);
    LS.set(mk("stock"),SEED_STOCK); LS.set(mk("staff"),[]); LS.set(mk("customers"),[]);
    LS.set(mk("smena"),null); LS.set(mk("smenas"),[]); LS.set(mk("kitchen"),[]);
  }
  return {
    menu:LS.get(mk("menu"),SEED_MENU), tables:LS.get(mk("tables"),SEED_TABLES),
    orders:LS.get(mk("orders"),{}), sales:LS.get(mk("sales"),[]),
    books:LS.get(mk("books"),[]), stock:LS.get(mk("stock"),SEED_STOCK),
    staff:LS.get(mk("staff"),[]), customers:LS.get(mk("customers"),[]),
    smena:LS.get(mk("smena"),null), smenas:LS.get(mk("smenas"),[]),
    kitchen:LS.get(mk("kitchen"),[]),
  };
};

/* ─── SOUND ──────────────────────────────────────────────────────────────── */
const playBeep=(freq=440,dur=0.15,type="sine")=>{
  try{
    const ctx=new(window.AudioContext||window.webkitAudioContext)();
    const o=ctx.createOscillator(); const g=ctx.createGain();
    o.connect(g); g.connect(ctx.destination);
    o.frequency.value=freq; o.type=type;
    g.gain.setValueAtTime(0.3,ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001,ctx.currentTime+dur);
    o.start(ctx.currentTime); o.stop(ctx.currentTime+dur);
  }catch{}
};
const playSuccess=()=>{ playBeep(523,0.1); setTimeout(()=>playBeep(659,0.1),120); setTimeout(()=>playBeep(784,0.15),240); };
const playNotif  =()=>{ playBeep(440,0.12,"square"); };
const playError  =()=>{ playBeep(220,0.3,"sawtooth"); };

/* ─── ICONS ──────────────────────────────────────────────────────────────── */
const Ic=({n,s=16,c})=>{
  const paths={
    table:"M3 3h18v18H3zM3 9h18M3 15h18M9 3v18M15 3v18",
    food:"M18 8h1a4 4 0 0 1 0 8h-1M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8zM6 1v3M10 1v3M14 1v3",
    book:"M4 19.5A2.5 2.5 0 0 1 6.5 17H20M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z",
    chart:"M12 20V10M18 20V4M6 20v-4",
    plus:"M12 5v14M5 12h14",
    edit:"M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z",
    trash:"M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2",
    check:"M20 6L9 17l-5-5", x:"M18 6L6 18M6 6l12 12",
    logout:"M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9",
    eye:"M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",
    eyeoff:"M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24M1 1l22 22",
    receipt:"M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1-2-1zM8 8h8M8 12h8M8 16h4",
    phone:"M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 12a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.56 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z",
    trend:"M23 6L13.5 15.5 8.5 10.5 1 18M17 6h6v6",
    calendar:"M3 4h18v18H3zM16 2v4M8 2v4M3 10h18",
    user:"M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8z",
    users:"M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 7a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75",
    clock:"M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 6v6l4 2",
    box:"M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16zM3.27 6.96L12 12.01l8.73-5.05M12 22.08V12",
    kitchen:"M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2M7 2v20M21 15V2a5 5 0 0 0-5 5v6h3.5M16.5 2v13.5M19.5 15v7",
    smena:"M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 6v6l4 2",
    award:"M12 15a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM8.21 13.89L7 23l5-3 5 3-1.21-9.12",
    alert:"M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0zM12 9v4M12 17h.01",
    printer:"M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 14h12v8H6z",
    search:"M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z",
    minus:"M5 12h14",
    sun:"M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42M12 5a7 7 0 1 0 0 14A7 7 0 0 0 12 5z",
    moon:"M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z",
    volume:"M11 5L6 9H2v6h4l5 4V5zM19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07",
    ai:"M12 2a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2 2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM12 16a2 2 0 0 1 2 2v2a2 2 0 0 1-4 0v-2a2 2 0 0 1 2-2zM4 10a2 2 0 0 1 2-2h2a2 2 0 0 1 0 4H6a2 2 0 0 1-2-2zM16 10a2 2 0 0 1 2-2h2a2 2 0 0 1 0 4h-2a2 2 0 0 1-2-2z",
    mail:"M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2zM22 6l-10 7L2 6",
    cloud:"M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z",
    calculator:"M4 2h16a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM8 6h.01M12 6h.01M16 6h.01M8 10h.01M12 10h.01M16 10h.01M8 14h.01M12 14v4M16 14h.01M8 18h.01M16 18h.01",
    telegram:"M22 2L11 13M22 2L15 22l-4-9-9-4 20-7z",
    currency:"M12 2v20M17 5H9.5a3.5 3.5 0 1 0 0 7h5a3.5 3.5 0 1 1 0 7H6",
    zap:"M13 2L3 14h9l-1 8 10-12h-9l1-8z",
    qr:"M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h-3zM19 14h2v2h-2zM14 19h3v2h-3zM19 19h2v2h-2zM5 5h3v3H5zM16 5h3v3h-3zM5 16h3v3H5z",
  };
  if(n==="star") return <svg width={s} height={s} fill="currentColor" viewBox="0 0 24 24" style={{display:"inline",color:c}}><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>;
  return <svg width={s} height={s} fill="none" stroke={c||"currentColor"} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" style={{display:"inline",flexShrink:0}}><path d={paths[n]||""}/></svg>;
};

/* ─── THEME CSS ──────────────────────────────────────────────────────────── */
const getCSS=(dark)=>`
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
  *,*::before,*::after{box-sizing:border-box;margin:0;padding:0;}
  :root{
    --bg:${dark?"#05080f":"#f1f5f9"};
    --bg2:${dark?"#0a1628":"#e2e8f0"};
    --surface:${dark?"rgba(255,255,255,0.04)":"rgba(0,0,0,0.04)"};
    --surface2:${dark?"rgba(255,255,255,0.07)":"rgba(0,0,0,0.07)"};
    --border:${dark?"rgba(255,255,255,0.08)":"rgba(0,0,0,0.1)"};
    --border2:${dark?"rgba(255,255,255,0.14)":"rgba(0,0,0,0.18)"};
    --text1:${dark?"#f1f5f9":"#0f172a"};
    --text2:${dark?"#94a3b8":"#475569"};
    --text3:${dark?"#475569":"#94a3b8"};
    --card:${dark?"linear-gradient(135deg,rgba(255,255,255,0.06),rgba(255,255,255,0.02))":"linear-gradient(135deg,rgba(255,255,255,0.9),rgba(255,255,255,0.7))"};
    --card-hover:${dark?"linear-gradient(135deg,rgba(255,255,255,0.09),rgba(255,255,255,0.04))":"linear-gradient(135deg,rgba(255,255,255,1),rgba(255,255,255,0.85))"};
    --nav-bg:${dark?"rgba(5,8,15,0.82)":"rgba(255,255,255,0.85)"};
    --input-bg:${dark?"rgba(255,255,255,0.05)":"rgba(255,255,255,0.9)"};
    --modal-bg:${dark?"linear-gradient(135deg,rgba(15,31,61,0.97),rgba(10,22,40,0.98))":"linear-gradient(135deg,rgba(248,250,252,0.98),rgba(241,245,249,0.99))"};
    --accent:#8b5cf6;--accent2:#3b82f6;--green:#10b981;--amber:#f59e0b;--red:#ef4444;--cyan:#06b6d4;
    --font-d:'Plus Jakarta Sans',sans-serif;--font-b:'Inter',sans-serif;
    --r-sm:8px;--r-md:12px;--r-lg:16px;--r-xl:22px;
  }
  html,body,#root{height:100%;}
  body{font-family:var(--font-b);background:var(--bg);color:var(--text1);-webkit-font-smoothing:antialiased;overflow-x:hidden;transition:background .3s,color .3s;}
  ::-webkit-scrollbar{width:5px;height:5px;}
  ::-webkit-scrollbar-thumb{background:${dark?"rgba(255,255,255,0.1)":"rgba(0,0,0,0.15)"};border-radius:10px;}
  input,select,textarea{font-family:var(--font-b);outline:none;transition:border-color .2s,box-shadow .2s;}
  input:focus,select:focus,textarea:focus{border-color:rgba(139,92,246,.5)!important;box-shadow:0 0 0 3px rgba(139,92,246,.12)!important;}
  input::placeholder,textarea::placeholder{color:var(--text3);}
  select option{background:${dark?"#0f1f3d":"#fff"};color:var(--text1);}
  .bg-orbs{position:fixed;inset:0;pointer-events:none;z-index:0;overflow:hidden;}
  .orb{position:absolute;border-radius:50%;filter:blur(80px);opacity:${dark?".2":".08"};animation:orbFloat 12s ease-in-out infinite;}
  .orb-1{width:500px;height:500px;background:radial-gradient(circle,#3b82f6,transparent);top:-120px;left:-100px;}
  .orb-2{width:400px;height:400px;background:radial-gradient(circle,#8b5cf6,transparent);top:40%;right:-80px;animation-delay:-4s;}
  .orb-3{width:350px;height:350px;background:radial-gradient(circle,#06b6d4,transparent);bottom:-100px;left:35%;animation-delay:-8s;}
  @keyframes orbFloat{0%,100%{transform:translateY(0) scale(1);}50%{transform:translateY(-28px) scale(1.05);}}
  .glass{background:var(--surface);backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px);border:1px solid var(--border);border-radius:var(--r-lg);}
  .glass-deep{background:${dark?"rgba(10,22,40,0.65)":"rgba(255,255,255,0.7)"};backdrop-filter:blur(24px);-webkit-backdrop-filter:blur(24px);border:1px solid var(--border);border-radius:var(--r-lg);}
  .glass-card{background:var(--card);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);border:1px solid var(--border);border-radius:var(--r-lg);transition:all .25s cubic-bezier(.4,0,.2,1);}
  .glass-card:hover{background:var(--card-hover);border-color:rgba(139,92,246,.3);transform:translateY(-2px);box-shadow:0 12px 40px rgba(0,0,0,.25);}
  .btn{display:inline-flex;align-items:center;justify-content:center;gap:7px;border:none;border-radius:var(--r-sm);cursor:pointer;font-family:var(--font-b);font-weight:600;font-size:13px;transition:all .2s cubic-bezier(.4,0,.2,1);white-space:nowrap;letter-spacing:.01em;}
  .btn:active{transform:scale(.97);}
  .btn-primary{background:linear-gradient(135deg,#3b82f6,#8b5cf6);color:#fff;box-shadow:0 4px 20px rgba(139,92,246,.3);padding:10px 20px;}
  .btn-primary:hover{box-shadow:0 6px 28px rgba(139,92,246,.45);transform:translateY(-1px);}
  .btn-success{background:linear-gradient(135deg,#059669,#10b981);color:#fff;box-shadow:0 4px 20px rgba(16,185,129,.25);padding:10px 20px;}
  .btn-success:hover{transform:translateY(-1px);}
  .btn-ghost{background:var(--surface2);border:1px solid var(--border2);color:var(--text2);padding:10px 18px;}
  .btn-ghost:hover{color:var(--text1);}
  .btn-danger{background:rgba(244,63,94,.12);border:1px solid rgba(244,63,94,.2);color:#f87171;padding:8px 14px;}
  .btn-danger:hover{background:rgba(244,63,94,.22);}
  .btn-icon{background:var(--surface2);border:1px solid var(--border);color:var(--text2);padding:7px;border-radius:var(--r-sm);}
  .btn-icon:hover{color:var(--text1);}
  .btn-amber{background:rgba(245,158,11,.15);border:1px solid rgba(245,158,11,.25);color:#fbbf24;padding:8px 14px;}
  .navbar{position:sticky;top:0;z-index:200;height:60px;background:var(--nav-bg);backdrop-filter:blur(28px);-webkit-backdrop-filter:blur(28px);border-bottom:1px solid var(--border);display:flex;align-items:center;justify-content:space-between;padding:0 20px;gap:8px;}
  .nav-logo{font-family:var(--font-d);font-size:16px;font-weight:800;letter-spacing:-.5px;white-space:nowrap;}
  .nav-logo span{background:linear-gradient(90deg,#60a5fa,#a78bfa);-webkit-background-clip:text;-webkit-text-fill-color:transparent;}
  .nav-tabs{display:flex;gap:2px;overflow-x:auto;flex:1;justify-content:center;}
  .nav-tabs::-webkit-scrollbar{display:none;}
  .nav-tab{display:flex;align-items:center;gap:5px;padding:6px 10px;border-radius:8px;font-size:11.5px;font-weight:500;cursor:pointer;border:none;background:transparent;color:var(--text3);transition:all .2s;white-space:nowrap;font-family:var(--font-b);}
  .nav-tab:hover{color:var(--text1);background:var(--surface2);}
  .nav-tab.active{color:${dark?"#fff":"#1e1b4b"};background:rgba(139,92,246,.15);border:1px solid rgba(139,92,246,.25);}
  .badge{display:inline-flex;align-items:center;justify-content:center;min-width:16px;height:16px;padding:0 4px;border-radius:8px;font-size:9px;font-weight:700;}
  .dot{width:7px;height:7px;border-radius:50%;display:inline-block;}
  .dot-free{background:#10b981;box-shadow:0 0 6px rgba(16,185,129,.6);}
  .dot-busy{background:#f59e0b;box-shadow:0 0 6px rgba(245,158,11,.6);}
  .dot-reserve{background:#3b82f6;box-shadow:0 0 6px rgba(59,130,246,.6);}
  .table-card{position:relative;cursor:pointer;background:var(--card);backdrop-filter:blur(16px);border:1px solid var(--border);border-radius:var(--r-lg);padding:16px;transition:all .28s cubic-bezier(.4,0,.2,1);overflow:hidden;}
  .table-card::before{content:'';position:absolute;top:0;left:0;right:0;height:2px;background:linear-gradient(90deg,transparent,rgba(139,92,246,0),transparent);transition:background .3s;}
  .table-card:hover::before{background:linear-gradient(90deg,transparent,rgba(139,92,246,.6),transparent);}
  .table-card:hover{transform:translateY(-3px);border-color:rgba(139,92,246,.25);box-shadow:0 16px 48px rgba(0,0,0,.3);}
  .table-card.selected{border-color:rgba(139,92,246,.5);background:linear-gradient(135deg,rgba(139,92,246,.12),rgba(59,130,246,.06));box-shadow:0 0 0 2px rgba(139,92,246,.2);}
  .menu-item{cursor:pointer;border-radius:var(--r-md);background:var(--surface);border:1px solid var(--border);padding:12px;text-align:left;transition:all .22s;color:var(--text1);}
  .menu-item:hover{border-color:rgba(139,92,246,.25);transform:scale(1.02);}
  .menu-item:active{transform:scale(.98);}
  .field{width:100%;padding:10px 13px;background:var(--input-bg);border:1px solid var(--border2);border-radius:var(--r-sm);color:var(--text1);font-size:13px;}
  .field-label{font-size:11px;color:var(--text2);margin-bottom:5px;font-weight:500;letter-spacing:.02em;}
  .order-row{display:flex;align-items:center;gap:7px;padding:8px 0;border-bottom:1px solid var(--border);}
  .order-row:last-child{border-bottom:none;}
  .stat-card{background:var(--card);backdrop-filter:blur(20px);border:1px solid var(--border);border-radius:var(--r-lg);padding:20px;position:relative;overflow:hidden;transition:transform .2s,box-shadow .2s;}
  .stat-card:hover{transform:translateY(-2px);box-shadow:0 12px 40px rgba(0,0,0,.25);}
  .modal-overlay{position:fixed;inset:0;z-index:900;background:rgba(0,0,0,.7);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;animation:fadeIn .18s ease;padding:16px;}
  .modal-box{background:var(--modal-bg);backdrop-filter:blur(32px);border:1px solid var(--border);border-radius:var(--r-xl);padding:28px;width:100%;max-height:90vh;overflow-y:auto;animation:slideUp .22s cubic-bezier(.34,1.56,.64,1);box-shadow:0 32px 80px rgba(0,0,0,.5);}
  .modal-title{font-family:var(--font-d);font-size:17px;font-weight:700;color:var(--text1);margin-bottom:20px;}
  .toast{position:fixed;top:16px;right:16px;z-index:9999;padding:12px 18px;border-radius:var(--r-md);font-size:12px;font-weight:600;display:flex;align-items:center;gap:8px;animation:toastIn .3s cubic-bezier(.34,1.56,.64,1);box-shadow:0 8px 32px rgba(0,0,0,.4);max-width:320px;}
  .toast-success{background:linear-gradient(135deg,rgba(5,150,105,.95),rgba(16,185,129,.9));border:1px solid rgba(52,211,153,.3);color:#fff;}
  .toast-error{background:linear-gradient(135deg,rgba(190,18,60,.95),rgba(244,63,94,.9));border:1px solid rgba(252,165,165,.3);color:#fff;}
  .toast-info{background:linear-gradient(135deg,rgba(30,64,175,.95),rgba(59,130,246,.9));border:1px solid rgba(147,197,253,.3);color:#fff;}
  .receipt-wrap{background:#fff;color:#111;font-family:'Courier New',monospace;border-radius:var(--r-lg);padding:26px;max-width:360px;width:90%;}
  .receipt-dashes{border-top:1px dashed #ccc;margin:12px 0;}
  .pill{padding:6px 14px;border-radius:20px;font-size:12px;font-weight:600;cursor:pointer;border:1px solid var(--border);background:var(--surface);color:var(--text2);transition:all .18s;}
  .pill:hover{color:var(--text1);}
  .pill.active{background:linear-gradient(135deg,rgba(139,92,246,.2),rgba(59,130,246,.15));border-color:rgba(139,92,246,.4);color:#c4b5fd;}
  .section-title{font-family:var(--font-d);font-size:20px;font-weight:800;letter-spacing:-.5px;color:var(--text1);}
  .divider{height:1px;background:var(--border);margin:12px 0;}
  .pay-pill{flex:1;padding:6px 0;border-radius:7px;font-size:11px;font-weight:600;cursor:pointer;border:1px solid var(--border);background:var(--surface);color:var(--text3);transition:all .18s;text-align:center;font-family:var(--font-b);}
  .pay-pill.active{background:linear-gradient(135deg,rgba(59,130,246,.2),rgba(139,92,246,.15));border-color:rgba(59,130,246,.4);color:#93c5fd;}
  .vip-badge{font-size:9px;font-weight:700;letter-spacing:.05em;padding:2px 7px;border-radius:4px;background:rgba(251,191,36,.15);border:1px solid rgba(251,191,36,.25);color:#fbbf24;}
  .booking-card{background:var(--card);border:1px solid var(--border);border-radius:var(--r-lg);padding:16px 20px;display:flex;justify-content:space-between;align-items:center;gap:12px;transition:all .2s;}
  .booking-card:hover{border-color:rgba(139,92,246,.2);}
  .auth-screen{min-height:100vh;background:var(--bg);display:flex;align-items:center;justify-content:center;}
  .auth-card{width:100%;max-width:430px;background:var(--card);backdrop-filter:blur(32px);border:1px solid var(--border);border-radius:24px;padding:36px 32px;box-shadow:0 32px 80px rgba(0,0,0,.35);animation:slideUp .4s cubic-bezier(.34,1.4,.64,1);}
  .page-enter{animation:slideUp .26s cubic-bezier(.4,0,.2,1);}
  .kitchen-item{background:linear-gradient(135deg,rgba(245,158,11,.1),rgba(234,88,12,.05));border:1px solid rgba(245,158,11,.2);border-radius:var(--r-lg);padding:15px;animation:slideUp .3s ease;}
  .kitchen-item.ready{background:linear-gradient(135deg,rgba(16,185,129,.1),rgba(5,150,105,.05));border-color:rgba(16,185,129,.3);}
  .progress-bar{height:4px;border-radius:2px;background:var(--border);overflow:hidden;margin-top:5px;}
  .progress-fill{height:100%;border-radius:2px;transition:width .5s ease;}
  .customer-row{display:flex;align-items:center;gap:11px;padding:12px 18px;border-bottom:1px solid var(--border);transition:background .15s;cursor:pointer;}
  .customer-row:hover{background:var(--surface);}
  .avatar{width:36px;height:36px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:14px;font-weight:700;flex-shrink:0;}
  .tab-btn{padding:6px 14px;border-radius:7px;font-size:12px;font-weight:500;cursor:pointer;border:1px solid var(--border);background:var(--surface);color:var(--text2);transition:all .18s;font-family:var(--font-b);}
  .tab-btn:hover{color:var(--text1);}
  .tab-btn.active{background:rgba(139,92,246,.15);border-color:rgba(139,92,246,.35);color:#c4b5fd;}
  .smena-active{background:linear-gradient(135deg,rgba(16,185,129,.08),rgba(5,150,105,.04))!important;border-color:rgba(16,185,129,.25)!important;}
  .stock-low{border-color:rgba(244,63,94,.3)!important;}
  .stock-ok{border-color:rgba(16,185,129,.2)!important;}
  .ai-glow{box-shadow:0 0 30px rgba(139,92,246,.2),0 0 60px rgba(59,130,246,.1);}
  .ai-card{background:linear-gradient(135deg,rgba(139,92,246,.1),rgba(59,130,246,.06));border:1px solid rgba(139,92,246,.25);border-radius:var(--r-lg);padding:18px;}
  .forecast-bar{border-radius:4px 4px 0 0;background:linear-gradient(180deg,rgba(139,92,246,.6),rgba(59,130,246,.4));transition:height .7s cubic-bezier(.4,0,.2,1);min-height:4px;}
  .hot-cell{border-radius:4px;display:flex;align-items:center;justify-content:center;font-size:9px;font-weight:600;transition:all .2s;cursor:default;}
  /* QR kod uslubi */
  .qr-container{display:flex;justify-content:center;padding:16px;background:var(--surface);border-radius:var(--r-lg);border:1px solid var(--border);}
  .qr-container canvas{max-width:100%;height:auto;border-radius:8px;}
  @keyframes fadeIn{from{opacity:0;}to{opacity:1;}}
  @keyframes slideUp{from{opacity:0;transform:translateY(20px) scale(.97);}to{opacity:1;transform:translateY(0) scale(1);}}
  @keyframes toastIn{from{opacity:0;transform:translateX(60px) scale(.9);}to{opacity:1;transform:translateX(0) scale(1);}}
  @keyframes pulse{0%,100%{opacity:1;}50%{opacity:.5;}}
  @keyframes spin{from{transform:rotate(0deg);}to{transform:rotate(360deg);}}
  @keyframes aiPulse{0%,100%{box-shadow:0 0 20px rgba(139,92,246,.3);}50%{box-shadow:0 0 40px rgba(139,92,246,.6),0 0 80px rgba(59,130,246,.3);}}
  @media(max-width:768px){
    .navbar{padding:0 12px;height:56px;}
    .nav-tabs{gap:1px;}
    .nav-tab{padding:5px 8px;font-size:10px;}
    .nav-tab span.label{display:none;}
    .section-title{font-size:17px;}
    .modal-box{padding:20px;}
  }
  @media print{.no-print{display:none!important;}}
`;

/* ─── RECEIPT ─────────────────────────────────────────────────────────────── */
function ReceiptModal({rec,onClose,currency="UZS"}){
  if(!rec) return null;
  const cur=CURRENCIES[currency];
  const fmt=v=> currency==="UZS" ? v.toLocaleString("uz-UZ")+" so'm" : (v*cur.rate).toFixed(2)+" "+cur.sym;
  return(
    <div className="modal-overlay no-print" onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div className="receipt-wrap">
        <div style={{textAlign:"center",marginBottom:13}}>
          <div style={{fontSize:28}}>🧾</div>
          <div style={{fontSize:15,fontWeight:700,letterSpacing:2,marginTop:5}}>RESTORAN CHEKi</div>
          <div style={{fontSize:11,color:"#666",marginTop:2}}>{rec.restaurant}</div>
          <div className="receipt-dashes"/>
          <div style={{fontSize:10,color:"#777"}}>№ {rec.id} · {fmtDT(rec.date)}</div>
          <div style={{fontSize:10,color:"#777"}}>Stol: {rec.tableName} · Kassir: {rec.cashier}</div>
        </div>
        <div className="receipt-dashes"/>
        {rec.items.map((it,i)=>(
          <div key={i} style={{display:"flex",justifyContent:"space-between",fontSize:12,marginBottom:4}}>
            <span>{it.name} × {it.qty}</span><span style={{fontWeight:600}}>{fmt(it.price*it.qty)}</span>
          </div>
        ))}
        <div className="receipt-dashes"/>
        <div style={{display:"flex",justifyContent:"space-between",fontSize:12,marginBottom:4}}><span>Jami:</span><span>{fmt(rec.subtotal)}</span></div>
        {rec.discount>0&&<div style={{display:"flex",justifyContent:"space-between",fontSize:12,color:"#e74c3c",marginBottom:4}}><span>Chegirma ({rec.discount}%):</span><span>-{fmt(rec.subtotal*rec.discount/100)}</span></div>}
        <div style={{display:"flex",justifyContent:"space-between",fontSize:15,fontWeight:700,marginTop:7}}><span>TO'LOV:</span><span>{fmt(rec.total)}</span></div>
        <div className="receipt-dashes"/>
        <div style={{textAlign:"center",fontSize:11,color:"#777"}}><div>To'lov: {rec.payType} · {currency}</div><div style={{marginTop:7}}>✨ Rahmat! ✨</div></div>
        <div style={{display:"flex",gap:7,marginTop:15}}>
          <button onClick={()=>window.print()} style={{flex:1,padding:"9px",background:"#1a3a6b",color:"#fff",border:"none",borderRadius:7,cursor:"pointer",fontWeight:700,fontSize:12}}>🖨️ Chop etish</button>
          <button onClick={onClose} style={{flex:1,padding:"9px",background:"#eee",color:"#333",border:"none",borderRadius:7,cursor:"pointer",fontWeight:700,fontSize:12}}>✕ Yopish</button>
        </div>
      </div>
    </div>
  );
}

function Modal({open,onClose,title,width=420,children}){
  if(!open) return null;
  return(
    <div className="modal-overlay" onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div className="modal-box" style={{maxWidth:width}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20}}>
          <div className="modal-title">{title}</div>
          <button className="btn btn-icon" onClick={onClose}><Ic n="x" s={15}/></button>
        </div>
        {children}
      </div>
    </div>
  );
}
function Field({label,children,style={}}){
  return <div style={{marginBottom:13,...style}}>{label&&<div className="field-label">{label}</div>}{children}</div>;
}

/* ═══ AUTH ═══════════════════════════════════════════════════════════════════ */
function AuthScreen({onAuth,dark}){
  const [mode,setMode]=useState("login");
  const [form,setForm]=useState({restaurant:"",owner:"",username:"",password:""});
  const [err,setErr]=useState("");
  const [showP,setShowP]=useState(false);
  const accounts=LS.get("rpos_accounts",[]);
  const sf=k=>e=>setForm(f=>({...f,[k]:e.target.value}));
  const submit=()=>{
    setErr("");
    if(mode==="register"){
      if(!form.restaurant||!form.owner||!form.username||!form.password) return setErr("Barcha maydonlarni to'ldiring");
      if(accounts.find(a=>a.username===form.username)) return setErr("Bu username band");
      const acc={...form,createdAt:nowISO()};
      const mk=s=>`rpos_${s}__${acc.username}`;
      LS.set("rpos_accounts",[...accounts,acc]);
      LS.set(mk("menu"),SEED_MENU); LS.set(mk("tables"),SEED_TABLES);
      LS.set(mk("orders"),{}); LS.set(mk("sales"),[]); LS.set(mk("books"),[]);
      LS.set(mk("stock"),SEED_STOCK); LS.set(mk("staff"),[]); LS.set(mk("customers"),[]);
      LS.set(mk("smena"),null); LS.set(mk("smenas"),[]); LS.set(mk("kitchen"),[]);
      onAuth(acc);
    } else {
      const acc=accounts.find(a=>a.username===form.username&&a.password===form.password);
      if(!acc) return setErr("Username yoki parol noto'g'ri");
      onAuth(acc);
    }
  };
  return(
    <div className="auth-screen">
      <div className="bg-orbs no-print"><div className="orb orb-1"/><div className="orb orb-2"/><div className="orb orb-3"/></div>
      <div className="auth-card" style={{position:"relative",zIndex:1}}>
        <div style={{textAlign:"center",marginBottom:24}}>
          <div style={{width:58,height:58,borderRadius:16,background:"linear-gradient(135deg,#3b82f6,#8b5cf6)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:25,margin:"0 auto 12px",boxShadow:"0 8px 30px rgba(139,92,246,.4)"}}>🍽️</div>
          <div style={{fontFamily:"var(--font-d)",fontSize:23,fontWeight:900,letterSpacing:"-.5px",color:"var(--text1)"}}>RestoPOS <span style={{fontSize:12,fontWeight:400,color:"var(--text2)"}}>v3.0</span></div>
          <div style={{fontSize:12,color:"var(--text3)",marginTop:3}}>Professional Restoran Kassa Tizimi</div>
        </div>
        <div style={{display:"flex",background:"var(--surface)",borderRadius:9,padding:3,marginBottom:22,border:"1px solid var(--border)"}}>
          {[["login","Kirish"],["register","Ro'yxatdan o'tish"]].map(([m,l])=>(
            <button key={m} onClick={()=>{setMode(m);setErr("");}} style={{flex:1,padding:"8px",border:"none",borderRadius:7,background:mode===m?"rgba(139,92,246,.2)":"transparent",color:mode===m?"#c4b5fd":"var(--text3)",cursor:"pointer",fontWeight:600,fontSize:12,fontFamily:"var(--font-b)"}}>
              {l}
            </button>
          ))}
        </div>
        {mode==="register"&&<>
          <Field label="Restoran nomi"><input className="field" placeholder="Samarqand Oshxonasi" value={form.restaurant} onChange={sf("restaurant")}/></Field>
          <Field label="Ism Familiya"><input className="field" placeholder="Alisher Karimov" value={form.owner} onChange={sf("owner")}/></Field>
        </>}
        <Field label="Username"><input className="field" placeholder="username" value={form.username} onChange={sf("username")}/></Field>
        <Field label="Parol">
          <div style={{position:"relative"}}>
            <input type={showP?"text":"password"} className="field" placeholder="••••••••" value={form.password} onChange={sf("password")} onKeyDown={e=>e.key==="Enter"&&submit()} style={{paddingRight:40}}/>
            <button onClick={()=>setShowP(!showP)} style={{position:"absolute",right:11,top:"50%",transform:"translateY(-50%)",background:"none",border:"none",color:"var(--text3)",cursor:"pointer",display:"flex"}}><Ic n={showP?"eyeoff":"eye"} s={14}/></button>
          </div>
        </Field>
        {err&&<div style={{background:"rgba(244,63,94,.12)",border:"1px solid rgba(244,63,94,.25)",borderRadius:7,padding:"9px 13px",fontSize:12,color:"#fca5a5",marginBottom:13}}>{err}</div>}
        <button className="btn btn-primary" onClick={submit} style={{width:"100%",padding:"12px",fontSize:13,justifyContent:"center"}}>
          {mode==="login"?"🔐 Kirish":"✨ Ro'yxatdan o'tish"}
        </button>
      </div>
    </div>
  );
}

/* ═══ MAIN APP ════════════════════════════════════════════════════════════════ */
export default function App(){
  const [dark,setDark]=useState(()=>LS.get("rpos_dark",true));
  const [soundOn,setSoundOn]=useState(()=>LS.get("rpos_sound",true));
  const [currency,setCurrency]=useState(()=>LS.get("rpos_currency","UZS"));
  const [user,setUser]=useState(()=>LS.get("rpos_me",null));
  const [page,setPage]=useState("tables");
  const [toast,setToast]=useState(null);
  const [receipt,setReceipt]=useState(null);
  const [menu,setMenu]=useState([]);
  const [tables,setTables]=useState([]);
  const [orders,setOrders]=useState({});
  const [sales,setSales]=useState([]);
  const [books,setBooks]=useState([]);
  const [stock,setStock]=useState([]);
  const [staff,setStaff]=useState([]);
  const [customers,setCustomers]=useState([]);
  const [smena,setSmena]=useState(null);
  const [smenas,setSmenas]=useState([]);
  const [kitchen,setKitchen]=useState([]);

  useEffect(()=>{
    const el=document.createElement("style");
    el.id="rpos-css";
    el.textContent=getCSS(dark);
    document.head.appendChild(el);
    return()=>el.remove();
  },[dark]);

  useEffect(()=>{
    if(!user) return;
    const d=loadUserData(user.username);
    setMenu(d.menu); setTables(d.tables); setOrders(d.orders);
    setSales(d.sales); setBooks(d.books); setStock(d.stock);
    setStaff(d.staff); setCustomers(d.customers);
    setSmena(d.smena); setSmenas(d.smenas); setKitchen(d.kitchen);
  },[user?.username]);

  const login=acc=>{LS.set("rpos_me",acc);setUser(acc);};
  const logout=()=>{LS.set("rpos_me",null);setUser(null);setPage("tables");};

  const notify=(msg,type="success")=>{
    setToast({msg,type});
    if(soundOn){ if(type==="success") playSuccess(); else if(type==="error") playError(); else playNotif(); }
    setTimeout(()=>setToast(null),3400);
  };

  const toggleDark=()=>{ const n=!dark; setDark(n); LS.set("rpos_dark",n); };
  const toggleSound=()=>{ const n=!soundOn; setSoundOn(n); LS.set("rpos_sound",n); };
  const changeCurrency=c=>{ setCurrency(c); LS.set("rpos_currency",c); };

  const mk=s=>uKey(user?.username||"",s);
  const saveMenu     =d=>{setMenu(d);      LS.set(mk("menu"),d);};
  const saveTables   =d=>{setTables(d);    LS.set(mk("tables"),d);};
  const saveOrders   =d=>{setOrders(d);    LS.set(mk("orders"),d);};
  const saveSales    =d=>{setSales(d);     LS.set(mk("sales"),d);};
  const saveBooks    =d=>{setBooks(d);     LS.set(mk("books"),d);};
  const saveStock    =d=>{setStock(d);     LS.set(mk("stock"),d);};
  const saveStaff    =d=>{setStaff(d);     LS.set(mk("staff"),d);};
  const saveCustomers=d=>{setCustomers(d); LS.set(mk("customers"),d);};
  const saveSmena    =d=>{setSmena(d);     LS.set(mk("smena"),d);};
  const saveSmenas   =d=>{setSmenas(d);    LS.set(mk("smenas"),d);};
  const saveKitchen  =d=>{setKitchen(d);   LS.set(mk("kitchen"),d);};

  const money=n=>{
    const cur=CURRENCIES[currency];
    if(currency==="UZS") return new Intl.NumberFormat("uz-UZ").format(Math.round(n||0))+" so'm";
    return ((n||0)*cur.rate).toFixed(2)+" "+cur.sym;
  };

  if(!user) return <><style>{getCSS(dark)}</style><AuthScreen onAuth={login} dark={dark}/></>;

  const lowStock =stock.filter(s=>s.qty<=s.minQty).length;
  const newKitch =kitchen.filter(k=>k.status==="new").length;
  const activeBr =books.filter(b=>b.status==="active").length;

  const sp={menu,tables,orders,sales,books,stock,staff,customers,smena,smenas,kitchen,
    user,dark,currency,money,
    saveMenu,saveTables,saveOrders,saveSales,saveBooks,
    saveStock,saveStaff,saveCustomers,saveSmena,saveSmenas,saveKitchen,
    notify,setReceipt,setPage};

  const navItems=[
    {id:"tables",  icon:"table",      label:"Stollar"},
    {id:"menu",    icon:"food",       label:"Menyu"},
    {id:"booking", icon:"calendar",   label:"Bron"},
    {id:"kitchen", icon:"kitchen",    label:"Oshxona"},
    {id:"stock",   icon:"box",        label:"Ombor"},
    {id:"staff",   icon:"users",      label:"Xodimlar"},
    {id:"customers",icon:"user",      label:"Mijozlar"},
    {id:"smena",   icon:"smena",      label:"Smena"},
    {id:"ai",      icon:"ai",         label:"AI"},
    {id:"stats",   icon:"chart",      label:"Daromad"},
    {id:"settings",icon:"calculator", label:"Sozlamalar"},
    {id:"qrmenu",  icon:"qr",         label:"QR Menyu"},
  ];

  return(
    <div style={{minHeight:"100vh",background:"var(--bg)",position:"relative"}}>
      <div className="bg-orbs no-print"><div className="orb orb-1"/><div className="orb orb-2"/><div className="orb orb-3"/></div>
      {toast&&<div className={`toast toast-${toast.type} no-print`}>{toast.type==="success"?"✓":toast.type==="error"?"✕":"ℹ"} {toast.msg}</div>}
      <ReceiptModal rec={receipt} onClose={()=>setReceipt(null)} currency={currency}/>

      <nav className="navbar no-print">
        <div style={{display:"flex",alignItems:"center",gap:9,flexShrink:0}}>
          <div style={{width:32,height:32,borderRadius:9,background:"linear-gradient(135deg,#3b82f6,#8b5cf6)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:15}}>🍽️</div>
          <div style={{display:"flex",flexDirection:"column"}}>
            <div className="nav-logo">{user.restaurant||<span>Resto<span>POS</span></span>}</div>
            <div style={{fontSize:9,color:"var(--text3)",marginTop:-1}}>{user.owner}</div>
          </div>
          {smena&&<div style={{marginLeft:6,padding:"3px 8px",background:"rgba(16,185,129,.12)",border:"1px solid rgba(16,185,129,.25)",borderRadius:5,fontSize:10,color:"#34d399"}}><span className="dot dot-free" style={{marginRight:4}}/>{smena.staffName}</div>}
        </div>

        <div className="nav-tabs">
          {navItems.map(t=>(
            <button key={t.id} className={`nav-tab ${page===t.id?"active":""}`} onClick={()=>setPage(t.id)}>
              <Ic n={t.icon} s={13}/> <span className="label">{t.label}</span>
              {t.id==="booking"  &&activeBr>0   &&<span className="badge" style={{background:"#ef4444",color:"#fff"}}>{activeBr}</span>}
              {t.id==="stock"    &&lowStock>0    &&<span className="badge" style={{background:"#f59e0b",color:"#000"}}>{lowStock}</span>}
              {t.id==="kitchen"  &&newKitch>0    &&<span className="badge" style={{background:"#8b5cf6",color:"#fff"}}>{newKitch}</span>}
            </button>
          ))}
        </div>

        <div style={{display:"flex",gap:5,flexShrink:0}}>
          <button className="btn btn-icon" onClick={toggleSound} title={soundOn?"Ovoz o'chirish":"Ovoz yoqish"} style={{padding:"6px"}}><Ic n={soundOn?"volume":"moon"} s={13}/></button>
          <button className="btn btn-icon" onClick={toggleDark}  title={dark?"Yorug' rejim":"Qorong'u rejim"}   style={{padding:"6px"}}><Ic n={dark?"sun":"moon"} s={13}/></button>
          <button className="btn btn-ghost" onClick={logout} style={{padding:"6px 11px",fontSize:11}}><Ic n="logout" s={12}/></button>
        </div>
      </nav>

      <div style={{maxWidth:1400,margin:"0 auto",padding:"22px 18px",position:"relative",zIndex:1}}>
        {page==="tables"    &&<TablesPage    {...sp}/>}
        {page==="menu"      &&<MenuPage      {...sp}/>}
        {page==="booking"   &&<BookingPage   {...sp}/>}
        {page==="kitchen"   &&<KitchenPage   {...sp}/>}
        {page==="stock"     &&<StockPage     {...sp}/>}
        {page==="staff"     &&<StaffPage     {...sp}/>}
        {page==="customers" &&<CustomersPage {...sp}/>}
        {page==="smena"     &&<SmenaPage     {...sp}/>}
        {page==="ai"        &&<AIPage        {...sp}/>}
        {page==="stats"     &&<StatsPage     {...sp}/>}
        {page==="settings"  &&<SettingsPage  {...sp} dark={dark} soundOn={soundOn} currency={currency} toggleDark={toggleDark} toggleSound={toggleSound} changeCurrency={changeCurrency}/>}
        {page==="qrmenu"    &&<QRMenuPage    {...sp}/>}
      </div>
    </div>
  );
}

/* ═══ TABLES ══════════════════════════════════════════════════════════════════ */
function TablesPage(p){
  const {menu,tables,orders,sales,staff,smena,user,money,saveTables,saveOrders,saveSales,saveKitchen,kitchen,notify,setReceipt}=p;
  const [sel,setSel]=useState(null);
  const [cat,setCat]=useState("all");
  const [disc,setDisc]=useState(0);
  const [payT,setPayT]=useState("Naqd");
  const [showAddT,setShowAddT]=useState(false);
  const [tForm,setTForm]=useState({name:"",type:"regular",cap:4});
  const [selStaff,setSelStaff]=useState("");

  const ord=id=>orders[id]||[];
  const sub=id=>ord(id).reduce((s,o)=>s+o.price*o.qty,0);
  const total=id=>{const s=sub(id);return s-s*disc/100;};

  const addItem=(tId,item)=>{
    const o=[...ord(tId)];const i=o.findIndex(x=>x.id===item.id);
    if(i>=0) o[i]={...o[i],qty:o[i].qty+1}; else o.push({...item,qty:1});
    saveOrders({...orders,[tId]:o});
    if(tables.find(t=>t.id===tId)?.status==="free") saveTables(tables.map(t=>t.id===tId?{...t,status:"occupied"}:t));
    const exist=kitchen.find(k=>k.tableId===tId&&k.itemId===item.id&&k.status==="new");
    if(!exist) saveKitchen([...kitchen,{id:Date.now(),tableId:tId,tableName:tables.find(t=>t.id===tId)?.name,itemId:item.id,itemName:item.name,qty:1,status:"new",time:nowISO()}]);
    else saveKitchen(kitchen.map(k=>k.id===exist.id?{...k,qty:k.qty+1}:k));
  };
  const removeItem=(tId,itemId)=>{
    const o=ord(tId).map(x=>x.id===itemId?{...x,qty:x.qty-1}:x).filter(x=>x.qty>0);
    saveOrders({...orders,[tId]:o});
    if(!o.length) saveTables(tables.map(t=>t.id===tId?{...t,status:"free"}:t));
  };
  const checkout=tId=>{
    const o=ord(tId); if(!o.length) return notify("Buyurtma bo'sh!","error");
    const tb=tables.find(t=>t.id===tId);
    const s=sub(tId);const tt=total(tId);
    const st=staff.find(sf=>sf.id===+selStaff);
    const rec={id:"CHK-"+Date.now(),date:nowISO(),tableId:tId,tableName:tb?.name,items:o,subtotal:s,discount:disc,total:tt,payType:payT,restaurant:user.restaurant,cashier:user.owner,staffId:st?.id,staffName:st?.name,hour:new Date().getHours()};
    saveSales([...sales,rec]);
    const upd={...orders};delete upd[tId];saveOrders(upd);
    saveTables(tables.map(t=>t.id===tId?{...t,status:"free"}:t));
    saveKitchen(kitchen.filter(k=>k.tableId!==tId));
    setDisc(0);setSel(null);setReceipt(rec);notify("To'lov qabul qilindi! ✅");
  };
  const addTable=()=>{
    if(!tForm.name) return notify("Nom kiriting","error");
    saveTables([...tables,{...tForm,id:Date.now(),cap:+tForm.cap,status:"free"}]);
    setShowAddT(false);setTForm({name:"",type:"regular",cap:4});notify("Qo'shildi");
  };
  const filtered=menu.filter(m=>(cat==="all"||m.cat===cat)&&m.avail);
  const sdot=s=>s==="free"?"dot-free":s==="occupied"?"dot-busy":"dot-reserve";
  const slbl=s=>s==="free"?"Bo'sh":s==="occupied"?"Band":"Bron";
  const sclr=s=>s==="free"?"#10b981":s==="occupied"?"#f59e0b":"#3b82f6";

  return(
    <div className="page-enter">
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20}}>
        <div><div className="section-title">Stollar & VIP Xonalar</div><div style={{fontSize:12,color:"var(--text3)",marginTop:2}}>{tables.filter(t=>t.status==="free").length} bo'sh · {tables.filter(t=>t.status==="occupied").length} band</div></div>
        <button className="btn btn-primary" onClick={()=>setShowAddT(true)}><Ic n="plus" s={13}/> Stol qo'shish</button>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(155px,1fr))",gap:10,marginBottom:22}}>
        {tables.map(t=>{
          const o=ord(t.id);const isS=sel?.id===t.id;
          const kn=kitchen.filter(k=>k.tableId===t.id&&k.status==="new").length;
          return(
            <div key={t.id} className={`table-card ${isS?"selected":""}`} onClick={()=>setSel(isS?null:t)}>
              {t.type==="vip"&&<div style={{position:"absolute",top:8,right:8}}><span className="vip-badge">VIP</span></div>}
              {kn>0&&<div style={{position:"absolute",top:8,left:8,background:"rgba(245,158,11,.2)",border:"1px solid rgba(245,158,11,.4)",borderRadius:4,padding:"1px 6px",fontSize:9,color:"#fbbf24",fontWeight:700}}>🍳{kn}</div>}
              <div style={{fontSize:24,marginBottom:8}}>{t.type==="vip"?"👑":"🪑"}</div>
              <div style={{fontFamily:"var(--font-d)",fontWeight:700,fontSize:13,marginBottom:2}}>{t.name}</div>
              <div style={{fontSize:11,color:"var(--text3)",marginBottom:6}}>{t.cap} kishi</div>
              <div style={{display:"flex",alignItems:"center",gap:5}}><span className={`dot ${sdot(t.status)}`}/><span style={{fontSize:11,color:sclr(t.status),fontWeight:500}}>{slbl(t.status)}</span></div>
              {o.length>0&&<div style={{marginTop:6,fontSize:11,color:"#fbbf24",fontWeight:600}}>{o.length} taom · {money(sub(t.id))}</div>}
              <button className="btn btn-icon" onClick={e=>{e.stopPropagation();if(window.confirm("O'chirilsinmi?"))saveTables(tables.filter(x=>x.id!==t.id));}} style={{position:"absolute",bottom:8,right:8,width:22,height:22,padding:0,borderRadius:5}}><Ic n="trash" s={10}/></button>
            </div>
          );
        })}
      </div>

      {sel&&(
        <div className="glass-deep page-enter" style={{padding:20}}>
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:16}}>
            <div><div style={{fontFamily:"var(--font-d)",fontWeight:700,fontSize:16,color:"#c4b5fd"}}>{sel.name}</div><div style={{fontSize:11,color:"var(--text3)",marginTop:1}}>Buyurtma</div></div>
            <button className="btn btn-icon" onClick={()=>setSel(null)}><Ic n="x" s={14}/></button>
          </div>
          <div style={{display:"flex",gap:7,marginBottom:13,flexWrap:"wrap"}}>
            {[["all","🍽️ Barchasi"],["food","🥘 Taomlar"],["drink","🥤 Ichimliklar"],["sweet","🍰 Shirinliklar"]].map(([v,l])=>(
              <button key={v} className={`pill ${cat===v?"active":""}`} onClick={()=>setCat(v)}>{l}</button>
            ))}
          </div>
          <div style={{display:"grid",gridTemplateColumns:"3fr 2fr",gap:14}}>
            <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(130px,1fr))",gap:7,maxHeight:300,overflowY:"auto",paddingRight:3}}>
              {filtered.map(m=>(
                <button key={m.id} className="menu-item" onClick={()=>addItem(sel.id,m)}>
                  <div style={{fontSize:18,marginBottom:5}}>{m.cat==="food"?"🥘":m.cat==="drink"?"🥤":"🍰"}</div>
                  <div style={{fontSize:12,fontWeight:600,lineHeight:1.3,marginBottom:3}}>{m.name}</div>
                  <div style={{fontSize:11,color:"#60a5fa",fontWeight:600}}>{money(m.price)}</div>
                </button>
              ))}
            </div>
            <div style={{background:"rgba(0,0,0,.2)",borderRadius:12,padding:14}}>
              <div style={{fontSize:12,fontWeight:700,color:"#fbbf24",marginBottom:11,display:"flex",alignItems:"center",gap:5}}><Ic n="receipt" s={12}/> Joriy buyurtma</div>
              {ord(sel.id).length===0?(
                <div style={{textAlign:"center",padding:"22px 0",color:"var(--text3)",fontSize:12}}><div style={{fontSize:26,marginBottom:5}}>🛒</div>Taom tanlang</div>
              ):(
                <>
                  <div style={{maxHeight:170,overflowY:"auto",marginBottom:9}}>
                    {ord(sel.id).map(o=>(
                      <div key={o.id} className="order-row">
                        <div style={{flex:1,minWidth:0}}>
                          <div style={{fontSize:11,fontWeight:600,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{o.name}</div>
                          <div style={{fontSize:10,color:"var(--text3)"}}>{money(o.price)}×{o.qty}</div>
                        </div>
                        <div style={{display:"flex",alignItems:"center",gap:5}}>
                          <span style={{fontSize:11,fontWeight:700,color:"#60a5fa"}}>{money(o.price*o.qty)}</span>
                          <button onClick={()=>removeItem(sel.id,o.id)} style={{width:18,height:18,borderRadius:4,background:"rgba(239,68,68,.15)",border:"none",color:"#f87171",cursor:"pointer",fontSize:11,display:"flex",alignItems:"center",justifyContent:"center"}}>−</button>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="divider"/>
                  {staff.length>0&&(
                    <div style={{marginBottom:9}}>
                      <select className="field" value={selStaff} onChange={e=>setSelStaff(e.target.value)} style={{padding:"6px 9px",fontSize:11}}>
                        <option value="">— Ofitsiant —</option>
                        {staff.filter(s=>s.active).map(s=><option key={s.id} value={s.id}>{s.name}</option>)}
                      </select>
                    </div>
                  )}
                  <div style={{display:"flex",justifyContent:"space-between",fontSize:11,color:"var(--text2)",marginBottom:7}}><span>Jami:</span><span>{money(sub(sel.id))}</span></div>
                  <div style={{display:"flex",alignItems:"center",gap:7,marginBottom:8}}>
                    <span style={{fontSize:11,color:"var(--text3)"}}>Chegirma %</span>
                    <input type="number" min="0" max="100" value={disc} onChange={e=>setDisc(+e.target.value)} style={{width:50,padding:"4px 6px",background:"var(--surface)",border:"1px solid var(--border)",borderRadius:5,color:"var(--text1)",fontSize:11,outline:"none"}}/>
                  </div>
                  <div style={{display:"flex",gap:4,marginBottom:11}}>
                    {["Naqd","Karta","Online"].map(pt=>(
                      <button key={pt} className={`pay-pill ${payT===pt?"active":""}`} onClick={()=>setPayT(pt)}>{pt}</button>
                    ))}
                  </div>
                  <div style={{display:"flex",justifyContent:"space-between",fontSize:15,fontWeight:800,color:"#34d399",marginBottom:11,fontFamily:"var(--font-d)"}}><span>TO'LOV</span><span>{money(total(sel.id))}</span></div>
                  <button className="btn btn-success" onClick={()=>checkout(sel.id)} style={{width:"100%",padding:"10px",justifyContent:"center",fontSize:12}}>💳 To'lovni qabul qilish</button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      <Modal open={showAddT} onClose={()=>setShowAddT(false)} title="➕ Yangi stol">
        <Field label="Nomi"><input className="field" placeholder="Stol 7" value={tForm.name} onChange={e=>setTForm({...tForm,name:e.target.value})}/></Field>
        <Field label="Turi"><select className="field" value={tForm.type} onChange={e=>setTForm({...tForm,type:e.target.value})}><option value="regular">🪑 Oddiy</option><option value="vip">👑 VIP</option></select></Field>
        <Field label="Sig'imi"><input type="number" className="field" placeholder="4" value={tForm.cap} onChange={e=>setTForm({...tForm,cap:e.target.value})}/></Field>
        <div style={{display:"flex",gap:9}}>
          <button className="btn btn-primary" onClick={addTable} style={{flex:1,justifyContent:"center",padding:"11px"}}>Qo'shish</button>
          <button className="btn btn-ghost" onClick={()=>setShowAddT(false)} style={{flex:1,justifyContent:"center",padding:"11px"}}>Bekor</button>
        </div>
      </Modal>
    </div>
  );
}

/* ═══ MENU ════════════════════════════════════════════════════════════════════ */
function MenuPage({menu,sales,money,saveMenu,notify}){
  const [cat,setCat]=useState("all");
  const [open,setOpen]=useState(false);
  const [edit,setEdit]=useState(null);
  const [form,setForm]=useState({name:"",cat:"food",price:"",avail:true});
  const [search,setSearch]=useState("");
  const openAdd=()=>{setEdit(null);setForm({name:"",cat:"food",price:"",avail:true});setOpen(true);};
  const openEdit=m=>{setEdit(m);setForm({name:m.name,cat:m.cat,price:m.price,avail:m.avail});setOpen(true);};
  const save=()=>{
    if(!form.name||!form.price) return notify("Nom va narx kiriting","error");
    if(edit) saveMenu(menu.map(m=>m.id===edit.id?{...m,...form,price:+form.price}:m));
    else     saveMenu([...menu,{...form,price:+form.price,id:Date.now()}]);
    setOpen(false);notify(edit?"Yangilandi":"Qo'shildi");
  };
  const soldMap={};
  sales.forEach(s=>s.items.forEach(it=>{soldMap[it.id]=(soldMap[it.id]||0)+it.qty;}));
  const topIds=Object.entries(soldMap).sort((a,b)=>b[1]-a[1]).slice(0,3).map(x=>+x[0]);
  const filtered=menu.filter(m=>(cat==="all"||m.cat===cat)&&m.name.toLowerCase().includes(search.toLowerCase()));
  return(
    <div className="page-enter">
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:18}}>
        <div><div className="section-title">Menyu Boshqaruvi</div><div style={{fontSize:12,color:"var(--text3)",marginTop:2}}>{menu.filter(m=>m.avail).length} mavjud · {menu.filter(m=>!m.avail).length} yopiq</div></div>
        <button className="btn btn-primary" onClick={openAdd}><Ic n="plus" s={13}/> Qo'shish</button>
      </div>
      {topIds.length>0&&(
        <div style={{display:"flex",gap:9,marginBottom:18}}>
          {topIds.map((id,i)=>{
            const m=menu.find(x=>x.id===id);if(!m) return null;
            return(<div key={id} style={{flex:1,padding:"11px 14px",background:"linear-gradient(135deg,rgba(245,158,11,.1),rgba(234,88,12,.05))",border:"1px solid rgba(245,158,11,.2)",borderRadius:11,display:"flex",alignItems:"center",gap:9}}>
              <span style={{fontSize:18}}>{["🥇","🥈","🥉"][i]}</span>
              <div><div style={{fontWeight:600,fontSize:13}}>{m.name}</div><div style={{fontSize:11,color:"#fbbf24"}}>{soldMap[id]} dona</div></div>
            </div>);
          })}
        </div>
      )}
      <div style={{display:"flex",gap:7,marginBottom:14,alignItems:"center",flexWrap:"wrap"}}>
        {[["all","🍽️ Barchasi"],["food","🥘 Taomlar"],["drink","🥤 Ichimliklar"],["sweet","🍰 Shirinliklar"]].map(([v,l])=>(
          <button key={v} className={`pill ${cat===v?"active":""}`} onClick={()=>setCat(v)}>{l}</button>
        ))}
        <div style={{marginLeft:"auto",position:"relative"}}>
          <span style={{position:"absolute",left:10,top:"50%",transform:"translateY(-50%)",color:"var(--text3)",pointerEvents:"none",display:"flex"}}><Ic n="search" s={13}/></span>
          <input className="field" placeholder="Qidirish..." value={search} onChange={e=>setSearch(e.target.value)} style={{paddingLeft:30,width:170,padding:"7px 10px 7px 30px"}}/>
        </div>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(230px,1fr))",gap:9}}>
        {filtered.map(m=>{
          const rank=topIds.indexOf(m.id);
          return(
            <div key={m.id} className="glass-card" style={{padding:"14px",display:"flex",gap:11,alignItems:"flex-start"}}>
              <div style={{width:42,height:42,borderRadius:10,background:`rgba(${m.cat==="food"?"245,158,11":m.cat==="drink"?"6,182,212":"236,72,153"},.12)`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:19,flexShrink:0,position:"relative"}}>
                {m.cat==="food"?"🥘":m.cat==="drink"?"🥤":"🍰"}
                {rank>=0&&<span style={{position:"absolute",top:-5,right:-5,fontSize:11}}>{["🥇","🥈","🥉"][rank]}</span>}
              </div>
              <div style={{flex:1,minWidth:0}}>
                <div style={{fontWeight:700,fontSize:13,marginBottom:2,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{m.name}</div>
                <div style={{fontSize:13,fontWeight:800,color:"#60a5fa",marginBottom:5}}>{money(m.price)}</div>
                {soldMap[m.id]&&<div style={{fontSize:11,color:"var(--text3)",marginBottom:5}}>{soldMap[m.id]} marta sotilgan</div>}
                <span style={{fontSize:11,padding:"2px 7px",borderRadius:8,background:m.avail?"rgba(16,185,129,.12)":"rgba(244,63,94,.12)",color:m.avail?"#34d399":"#f87171",fontWeight:600}}>{m.avail?"✓ Mavjud":"✗ Yo'q"}</span>
              </div>
              <div style={{display:"flex",flexDirection:"column",gap:4,flexShrink:0}}>
                <button className="btn btn-icon" onClick={()=>saveMenu(menu.map(x=>x.id===m.id?{...x,avail:!x.avail}:x))} style={{padding:"5px",borderRadius:6}}><Ic n={m.avail?"eyeoff":"eye"} s={12}/></button>
                <button className="btn btn-icon" onClick={()=>openEdit(m)} style={{padding:"5px",borderRadius:6}}><Ic n="edit" s={12}/></button>
                <button className="btn btn-danger" onClick={()=>{saveMenu(menu.filter(x=>x.id!==m.id));notify("O'chirildi");}} style={{padding:"5px",borderRadius:6}}><Ic n="trash" s={12}/></button>
              </div>
            </div>
          );
        })}
      </div>
      <Modal open={open} onClose={()=>setOpen(false)} title={edit?"✏️ Tahrirlash":"➕ Yangi mahsulot"}>
        <Field label="Nomi"><input className="field" placeholder="Shashlik" value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></Field>
        <Field label="Kategoriya"><select className="field" value={form.cat} onChange={e=>setForm({...form,cat:e.target.value})}><option value="food">🥘 Taomlar</option><option value="drink">🥤 Ichimliklar</option><option value="sweet">🍰 Shirinliklar</option></select></Field>
        <Field label="Narxi"><input type="number" className="field" placeholder="25000" value={form.price} onChange={e=>setForm({...form,price:e.target.value})}/></Field>
        <div style={{display:"flex",gap:9}}>
          <button className="btn btn-primary" onClick={save} style={{flex:1,justifyContent:"center",padding:"11px"}}>{edit?"Saqlash":"Qo'shish"}</button>
          <button className="btn btn-ghost" onClick={()=>setOpen(false)} style={{flex:1,justifyContent:"center",padding:"11px"}}>Bekor</button>
        </div>
      </Modal>
    </div>
  );
}

/* ═══ BOOKING ═════════════════════════════════════════════════════════════════ */
function BookingPage({tables,books,saveBooks,notify}){
  const [open,setOpen]=useState(false);
  const [form,setForm]=useState({tableId:"",firstName:"",lastName:"",phone:"",date:todayStr(),time:"12:00",note:""});
  const add=()=>{
    if(!form.tableId||!form.firstName||!form.lastName||!form.phone) return notify("Barcha maydonlarni to'ldiring","error");
    saveBooks([...books,{...form,id:Date.now(),createdAt:nowISO(),status:"active"}]);
    setOpen(false);setForm({tableId:"",firstName:"",lastName:"",phone:"",date:todayStr(),time:"12:00",note:""});
    notify("Bron qilindi! 📅");
  };
  const active=books.filter(b=>b.status==="active");
  const cancelled=books.filter(b=>b.status==="cancelled");
  return(
    <div className="page-enter">
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20}}>
        <div><div className="section-title">Bron Tizimi</div><div style={{fontSize:12,color:"var(--text3)",marginTop:2}}>{active.length} aktiv</div></div>
        <button className="btn btn-primary" onClick={()=>setOpen(true)}><Ic n="plus" s={13}/> Yangi bron</button>
      </div>
      {books.length===0?(
        <div style={{textAlign:"center",padding:"70px",color:"var(--text3)"}}><div style={{fontSize:46,marginBottom:11}}>📅</div><div>Hali bron yo'q</div></div>
      ):(
        <>
          {active.length>0&&(
            <div style={{marginBottom:20}}>
              <div style={{fontSize:11,fontWeight:600,color:"var(--text3)",marginBottom:9,textTransform:"uppercase",letterSpacing:".05em"}}>Aktiv bronlar</div>
              <div style={{display:"flex",flexDirection:"column",gap:8}}>
                {active.map(b=>{
                  const tb=tables.find(t=>t.id===+b.tableId);
                  return(
                    <div key={b.id} className="booking-card">
                      <div style={{display:"flex",gap:12,alignItems:"center",flex:1,minWidth:0,flexWrap:"wrap"}}>
                        <div style={{width:40,height:40,borderRadius:10,background:"rgba(59,130,246,.1)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:18,flexShrink:0}}>👤</div>
                        <div>
                          <div style={{fontWeight:700,fontSize:13}}>{b.firstName} {b.lastName}</div>
                          <div style={{fontSize:11,color:"var(--text3)",display:"flex",gap:9,marginTop:2,flexWrap:"wrap"}}><span>📞{b.phone}</span><span>📅{b.date}—{b.time}</span></div>
                        </div>
                        <div style={{marginLeft:"auto",textAlign:"right"}}>
                          <div style={{fontWeight:600,color:"#c4b5fd",fontSize:12}}>{tb?.name||"—"}{tb?.type==="vip"&&<span className="vip-badge" style={{marginLeft:5}}>VIP</span>}</div>
                          {b.note&&<div style={{fontSize:11,color:"var(--text3)",marginTop:1}}>"{b.note}"</div>}
                        </div>
                      </div>
                      <button className="btn btn-danger" onClick={()=>{saveBooks(books.map(x=>x.id===b.id?{...x,status:"cancelled"}:x));notify("Bekor qilindi");}} style={{marginLeft:9,flexShrink:0,padding:"7px 12px",fontSize:11}}>Bekor</button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
          {cancelled.length>0&&(
            <div>
              <div style={{fontSize:11,fontWeight:600,color:"var(--text3)",marginBottom:9,textTransform:"uppercase",letterSpacing:".05em"}}>Bekor qilingan</div>
              {cancelled.map(b=>{const tb=tables.find(t=>t.id===+b.tableId);return(
                <div key={b.id} style={{padding:"11px 16px",borderRadius:11,background:"var(--surface)",border:"1px solid var(--border)",display:"flex",gap:11,alignItems:"center",opacity:.55,marginBottom:7}}>
                  <div style={{fontWeight:600,fontSize:12}}>{b.firstName} {b.lastName}</div>
                  <div style={{fontSize:11,color:"var(--text3)"}}>{tb?.name} · {b.date}</div>
                  <span style={{marginLeft:"auto",fontSize:11,padding:"2px 8px",borderRadius:7,background:"rgba(244,63,94,.1)",color:"#f87171"}}>Bekor</span>
                </div>
              );})}
            </div>
          )}
        </>
      )}
      <Modal open={open} onClose={()=>setOpen(false)} title="📅 Bron qilish" width={440}>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:11}}>
          <Field label="Ism"><input className="field" placeholder="Alisher" value={form.firstName} onChange={e=>setForm({...form,firstName:e.target.value})}/></Field>
          <Field label="Familiya"><input className="field" placeholder="Karimov" value={form.lastName} onChange={e=>setForm({...form,lastName:e.target.value})}/></Field>
        </div>
        <Field label="Telefon"><input className="field" placeholder="+998901234567" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})}/></Field>
        <Field label="Stol"><select className="field" value={form.tableId} onChange={e=>setForm({...form,tableId:e.target.value})}><option value="">— Tanlang —</option>{tables.map(t=><option key={t.id} value={t.id}>{t.name} ({t.cap} kishi)</option>)}</select></Field>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:11}}>
          <Field label="Sana"><input type="date" className="field" value={form.date} onChange={e=>setForm({...form,date:e.target.value})}/></Field>
          <Field label="Vaqt"><input type="time" className="field" value={form.time} onChange={e=>setForm({...form,time:e.target.value})}/></Field>
        </div>
        <Field label="Izoh"><textarea className="field" rows={2} value={form.note} onChange={e=>setForm({...form,note:e.target.value})} style={{resize:"none"}}/></Field>
        <div style={{display:"flex",gap:9}}>
          <button className="btn btn-primary" onClick={add} style={{flex:1,justifyContent:"center",padding:"11px"}}>📅 Bron qilish</button>
          <button className="btn btn-ghost" onClick={()=>setOpen(false)} style={{flex:1,justifyContent:"center",padding:"11px"}}>Bekor</button>
        </div>
      </Modal>
    </div>
  );
}

/* ═══ KITCHEN ═════════════════════════════════════════════════════════════════ */
function KitchenPage({kitchen,saveKitchen,notify}){
  const markReady=id=>{saveKitchen(kitchen.map(k=>k.id===id?{...k,status:"ready",readyTime:nowISO()}:k));notify("Taom tayyor! 🍽️");};
  const markServed=id=>saveKitchen(kitchen.filter(k=>k.id!==id));
  const newO=kitchen.filter(k=>k.status==="new");
  const readyO=kitchen.filter(k=>k.status==="ready");
  const elapsed=t=>{const s=Math.floor((Date.now()-new Date(t))/1000);return s<60?`${s}s`:`${Math.floor(s/60)}m${s%60}s`;};
  return(
    <div className="page-enter">
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20}}>
        <div><div className="section-title">🍳 Oshxona Displey</div><div style={{fontSize:12,color:"var(--text3)",marginTop:2}}>{newO.length} kutmoqda · {readyO.length} tayyor</div></div>
        {readyO.length>0&&<button className="btn btn-ghost" onClick={()=>saveKitchen(kitchen.filter(k=>k.status!=="ready"))}><Ic n="check" s={13}/> Tozala</button>}
      </div>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:18}}>
        <div>
          <div style={{fontSize:12,fontWeight:700,color:"#fbbf24",marginBottom:11,display:"flex",alignItems:"center",gap:5}}><span style={{width:7,height:7,borderRadius:"50%",background:"#f59e0b",display:"inline-block",animation:"pulse 1.5s infinite"}}/> Tayyorlanmoqda ({newO.length})</div>
          {newO.length===0?(<div style={{textAlign:"center",padding:"35px",color:"var(--text3)",background:"var(--surface)",borderRadius:13}}><div style={{fontSize:30,marginBottom:7}}>✅</div>Hamma tayyor</div>):(
            <div style={{display:"flex",flexDirection:"column",gap:8}}>
              {newO.map(k=>(
                <div key={k.id} className="kitchen-item">
                  <div style={{display:"flex",justifyContent:"space-between",marginBottom:8}}>
                    <div><div style={{fontWeight:700,fontSize:14}}>{k.itemName}</div><div style={{fontSize:12,color:"#fbbf24",marginTop:1}}>Stol: {k.tableName} · {k.qty} dona</div></div>
                    <div style={{color:"#f87171",fontSize:11,fontWeight:600}}>⏱{elapsed(k.time)}</div>
                  </div>
                  <button className="btn btn-success" onClick={()=>markReady(k.id)} style={{width:"100%",justifyContent:"center",padding:"8px",fontSize:12}}>✅ Tayyor</button>
                </div>
              ))}
            </div>
          )}
        </div>
        <div>
          <div style={{fontSize:12,fontWeight:700,color:"#34d399",marginBottom:11,display:"flex",alignItems:"center",gap:5}}><span style={{width:7,height:7,borderRadius:"50%",background:"#10b981",display:"inline-block"}}/> Tayyor ({readyO.length})</div>
          {readyO.length===0?(<div style={{textAlign:"center",padding:"35px",color:"var(--text3)",background:"var(--surface)",borderRadius:13}}><div style={{fontSize:30,marginBottom:7}}>⏳</div>Hali tayyor emas</div>):(
            <div style={{display:"flex",flexDirection:"column",gap:8}}>
              {readyO.map(k=>(
                <div key={k.id} className="kitchen-item ready">
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:7}}>
                    <div><div style={{fontWeight:700,fontSize:14}}>{k.itemName}</div><div style={{fontSize:12,color:"#34d399"}}>Stol: {k.tableName} · {k.qty} dona</div></div>
                    <span style={{fontSize:11,color:"#34d399"}}>Tayyor ✓</span>
                  </div>
                  <button className="btn btn-ghost" onClick={()=>markServed(k.id)} style={{width:"100%",justifyContent:"center",padding:"7px",fontSize:11}}>🍽️ Berildi</button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ═══ STOCK ═══════════════════════════════════════════════════════════════════ */
function StockPage({stock,saveStock,money,notify}){
  const [open,setOpen]=useState(false);
  const [edit,setEdit]=useState(null);
  const [form,setForm]=useState({name:"",unit:"kg",qty:"",minQty:"",cost:""});
  const [addId,setAddId]=useState(null);
  const [addVal,setAddVal]=useState("");
  const save=()=>{
    if(!form.name||!form.qty||!form.minQty) return notify("To'ldiring","error");
    if(edit) saveStock(stock.map(s=>s.id===edit.id?{...s,...form,qty:+form.qty,minQty:+form.minQty,cost:+form.cost}:s));
    else saveStock([...stock,{...form,id:Date.now(),qty:+form.qty,minQty:+form.minQty,cost:+form.cost}]);
    setOpen(false);notify(edit?"Yangilandi":"Qo'shildi");
  };
  const doAdd=id=>{
    if(!addVal||+addVal<=0) return notify("Miqdor kiriting","error");
    saveStock(stock.map(s=>s.id===id?{...s,qty:+(s.qty+(+addVal)).toFixed(2)}:s));
    setAddId(null);setAddVal("");notify("Kirim qilindi ✅");
  };
  const low=stock.filter(s=>s.qty<=s.minQty);
  return(
    <div className="page-enter">
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:18}}>
        <div><div className="section-title">📦 Ombor Nazorati</div><div style={{fontSize:12,color:"var(--text3)",marginTop:2}}>{stock.length} ingredient · {low.length} kam</div></div>
        <button className="btn btn-primary" onClick={()=>{setEdit(null);setForm({name:"",unit:"kg",qty:"",minQty:"",cost:""});setOpen(true);}}><Ic n="plus" s={13}/> Qo'shish</button>
      </div>
      {low.length>0&&(
        <div style={{background:"rgba(244,63,94,.08)",border:"1px solid rgba(244,63,94,.25)",borderRadius:11,padding:"12px 16px",marginBottom:16,display:"flex",alignItems:"center",gap:9}}>
          <Ic n="alert" s={17} c="#f87171"/><div><div style={{fontWeight:700,color:"#f87171",fontSize:12}}>⚠️ Kam qolgan: {low.map(s=>s.name).join(", ")}</div></div>
        </div>
      )}
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(240px,1fr))",gap:9}}>
        {stock.map(s=>{
          const pct=Math.min(100,Math.round((s.qty/Math.max(s.minQty*3,s.qty+1))*100));
          const isLow=s.qty<=s.minQty;
          return(
            <div key={s.id} className={`glass-card ${isLow?"stock-low":"stock-ok"}`} style={{padding:"15px"}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:9}}>
                <div style={{flex:1}}>
                  <div style={{fontWeight:700,fontSize:13,marginBottom:2}}>{s.name}</div>
                  <div style={{fontSize:21,fontWeight:800,color:isLow?"#f87171":"#34d399"}}>{s.qty}<span style={{fontSize:12,fontWeight:400,color:"var(--text3)",marginLeft:3}}>{s.unit}</span></div>
                  <div style={{fontSize:10,color:"var(--text3)",marginTop:2}}>Min:{s.minQty}{s.unit}{s.cost>0&&` · ${money(s.cost)}/${s.unit}`}</div>
                </div>
                <div style={{display:"flex",gap:4}}>
                  {addId===s.id?(
                    <div style={{display:"flex",gap:4,alignItems:"center"}}>
                      <input type="number" value={addVal} onChange={e=>setAddVal(e.target.value)} style={{width:55,padding:"4px 6px",background:"var(--surface)",border:"1px solid var(--border)",borderRadius:5,color:"var(--text1)",fontSize:11,outline:"none"}} autoFocus/>
                      <button className="btn btn-success" onClick={()=>doAdd(s.id)} style={{padding:"4px 8px",fontSize:11}}>+</button>
                      <button className="btn btn-ghost" onClick={()=>setAddId(null)} style={{padding:"4px 7px",fontSize:11}}>✕</button>
                    </div>
                  ):(
                    <>
                      <button className="btn btn-amber" onClick={()=>{setAddId(s.id);setAddVal("");}} style={{padding:"5px 9px",fontSize:11}}>+Kirim</button>
                      <button className="btn btn-icon" onClick={()=>{setEdit(s);setForm({name:s.name,unit:s.unit,qty:s.qty,minQty:s.minQty,cost:s.cost||""});setOpen(true);}} style={{padding:"5px"}}><Ic n="edit" s={11}/></button>
                    </>
                  )}
                </div>
              </div>
              <div className="progress-bar"><div className="progress-fill" style={{width:pct+"%",background:isLow?"linear-gradient(90deg,#ef4444,#f97316)":"linear-gradient(90deg,#10b981,#34d399)"}}/></div>
              {isLow&&<div style={{fontSize:10,color:"#f87171",marginTop:4,fontWeight:600}}>⚠️ Kam qoldi!</div>}
            </div>
          );
        })}
      </div>
      <Modal open={open} onClose={()=>setOpen(false)} title={edit?"✏️ Tahrirlash":"➕ Yangi ingredient"}>
        <Field label="Nomi"><input className="field" placeholder="Go'sht" value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></Field>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:11}}>
          <Field label="Miqdor"><input type="number" className="field" placeholder="10" value={form.qty} onChange={e=>setForm({...form,qty:e.target.value})}/></Field>
          <Field label="Birlik"><select className="field" value={form.unit} onChange={e=>setForm({...form,unit:e.target.value})}>{["kg","g","l","ml","dona"].map(u=><option key={u} value={u}>{u}</option>)}</select></Field>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:11}}>
          <Field label="Min miqdor"><input type="number" className="field" placeholder="2" value={form.minQty} onChange={e=>setForm({...form,minQty:e.target.value})}/></Field>
          <Field label="Narxi/birlik"><input type="number" className="field" placeholder="85000" value={form.cost} onChange={e=>setForm({...form,cost:e.target.value})}/></Field>
        </div>
        <div style={{display:"flex",gap:9}}><button className="btn btn-primary" onClick={save} style={{flex:1,justifyContent:"center",padding:"11px"}}>{edit?"Saqlash":"Qo'shish"}</button><button className="btn btn-ghost" onClick={()=>setOpen(false)} style={{flex:1,justifyContent:"center",padding:"11px"}}>Bekor</button></div>
      </Modal>
    </div>
  );
}

/* ═══ STAFF ═══════════════════════════════════════════════════════════════════ */
function StaffPage({staff,sales,money,saveStaff,notify}){
  const [open,setOpen]=useState(false);
  const [form,setForm]=useState({name:"",role:"waiter",phone:"",salary:""});
  const save=()=>{
    if(!form.name) return notify("Ism kiriting","error");
    saveStaff([...staff,{...form,id:Date.now(),active:true,joinDate:todayStr(),salary:+form.salary}]);
    setOpen(false);setForm({name:"",role:"waiter",phone:"",salary:""});notify("Qo'shildi");
  };
  const staffSales={};
  sales.forEach(s=>{if(s.staffId){staffSales[s.staffId]=staffSales[s.staffId]||{count:0,total:0};staffSales[s.staffId].count++;staffSales[s.staffId].total+=s.total;}});
  const sorted=[...staff].sort((a,b)=>(staffSales[b.id]?.total||0)-(staffSales[a.id]?.total||0));
  const rlbl=r=>r==="waiter"?"Ofitsiant":r==="cashier"?"Kassir":r==="cook"?"Oshpaz":"Menejer";
  const ric=r=>r==="waiter"?"🧑‍🍳":r==="cashier"?"💳":r==="cook"?"👨‍🍳":"👔";
  const medals=["🥇","🥈","🥉"];
  return(
    <div className="page-enter">
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20}}>
        <div><div className="section-title">👥 Xodimlar</div><div style={{fontSize:12,color:"var(--text3)",marginTop:2}}>{staff.filter(s=>s.active).length} aktiv</div></div>
        <button className="btn btn-primary" onClick={()=>setOpen(true)}><Ic n="plus" s={13}/> Xodim qo'shish</button>
      </div>
      {staff.length===0?(<div style={{textAlign:"center",padding:"70px",color:"var(--text3)"}}><div style={{fontSize:46,marginBottom:11}}>👥</div><div>Hali xodim qo'shilmagan</div></div>):(
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(270px,1fr))",gap:11}}>
          {sorted.map((s,i)=>{
            const st=staffSales[s.id]||{count:0,total:0};
            const col=avatarColor(s.name);
            return(
              <div key={s.id} className="glass-card" style={{padding:"18px",opacity:s.active?1:.55}}>
                <div style={{display:"flex",gap:12,marginBottom:13}}>
                  <div className="avatar" style={{background:col+"22",color:col,fontSize:15,width:46,height:46,borderRadius:12,flexShrink:0,border:`1.5px solid ${col}44`}}>{ric(s.role)}</div>
                  <div style={{flex:1}}>
                    <div style={{display:"flex",alignItems:"center",gap:6}}>
                      <div style={{fontWeight:700,fontSize:14}}>{s.name}</div>
                      {i<3&&staffSales[s.id]?.total>0&&<span style={{fontSize:14}}>{medals[i]}</span>}
                    </div>
                    <div style={{fontSize:11,color:"var(--text3)"}}>{rlbl(s.role)}</div>
                    {s.phone&&<div style={{fontSize:11,color:"var(--text3)"}}>📞{s.phone}</div>}
                  </div>
                  <span style={{fontSize:10,padding:"2px 8px",borderRadius:7,background:s.active?"rgba(16,185,129,.12)":"rgba(100,100,100,.12)",color:s.active?"#34d399":"var(--text3)",height:"fit-content",fontWeight:600}}>{s.active?"Aktiv":"Nofaol"}</span>
                </div>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:7,marginBottom:11}}>
                  <div style={{background:"var(--surface)",borderRadius:8,padding:"9px",textAlign:"center"}}>
                    <div style={{fontWeight:700,fontSize:15,color:"#60a5fa"}}>{st.count}</div>
                    <div style={{fontSize:10,color:"var(--text3)"}}>Sotuvlar</div>
                  </div>
                  <div style={{background:"var(--surface)",borderRadius:8,padding:"9px",textAlign:"center"}}>
                    <div style={{fontWeight:700,fontSize:12,color:"#34d399"}}>{st.total>0?money(st.total):"—"}</div>
                    <div style={{fontSize:10,color:"var(--text3)"}}>Daromad</div>
                  </div>
                </div>
                {s.salary>0&&<div style={{fontSize:11,color:"var(--text3)",marginBottom:11}}>Maosh: <span style={{color:"#fbbf24",fontWeight:600}}>{money(s.salary)}</span></div>}
                <div style={{display:"flex",gap:6}}>
                  <button className="btn btn-ghost" onClick={()=>saveStaff(staff.map(x=>x.id===s.id?{...x,active:!x.active}:x))} style={{flex:1,justifyContent:"center",padding:"7px",fontSize:11}}>{s.active?"Nofaol":"Faollashtirish"}</button>
                  <button className="btn btn-danger" onClick={()=>{saveStaff(staff.filter(x=>x.id!==s.id));notify("O'chirildi");}} style={{padding:"7px 11px"}}><Ic n="trash" s={12}/></button>
                </div>
              </div>
            );
          })}
        </div>
      )}
      <Modal open={open} onClose={()=>setOpen(false)} title="👤 Yangi xodim">
        <Field label="Ism Familiya"><input className="field" placeholder="Jahongir Toshmatov" value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></Field>
        <Field label="Lavozim"><select className="field" value={form.role} onChange={e=>setForm({...form,role:e.target.value})}><option value="waiter">🧑‍🍳 Ofitsiant</option><option value="cashier">💳 Kassir</option><option value="cook">👨‍🍳 Oshpaz</option><option value="manager">👔 Menejer</option></select></Field>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:11}}>
          <Field label="Telefon"><input className="field" placeholder="+998901234567" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})}/></Field>
          <Field label="Maosh"><input type="number" className="field" placeholder="2000000" value={form.salary} onChange={e=>setForm({...form,salary:e.target.value})}/></Field>
        </div>
        <div style={{display:"flex",gap:9}}><button className="btn btn-primary" onClick={save} style={{flex:1,justifyContent:"center",padding:"11px"}}>Qo'shish</button><button className="btn btn-ghost" onClick={()=>setOpen(false)} style={{flex:1,justifyContent:"center",padding:"11px"}}>Bekor</button></div>
      </Modal>
    </div>
  );
}

/* ═══ CUSTOMERS ═══════════════════════════════════════════════════════════════ */
function CustomersPage({customers,saveCustomers,notify}){
  const [open,setOpen]=useState(false);
  const [search,setSearch]=useState("");
  const [form,setForm]=useState({name:"",phone:"",bday:"",note:""});
  const save=()=>{
    if(!form.name||!form.phone) return notify("Ism va telefon kiriting","error");
    if(customers.find(c=>c.phone===form.phone)) return notify("Bu telefon mavjud","error");
    saveCustomers([...customers,{...form,id:Date.now(),joinDate:todayStr()}]);
    setOpen(false);setForm({name:"",phone:"",bday:"",note:""});notify("Mijoz qo'shildi ⭐");
  };
  const filtered=customers.filter(c=>c.name.toLowerCase().includes(search.toLowerCase())||c.phone.includes(search));
  return(
    <div className="page-enter">
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:18}}>
        <div><div className="section-title">⭐ Mijozlar Bazasi</div><div style={{fontSize:12,color:"var(--text3)",marginTop:2}}>{customers.length} ta doimiy mijoz</div></div>
        <button className="btn btn-primary" onClick={()=>setOpen(true)}><Ic n="plus" s={13}/> Qo'shish</button>
      </div>
      <div style={{position:"relative",marginBottom:16}}>
        <span style={{position:"absolute",left:11,top:"50%",transform:"translateY(-50%)",color:"var(--text3)",display:"flex"}}><Ic n="search" s={14}/></span>
        <input className="field" placeholder="Ism yoki telefon..." value={search} onChange={e=>setSearch(e.target.value)} style={{paddingLeft:35}}/>
      </div>
      {customers.length===0?(<div style={{textAlign:"center",padding:"70px",color:"var(--text3)"}}><div style={{fontSize:46,marginBottom:11}}>⭐</div><div>Hali mijoz yo'q</div></div>):(
        <div className="glass" style={{overflow:"hidden"}}>
          {filtered.map((c,i)=>{
            const col=avatarColor(c.name);
            const bdayToday=c.bday&&c.bday.slice(5)===todayStr().slice(5);
            return(
              <div key={c.id} className="customer-row" style={{borderBottom:i<filtered.length-1?undefined:"none"}}>
                <div className="avatar" style={{background:col+"22",color:col,border:`1.5px solid ${col}44`}}>{(c.name[0]||"?").toUpperCase()}</div>
                <div style={{flex:1,minWidth:0}}>
                  <div style={{fontWeight:600,fontSize:13,display:"flex",alignItems:"center",gap:6}}>{c.name}{bdayToday&&<span style={{fontSize:13}}>🎂</span>}</div>
                  <div style={{fontSize:11,color:"var(--text3)",display:"flex",gap:9,marginTop:1,flexWrap:"wrap"}}><span>📞{c.phone}</span>{c.bday&&<span>🎂{c.bday}</span>}{c.note&&<span>💬{c.note}</span>}</div>
                </div>
                <div style={{fontSize:10,color:"var(--text3)",marginRight:7,textAlign:"right"}}><div>Qo'shilgan</div><div style={{color:"var(--text2)"}}>{fmtD(c.joinDate)}</div></div>
                <button className="btn btn-danger" onClick={()=>{saveCustomers(customers.filter(x=>x.id!==c.id));notify("O'chirildi");}} style={{padding:"5px 8px"}}><Ic n="trash" s={12}/></button>
              </div>
            );
          })}
          {filtered.length===0&&<div style={{padding:"28px",textAlign:"center",color:"var(--text3)"}}>Topilmadi</div>}
        </div>
      )}
      <Modal open={open} onClose={()=>setOpen(false)} title="⭐ Yangi mijoz">
        <Field label="Ism Familiya"><input className="field" placeholder="Sardor Umarov" value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></Field>
        <Field label="Telefon"><input className="field" placeholder="+998901234567" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})}/></Field>
        <Field label="Tug'ilgan kun"><input type="date" className="field" value={form.bday} onChange={e=>setForm({...form,bday:e.target.value})}/></Field>
        <Field label="Izoh"><input className="field" placeholder="VIP, vegetarian..." value={form.note} onChange={e=>setForm({...form,note:e.target.value})}/></Field>
        <div style={{display:"flex",gap:9}}><button className="btn btn-primary" onClick={save} style={{flex:1,justifyContent:"center",padding:"11px"}}>Qo'shish</button><button className="btn btn-ghost" onClick={()=>setOpen(false)} style={{flex:1,justifyContent:"center",padding:"11px"}}>Bekor</button></div>
      </Modal>
    </div>
  );
}

/* ═══ SMENA ═══════════════════════════════════════════════════════════════════ */
function SmenaPage({smena,smenas,sales,staff,saveSmena,saveSmenas,notify,money}){
  const [form,setForm]=useState({staffId:"",note:""});
  const open=()=>{
    if(smena) return notify("Avvalgi smenani yoping!","error");
    if(!form.staffId) return notify("Xodimni tanlang","error");
    const st=staff.find(s=>s.id===+form.staffId);
    saveSmena({id:Date.now(),staffId:+form.staffId,staffName:st?.name||"Noma'lum",note:form.note,openTime:nowISO(),closeTime:null,openSales:sales.length});
    notify("Smena ochildi ✅");setForm({staffId:"",note:""});
  };
  const close=()=>{
    if(!smena) return;
    const cs=sales.slice(smena.openSales);
    const rev=cs.reduce((s,r)=>s+r.total,0);
    saveSmenas([...smenas,{...smena,closeTime:nowISO(),revenue:rev,salesCount:cs.length}]);
    saveSmena(null);notify(`Smena yopildi. Daromad: ${money(rev)} ✅`);
  };
  const elapsed=t=>{const s=Math.floor((Date.now()-new Date(t))/1000);const h=Math.floor(s/3600);const m=Math.floor((s%3600)/60);return `${h}s ${m}d`;};
  const curSales=smena?sales.slice(smena.openSales):[];
  const curRev=curSales.reduce((s,r)=>s+r.total,0);
  return(
    <div className="page-enter">
      <div style={{marginBottom:20}}><div className="section-title">🕐 Smenalar Tizimi</div><div style={{fontSize:12,color:"var(--text3)",marginTop:2}}>{smenas.length} yakunlangan</div></div>
      <div className={`glass-card smena-active`} style={{padding:"20px",marginBottom:20}}>
        {smena?(
          <>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:16}}>
              <div>
                <div style={{fontSize:11,color:"var(--text3)",marginBottom:3}}>Joriy smena</div>
                <div style={{fontFamily:"var(--font-d)",fontSize:18,fontWeight:800}}>{smena.staffName}</div>
                <div style={{fontSize:11,color:"var(--text3)",marginTop:2}}>Boshlangan: {fmtTime(smena.openTime)} · <span style={{color:"#34d399",fontWeight:600}}>⏱{elapsed(smena.openTime)}</span></div>
              </div>
              <span style={{fontSize:10,padding:"3px 10px",background:"rgba(16,185,129,.15)",border:"1px solid rgba(16,185,129,.3)",borderRadius:7,color:"#34d399",fontWeight:600}}>● Faol</span>
            </div>
            <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:9,marginBottom:16}}>
              {[{l:"Sotuvlar",v:curSales.length+" ta",c:"#60a5fa"},{l:"Daromad",v:money(curRev),c:"#34d399"},{l:"O'rtacha",v:money(curSales.length?curRev/curSales.length:0),c:"#a78bfa"}].map(s=>(
                <div key={s.l} style={{background:"rgba(0,0,0,.18)",borderRadius:9,padding:"11px",textAlign:"center"}}>
                  <div style={{fontWeight:700,fontSize:14,color:s.c}}>{s.v}</div>
                  <div style={{fontSize:10,color:"var(--text3)",marginTop:2}}>{s.l}</div>
                </div>
              ))}
            </div>
            <button className="btn btn-danger" onClick={close} style={{padding:"10px 22px",fontSize:12}}>🔴 Smenani yopish</button>
          </>
        ):(
          <>
            <div style={{fontSize:13,fontWeight:600,marginBottom:14,color:"var(--text2)"}}>Yangi smena ochish</div>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:11,marginBottom:13}}>
              <Field label="Kassir / Xodim">
                <select className="field" value={form.staffId} onChange={e=>setForm({...form,staffId:e.target.value})}>
                  <option value="">— Tanlang —</option>
                  {staff.filter(s=>s.active).map(s=><option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </Field>
              <Field label="Izoh"><input className="field" placeholder="Kechki smena..." value={form.note} onChange={e=>setForm({...form,note:e.target.value})}/></Field>
            </div>
            <button className="btn btn-success" onClick={open} style={{padding:"10px 22px",fontSize:12}}>🟢 Smenani ochish</button>
          </>
        )}
      </div>
      {smenas.length>0&&(
        <div>
          <div style={{fontSize:11,fontWeight:600,color:"var(--text3)",marginBottom:9,textTransform:"uppercase",letterSpacing:".04em"}}>Smena tarixi</div>
          <div className="glass" style={{overflow:"hidden"}}>
            {[...smenas].reverse().map((s,i)=>{
              const dur=s.closeTime?Math.floor((new Date(s.closeTime)-new Date(s.openTime))/60000):0;
              return(
                <div key={s.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"13px 18px",borderBottom:i<smenas.length-1?"1px solid var(--border)":undefined}}>
                  <div>
                    <div style={{fontWeight:600,fontSize:13}}>{s.staffName}</div>
                    <div style={{fontSize:11,color:"var(--text3)",marginTop:1}}>{fmtDT(s.openTime)} — {dur} daqiqa</div>
                    {s.note&&<div style={{fontSize:10,color:"var(--text3)"}}>{s.note}</div>}
                  </div>
                  <div style={{textAlign:"right"}}>
                    <div style={{fontWeight:800,fontSize:14,color:"#34d399"}}>{money(s.revenue||0)}</div>
                    <div style={{fontSize:10,color:"var(--text3)",marginTop:1}}>{s.salesCount||0} sotuv</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

/* ═══ AI PAGE ════════════════════════════════════════════════════════════════ */
function AIPage({sales,menu,stock,staff,money,notify}){
  const [loading,setLoading]=useState(false);
  const [result,setResult]=useState(null);
  const [tab,setTab]=useState("suggest");

  const now=new Date();
  const curHour=now.getHours();
  const todaySales=sales.filter(s=>new Date(s.date).toDateString()===now.toDateString());
  const weekSales=sales.filter(s=>{const w=new Date(now);w.setDate(w.getDate()-7);return new Date(s.date)>=w;});

  const soldMap={};
  sales.forEach(s=>s.items.forEach(it=>{soldMap[it.id]=soldMap[it.id]||{name:it.name,qty:0,rev:0,cat:it.cat};soldMap[it.id].qty+=it.qty;soldMap[it.id].rev+=it.price*it.qty;}));
  const topItems=Object.values(soldMap).sort((a,b)=>b.qty-a.qty).slice(0,5);
  const lowStock=stock.filter(s=>s.qty<=s.minQty);

  const hourMap={};
  sales.forEach(s=>{const h=new Date(s.date).getHours();hourMap[h]=(hourMap[h]||0)+1;});
  const maxHour=Math.max(...Object.values(hourMap),1);
  const hotHour=Object.entries(hourMap).sort((a,b)=>b[1]-a[1])[0];

  const last7={};
  for(let i=6;i>=0;i--){const d=new Date(now);d.setDate(d.getDate()-i);const k=d.toLocaleDateString("uz-UZ");last7[k]=0;}
  sales.forEach(s=>{const k=new Date(s.date).toLocaleDateString("uz-UZ");if(k in last7)last7[k]+=s.total;});
  const vals=Object.values(last7);
  const avg7=vals.reduce((a,b)=>a+b,0)/7;
  const trend=vals.length>1?(vals[vals.length-1]-vals[0])/(vals.length-1):0;
  const forecast=[1,2,3].map(d=>Math.max(0,avg7+trend*d));

  const askAI=async()=>{
    setLoading(true);setResult(null);
    const ctx=`
Restoran ma'lumotlari:
- Bugungi sotuvlar: ${todaySales.length} ta, jami: ${money(todaySales.reduce((s,r)=>s+r.total,0))}
- Eng ko'p sotilgan taomlar: ${topItems.slice(0,3).map(i=>`${i.name}(${i.qty})`).join(", ")}
- Kam qolgan mahsulotlar: ${lowStock.length>0?lowStock.map(s=>s.name).join(", "):"yo'q"}
- Eng faol soat: ${hotHour?`${hotHour[0]}:00 (${hotHour[1]} sotuv)`:"aniqlanmadi"}
- Joriy vaqt: ${curHour}:00
- Haftalik o'rtacha daromad: ${money(avg7)}
    `;
    try{
      const res=await fetch("https://api.anthropic.com/v1/messages",{
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({
          model:"claude-sonnet-4-6",
          max_tokens:1000,
          messages:[{role:"user",content:`Sen restoran menejmenti bo'yicha AI maslahatchisin. Quyidagi ma'lumotlar asosida o'zbek tilida qisqa va aniq 3-5 ta amaliy maslahat ber:\n\n${ctx}\n\nMaslahatlarni numbered list ko'rinishida ber.`}]
        })
      });
      const data=await res.json();
      setResult(data.content?.[0]?.text||"Javob olishda xatolik");
    }catch(e){setResult("AI bilan bog'lanishda xatolik: "+e.message);}
    setLoading(false);
  };

  const barMax=Math.max(...forecast,avg7,1);

  return(
    <div className="page-enter">
      <div style={{marginBottom:22}}>
        <div className="section-title">🤖 AI Tahlil & Maslahat</div>
        <div style={{fontSize:12,color:"var(--text3)",marginTop:2}}>Aqlli bashorat va tavsiyalar</div>
      </div>

      <div style={{display:"flex",gap:7,marginBottom:20,flexWrap:"wrap"}}>
        {[["suggest","💡 AI Maslahat"],["forecast","📈 Bashorat"],["hours","⏰ Faol soatlar"],["rating","🏆 Reyting"]].map(([v,l])=>(
          <button key={v} className={`tab-btn ${tab===v?"active":""}`} onClick={()=>setTab(v)}>{l}</button>
        ))}
      </div>

      {tab==="suggest"&&(
        <div>
          <div className="ai-card" style={{marginBottom:16}}>
            <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:16}}>
              <div style={{width:46,height:46,borderRadius:12,background:"linear-gradient(135deg,#8b5cf6,#3b82f6)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:22,animation:"aiPulse 3s infinite"}}>🤖</div>
              <div>
                <div style={{fontWeight:700,fontSize:15}}>AI Maslahatchi</div>
                <div style={{fontSize:12,color:"var(--text3)"}}>Restoran ma'lumotlari asosida shaxsiy tavsiyalar</div>
              </div>
            </div>
            <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:9,marginBottom:16}}>
              {[
                {l:"Bugungi sotuvlar",v:todaySales.length+" ta",c:"#60a5fa"},
                {l:"Bugungi daromad",v:money(todaySales.reduce((s,r)=>s+r.total,0)),c:"#34d399"},
                {l:"Eng faol soat",v:hotHour?hotHour[0]+":00":"—",c:"#fbbf24"},
              ].map(s=>(
                <div key={s.l} style={{background:"rgba(0,0,0,.2)",borderRadius:9,padding:"12px",textAlign:"center"}}>
                  <div style={{fontWeight:700,fontSize:14,color:s.c}}>{s.v}</div>
                  <div style={{fontSize:10,color:"var(--text3)",marginTop:2}}>{s.l}</div>
                </div>
              ))}
            </div>
            <button className="btn btn-primary" onClick={askAI} disabled={loading} style={{width:"100%",justifyContent:"center",padding:"12px",fontSize:13}}>
              {loading?<span style={{animation:"spin 1s linear infinite",display:"inline-block"}}>⏳</span>:"🤖"} {loading?"AI tahlil qilmoqda...":"AI Maslahat olish"}
            </button>
          </div>
          {result&&(
            <div style={{background:"rgba(139,92,246,.08)",border:"1px solid rgba(139,92,246,.25)",borderRadius:14,padding:"18px"}}>
              <div style={{fontWeight:700,color:"#c4b5fd",marginBottom:11,fontSize:14}}>🤖 AI Tavsiyalar:</div>
              <div style={{fontSize:13,color:"var(--text1)",lineHeight:1.7,whiteSpace:"pre-line"}}>{result}</div>
            </div>
          )}
          {lowStock.length>0&&(
            <div style={{background:"rgba(244,63,94,.08)",border:"1px solid rgba(244,63,94,.25)",borderRadius:12,padding:"14px",marginTop:14}}>
              <div style={{fontWeight:700,color:"#f87171",marginBottom:6,fontSize:13}}>⚠️ Zudlik bilan to'ldirish kerak:</div>
              <div style={{display:"flex",gap:7,flexWrap:"wrap"}}>
                {lowStock.map(s=><span key={s.id} style={{padding:"4px 10px",background:"rgba(244,63,94,.1)",border:"1px solid rgba(244,63,94,.2)",borderRadius:6,fontSize:12,color:"#fca5a5"}}>{s.name}: {s.qty}{s.unit}</span>)}
              </div>
            </div>
          )}
        </div>
      )}

      {tab==="forecast"&&(
        <div className="glass" style={{padding:"22px"}}>
          <div style={{fontWeight:700,color:"#c4b5fd",fontSize:14,marginBottom:18}}>📈 Kelgusi 3 kun bashorati</div>
          <div style={{display:"flex",gap:11,marginBottom:22}}>
            {["Bugun","1-kun","2-kun","3-kun"].map((l,i)=>{
              const v=i===0?avg7:forecast[i-1];
              return(
                <div key={l} style={{flex:1,background:"rgba(0,0,0,.2)",borderRadius:10,padding:"14px",textAlign:"center",border:i===0?"1px solid rgba(255,255,255,.1)":"1px solid rgba(139,92,246,.2)"}}>
                  <div style={{fontSize:11,color:"var(--text3)",marginBottom:6}}>{l}</div>
                  <div style={{fontWeight:800,fontSize:16,color:i===0?"#60a5fa":"#a78bfa"}}>{money(Math.round(v))}</div>
                  {i>0&&<div style={{fontSize:10,color:v>avg7?"#34d399":"#f87171",marginTop:4}}>{v>avg7?"↑":"↓"} {Math.abs(Math.round((v-avg7)/avg7*100))}%</div>}
                </div>
              );
            })}
          </div>
          <div style={{display:"flex",alignItems:"flex-end",gap:8,height:160,paddingBottom:28}}>
            {Object.entries(last7).map(([d,v],i)=>(
              <div key={i} style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",gap:4}}>
                <div style={{fontSize:9,color:"var(--text3)"}}>{(v/1000).toFixed(0)}K</div>
                <div style={{width:"100%",background:"linear-gradient(180deg,#8b5cf6,#3b82f6)",borderRadius:"3px 3px 0 0",height:Math.max(4,(v/barMax)*120)+"px",transition:"height .6s"}}/>
                <div style={{fontSize:8,color:"var(--text3)",textAlign:"center"}}>{d.split(".").slice(0,2).join(".")}</div>
              </div>
            ))}
            {forecast.map((v,i)=>(
              <div key={"f"+i} style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",gap:4}}>
                <div style={{fontSize:9,color:"#a78bfa"}}>{(v/1000).toFixed(0)}K</div>
                <div style={{width:"100%",background:"linear-gradient(180deg,rgba(139,92,246,.5),rgba(59,130,246,.3))",borderRadius:"3px 3px 0 0",height:Math.max(4,(v/barMax)*120)+"px",border:"1px dashed rgba(139,92,246,.4)",transition:"height .6s"}}/>
                <div style={{fontSize:8,color:"#a78bfa",textAlign:"center"}}>+{i+1}kun</div>
              </div>
            ))}
          </div>
          <div style={{fontSize:11,color:"var(--text3)",textAlign:"center",marginTop:8}}>Bashorat so'nggi 7 kunlik trend asosida hisoblanadi</div>
        </div>
      )}

      {tab==="hours"&&(
        <div className="glass" style={{padding:"22px"}}>
          <div style={{fontWeight:700,color:"#c4b5fd",fontSize:14,marginBottom:16}}>⏰ Eng Faol Soatlar Xaritasi</div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(12,1fr)",gap:5,marginBottom:18}}>
            {Array.from({length:24},(_,h)=>{
              const cnt=hourMap[h]||0;
              const pct=cnt/maxHour;
              const bg=pct>0.7?"rgba(139,92,246,.8)":pct>0.4?"rgba(59,130,246,.6)":pct>0.1?"rgba(6,182,212,.3)":"rgba(255,255,255,.05)";
              return(
                <div key={h} title={`${h}:00 — ${cnt} sotuv`} style={{height:48,borderRadius:7,background:bg,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",cursor:"default",transition:"all .2s",border:"1px solid rgba(255,255,255,.06)"}}>
                  <div style={{fontSize:9,fontWeight:700,color:"#fff",opacity:.8}}>{h}</div>
                  {cnt>0&&<div style={{fontSize:8,color:"#fff",opacity:.6}}>{cnt}</div>}
                </div>
              );
            })}
          </div>
          <div style={{display:"flex",gap:9,alignItems:"center",justifyContent:"center",marginBottom:18}}>
            {[["rgba(255,255,255,.05)","0 sotuv"],["rgba(6,182,212,.3)","Kam"],["rgba(59,130,246,.6)","O'rta"],["rgba(139,92,246,.8)","Eng ko'p"]].map(([c,l])=>(
              <div key={l} style={{display:"flex",alignItems:"center",gap:5}}><div style={{width:12,height:12,borderRadius:3,background:c}}/><span style={{fontSize:11,color:"var(--text3)"}}>{l}</span></div>
            ))}
          </div>
          {hotHour&&<div style={{background:"rgba(139,92,246,.1)",border:"1px solid rgba(139,92,246,.25)",borderRadius:10,padding:"14px",textAlign:"center"}}><div style={{fontSize:28,marginBottom:6}}>🔥</div><div style={{fontWeight:700,fontSize:16}}>{hotHour[0]}:00 — {+hotHour[0]+1}:00</div><div style={{fontSize:13,color:"var(--text3)",marginTop:4}}>Eng faol vaqt · {hotHour[1]} ta sotuv</div></div>}
        </div>
      )}

      {tab==="rating"&&(
        <div className="glass" style={{overflow:"hidden"}}>
          <div style={{padding:"16px 20px",borderBottom:"1px solid var(--border)",fontWeight:700,color:"#c4b5fd",fontSize:14}}>🏆 Mahsulotlar Reytingi</div>
          {topItems.length===0?<div style={{padding:"40px",textAlign:"center",color:"var(--text3)"}}>Ma'lumot yo'q</div>:(
            topItems.map((item,i)=>{
              const medals=["🥇","🥈","🥉"];
              return(
                <div key={i} style={{display:"flex",alignItems:"center",gap:13,padding:"13px 20px",borderBottom:i<topItems.length-1?"1px solid var(--border)":undefined}}>
                  <span style={{fontSize:17,width:24,textAlign:"center"}}>{i<3?medals[i]:i+1}</span>
                  <div style={{flex:1}}>
                    <div style={{fontWeight:600,fontSize:13,marginBottom:4}}>{item.name}</div>
                    <div style={{height:4,background:"var(--border)",borderRadius:2,overflow:"hidden"}}>
                      <div style={{height:"100%",borderRadius:2,background:"linear-gradient(90deg,#8b5cf6,#3b82f6)",width:(item.qty/topItems[0].qty*100)+"%",transition:"width .5s"}}/>
                    </div>
                  </div>
                  <div style={{textAlign:"right",flexShrink:0}}>
                    <div style={{fontWeight:700,color:"#fbbf24",fontSize:13}}>{item.qty} dona</div>
                    <div style={{fontSize:11,color:"var(--text3)"}}>{money(item.rev)}</div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}

/* ═══ STATS PAGE ══════════════════════════════════════════════════════════════ */
function StatsPage({sales,menu,money,setReceipt}){
  const [period,setPeriod]=useState("daily");
  const [tab,setTab]=useState("overview");
  const now=new Date();
  const filtered=sales.filter(s=>{
    const d=new Date(s.date);
    if(period==="daily")   return d.toDateString()===now.toDateString();
    if(period==="weekly")  {const w=new Date(now);w.setDate(w.getDate()-7);return d>=w;}
    if(period==="monthly") return d.getMonth()===now.getMonth()&&d.getFullYear()===now.getFullYear();
    return d.getFullYear()===now.getFullYear();
  });
  const revenue=filtered.reduce((s,r)=>s+r.total,0);
  const count=filtered.length;
  const avg=count?revenue/count:0;
  const byDay={};
  filtered.forEach(s=>{const d=new Date(s.date).toLocaleDateString("uz-UZ");byDay[d]=(byDay[d]||0)+s.total;});
  const chart=Object.entries(byDay).slice(-8);
  const maxV=chart.length?Math.max(...chart.map(c=>c[1])):1;
  const soldMap={};
  filtered.forEach(s=>s.items.forEach(it=>{soldMap[it.id]=soldMap[it.id]||{name:it.name,qty:0,rev:0};soldMap[it.id].qty+=it.qty;soldMap[it.id].rev+=it.price*it.qty;}));
  const topItems=Object.values(soldMap).sort((a,b)=>b.qty-a.qty).slice(0,8);
  return(
    <div className="page-enter">
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20}}>
        <div className="section-title">📊 Daromad Statistikasi</div>
        <div style={{display:"flex",gap:6}}>
          {[["daily","Kunlik"],["weekly","Haftalik"],["monthly","Oylik"],["yearly","Yillik"]].map(([v,l])=>(
            <button key={v} className={`pill ${period===v?"active":""}`} onClick={()=>setPeriod(v)}>{l}</button>
          ))}
        </div>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:11,marginBottom:20}}>
        {[{l:"Jami daromad",v:money(revenue),ic:"💰",c:"#10b981",g:"16,185,129"},{l:"Sotuvlar",v:count+" ta",ic:"📋",c:"#60a5fa",g:"96,165,250"},{l:"O'rtacha chek",v:money(avg),ic:"📊",c:"#a78bfa",g:"167,139,250"}].map(s=>(
          <div key={s.l} className="stat-card">
            <div style={{position:"absolute",width:100,height:100,borderRadius:"50%",filter:"blur(35px)",opacity:.2,bottom:-25,right:-15,background:`rgba(${s.g},1)`}}/>
            <div style={{fontSize:24,marginBottom:9}}>{s.ic}</div>
            <div style={{fontFamily:"var(--font-d)",fontSize:20,fontWeight:900,color:s.c}}>{s.v}</div>
            <div style={{fontSize:12,color:"var(--text2)",marginTop:3}}>{s.l}</div>
          </div>
        ))}
      </div>
      <div style={{display:"flex",gap:7,marginBottom:16}}>
        {[["overview","Grafik"],["rating","Mahsulot reytingi"],["history","Tarix"]].map(([v,l])=>(
          <button key={v} className={`tab-btn ${tab===v?"active":""}`} onClick={()=>setTab(v)}>{l}</button>
        ))}
      </div>
      {tab==="overview"&&(
        <div className="glass" style={{padding:"20px"}}>
          <div style={{fontWeight:700,color:"var(--text2)",fontSize:13,marginBottom:16,display:"flex",alignItems:"center",gap:5}}><Ic n="trend" s={14}/> Daromad grafigi</div>
          {chart.length===0?<div style={{textAlign:"center",padding:"35px",color:"var(--text3)"}}><div style={{fontSize:34,marginBottom:7}}>📈</div>Ma'lumot yo'q</div>:(
            <div style={{display:"flex",alignItems:"flex-end",gap:7,height:180,paddingBottom:26}}>
              {chart.map(([date,val],i)=>(
                <div key={i} style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",gap:4}}>
                  <div style={{fontSize:9,color:"var(--text3)"}}>{(val/1000).toFixed(0)}K</div>
                  <div style={{width:"100%",background:"linear-gradient(180deg,#8b5cf6,#3b82f6)",borderRadius:"3px 3px 0 0",height:Math.max(4,(val/maxV)*130)+"px",transition:"height .7s"}}/>
                  <div style={{fontSize:8,color:"var(--text3)",textAlign:"center"}}>{date.split(".").slice(0,2).join(".")}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      {tab==="rating"&&(
        <div className="glass" style={{overflow:"hidden"}}>
          <div style={{padding:"14px 18px",borderBottom:"1px solid var(--border)",fontWeight:700,color:"var(--text2)",fontSize:13}}>🏆 Top mahsulotlar</div>
          {topItems.length===0?<div style={{padding:"35px",textAlign:"center",color:"var(--text3)"}}>Ma'lumot yo'q</div>:topItems.map((item,i)=>(
            <div key={i} style={{display:"flex",alignItems:"center",gap:12,padding:"12px 18px",borderBottom:i<topItems.length-1?"1px solid var(--border)":undefined}}>
              <span style={{fontSize:16,width:22,textAlign:"center"}}>{i<3?["🥇","🥈","🥉"][i]:i+1}</span>
              <div style={{flex:1}}>
                <div style={{fontWeight:600,fontSize:13,marginBottom:4}}>{item.name}</div>
                <div style={{height:4,background:"var(--border)",borderRadius:2,overflow:"hidden"}}><div style={{height:"100%",borderRadius:2,background:"linear-gradient(90deg,#8b5cf6,#3b82f6)",width:(item.qty/topItems[0].qty*100)+"%"}}/></div>
              </div>
              <div style={{textAlign:"right",flexShrink:0}}>
                <div style={{fontWeight:700,color:"#fbbf24",fontSize:12}}>{item.qty} dona</div>
                <div style={{fontSize:11,color:"var(--text3)"}}>{money(item.rev)}</div>
              </div>
            </div>
          ))}
        </div>
      )}
      {tab==="history"&&(
        <div className="glass" style={{overflow:"hidden"}}>
          <div style={{padding:"14px 18px",borderBottom:"1px solid var(--border)",fontWeight:700,color:"var(--text2)",fontSize:13}}>🧾 Sotuvlar tarixi</div>
          {filtered.length===0?<div style={{padding:"35px",textAlign:"center",color:"var(--text3)"}}>Ma'lumot yo'q</div>:[...filtered].reverse().slice(0,20).map(s=>(
            <div key={s.id} onClick={()=>setReceipt(s)} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"12px 18px",borderBottom:"1px solid var(--border)",cursor:"pointer",transition:"background .15s"}} onMouseEnter={e=>e.currentTarget.style.background="rgba(139,92,246,.05)"} onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
              <div style={{display:"flex",alignItems:"center",gap:10}}>
                <div style={{width:32,height:32,borderRadius:8,background:"rgba(139,92,246,.1)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:14}}>🧾</div>
                <div>
                  <div style={{fontWeight:600,fontSize:12}}>{s.tableName} · {s.items.length} taom</div>
                  <div style={{fontSize:11,color:"var(--text3)",marginTop:1}}>{fmtDT(s.date)} · {s.payType}</div>
                </div>
              </div>
              <div style={{display:"flex",alignItems:"center",gap:9}}>
                {s.discount>0&&<span style={{fontSize:11,color:"#f87171"}}>-{s.discount}%</span>}
                <span style={{fontWeight:800,fontSize:13,color:"#34d399"}}>{money(s.total)}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ═══ SETTINGS PAGE ═══════════════════════════════════════════════════════════ */
function SettingsPage({user,dark,soundOn,currency,money,sales,menu,stock,toggleDark,toggleSound,changeCurrency,notify}){
  const [tab,setTab]=useState("general");
  const [calcForm,setCalcForm]=useState({name:"",ingredients:[{name:"",qty:"",unit:"g",cost:""}],portions:1});
  const [calcResult,setCalcResult]=useState(null);
  const [tgToken,setTgToken]=useState(()=>LS.get("rpos_tg_token",""));
  const [tgChat,setTgChat]=useState(()=>LS.get("rpos_tg_chat",""));
  const [emailAddr,setEmailAddr]=useState(()=>LS.get("rpos_email",""));

  const saveTg=()=>{LS.set("rpos_tg_token",tgToken);LS.set("rpos_tg_chat",tgChat);notify("Telegram sozlamalari saqlandi ✅");};
  const sendTgReport=async()=>{
    if(!tgToken||!tgChat) return notify("Token va Chat ID kiriting","error");
    const today=sales.filter(s=>new Date(s.date).toDateString()===new Date().toDateString());
    const rev=today.reduce((s,r)=>s+r.total,0);
    const msg=`🍽️ *${user.restaurant}* — Kunlik hisobot\n📅 ${new Date().toLocaleDateString("uz-UZ")}\n💰 Daromad: ${money(rev)}\n📋 Sotuvlar: ${today.length} ta\n📊 O'rtacha: ${money(today.length?rev/today.length:0)}`;
    try{
      const res=await fetch(`https://api.telegram.org/bot${tgToken}/sendMessage`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({chat_id:tgChat,text:msg,parse_mode:"Markdown"})});
      const d=await res.json();
      if(d.ok) notify("Telegram ga yuborildi! ✅");
      else notify("Xatolik: "+d.description,"error");
    }catch(e){notify("Telegram ga ulanib bo'lmadi","error");}
  };

  const calcCost=()=>{
    const total=calcForm.ingredients.reduce((s,i)=>s+(+i.qty)*(+i.cost||0)/1000,0);
    const perPortion=total/(+calcForm.portions||1);
    setCalcResult({total,perPortion,margin35:perPortion/0.35,margin40:perPortion/0.40});
  };

  const exportData=()=>{
    const data={sales,menu,stock,exportDate:nowISO(),restaurant:user.restaurant};
    const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"});
    const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=`restoran_backup_${todayStr()}.json`;a.click();
    notify("Ma'lumotlar yuklab olindi ✅");
  };
  const importData=e=>{
    const file=e.target.files[0];if(!file) return;
    const r=new FileReader();
    r.onload=ev=>{try{const d=JSON.parse(ev.target.result);notify(`${d.restaurant||"Restoran"} ma'lumotlari topildi`,"info");}catch{notify("Fayl noto'g'ri format","error");}};
    r.readAsText(file);
  };

  return(
    <div className="page-enter">
      <div style={{marginBottom:20}}><div className="section-title">⚙️ Sozlamalar</div></div>
      <div style={{display:"flex",gap:7,marginBottom:20,flexWrap:"wrap"}}>
        {[["general","🎨 Umumiy"],["currency","💱 Valyuta"],["telegram","✈️ Telegram"],["calc","🧮 Taom kalkulyatori"],["backup","☁️ Zaxira"]].map(([v,l])=>(
          <button key={v} className={`tab-btn ${tab===v?"active":""}`} onClick={()=>setTab(v)}>{l}</button>
        ))}
      </div>

      {tab==="general"&&(
        <div style={{display:"grid",gap:12}}>
          <div className="glass-card" style={{padding:"18px",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
            <div><div style={{fontWeight:600,fontSize:14}}>{dark?"🌙 Qorong'u rejim":"☀️ Yorug' rejim"}</div><div style={{fontSize:12,color:"var(--text3)",marginTop:2}}>Interfeys ranglarini o'zgartirish</div></div>
            <button className="btn btn-primary" onClick={toggleDark} style={{padding:"9px 18px"}}><Ic n={dark?"sun":"moon"} s={14}/> {dark?"Yorug'":"Qorong'u"}</button>
          </div>
          <div className="glass-card" style={{padding:"18px",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
            <div><div style={{fontWeight:600,fontSize:14}}>{soundOn?"🔊 Ovoz yoqiq":"🔇 Ovoz o'chiq"}</div><div style={{fontSize:12,color:"var(--text3)",marginTop:2}}>To'lov va bildirishnoma ovozlari</div></div>
            <button className={`btn ${soundOn?"btn-danger":"btn-success"}`} onClick={toggleSound} style={{padding:"9px 18px"}}>{soundOn?"O'chirish":"Yoqish"}</button>
          </div>
          <div className="glass-card" style={{padding:"18px"}}>
            <div style={{fontWeight:600,fontSize:14,marginBottom:4}}>👤 Akkaunt ma'lumotlari</div>
            <div style={{fontSize:13,color:"var(--text3)"}}>Restoran: <span style={{color:"var(--text1)",fontWeight:600}}>{user.restaurant}</span></div>
            <div style={{fontSize:13,color:"var(--text3)",marginTop:3}}>Egasi: <span style={{color:"var(--text1)",fontWeight:600}}>{user.owner}</span></div>
            <div style={{fontSize:13,color:"var(--text3)",marginTop:3}}>Username: <span style={{color:"#60a5fa",fontWeight:600}}>@{user.username}</span></div>
          </div>
        </div>
      )}

      {tab==="currency"&&(
        <div>
          <div style={{fontSize:13,color:"var(--text3)",marginBottom:16}}>To'lov va cheklardagi valyutani tanlang</div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(2,1fr)",gap:10}}>
            {Object.entries(CURRENCIES).map(([code,cur])=>(
              <div key={code} onClick={()=>changeCurrency(code)} style={{padding:"18px",background:currency===code?"linear-gradient(135deg,rgba(139,92,246,.15),rgba(59,130,246,.1))":"var(--surface)",border:`1.5px solid ${currency===code?"rgba(139,92,246,.5)":"var(--border)"}`,borderRadius:13,cursor:"pointer",transition:"all .2s"}}>
                <div style={{fontSize:26,marginBottom:7}}>{code==="UZS"?"🇺🇿":code==="USD"?"🇺🇸":code==="RUB"?"🇷🇺":"🇪🇺"}</div>
                <div style={{fontWeight:700,fontSize:16}}>{code}</div>
                <div style={{fontSize:12,color:"var(--text3)",marginTop:2}}>{cur.sym} · {code==="UZS"?"So'm":"1 USD ≈ "+(1/CURRENCIES.USD.rate*cur.rate).toFixed(2)+" "+cur.sym}</div>
                {currency===code&&<div style={{marginTop:8,fontSize:11,color:"#a78bfa",fontWeight:600}}>✓ Joriy valyuta</div>}
              </div>
            ))}
          </div>
          <div style={{marginTop:16,padding:"14px 18px",background:"rgba(139,92,246,.08)",border:"1px solid rgba(139,92,246,.2)",borderRadius:11}}>
            <div style={{fontSize:12,color:"var(--text3)"}}>Misol: 35,000 so'm = {(35000*CURRENCIES[currency].rate).toFixed(2)} {CURRENCIES[currency].sym}</div>
          </div>
        </div>
      )}

      {tab==="telegram"&&(
        <div>
          <div className="ai-card" style={{marginBottom:16}}>
            <div style={{fontWeight:700,fontSize:15,marginBottom:4}}>✈️ Telegram Bot Integratsiyasi</div>
            <div style={{fontSize:12,color:"var(--text3)",marginBottom:16}}>Kunlik hisobotlarni Telegram kanaliga yuboring</div>
            <Field label="Bot Token (@BotFather dan)"><input className="field" placeholder="123456789:AAF..." value={tgToken} onChange={e=>setTgToken(e.target.value)}/></Field>
            <Field label="Chat ID (kanal yoki guruh)"><input className="field" placeholder="-1001234567890" value={tgChat} onChange={e=>setTgChat(e.target.value)}/></Field>
            <div style={{display:"flex",gap:9}}>
              <button className="btn btn-primary" onClick={saveTg} style={{flex:1,justifyContent:"center",padding:"11px"}}>💾 Saqlash</button>
              <button className="btn btn-ghost" onClick={sendTgReport} style={{flex:1,justifyContent:"center",padding:"11px"}}>📤 Test yuborish</button>
            </div>
          </div>
          <div style={{padding:"14px 18px",background:"var(--surface)",border:"1px solid var(--border)",borderRadius:11,fontSize:12,color:"var(--text3)"}}>
            <div style={{fontWeight:600,color:"var(--text2)",marginBottom:7}}>Qanday sozlash:</div>
            <div>1. @BotFather ga yozing → /newbot</div>
            <div style={{marginTop:4}}>2. Token olasiz — uni yuqoriga kiriting</div>
            <div style={{marginTop:4}}>3. Botni kanalingizga admin qilib qo'shing</div>
            <div style={{marginTop:4}}>4. Chat ID olish uchun @userinfobot ga yozing</div>
          </div>
        </div>
      )}

      {tab==="calc"&&(
        <div>
          <div style={{fontWeight:600,fontSize:14,marginBottom:16}}>🧮 Taom tannarx kalkulyatori</div>
          <Field label="Taom nomi"><input className="field" placeholder="Osh (Palov)" value={calcForm.name} onChange={e=>setCalcForm({...calcForm,name:e.target.value})}/></Field>
          <Field label="Necha porsiya">
            <input type="number" className="field" placeholder="10" value={calcForm.portions} onChange={e=>setCalcForm({...calcForm,portions:e.target.value})} style={{width:120}}/>
          </Field>
          <div style={{marginBottom:13}}>
            <div className="field-label">Ingredientlar</div>
            {calcForm.ingredients.map((ing,i)=>(
              <div key={i} style={{display:"grid",gridTemplateColumns:"2fr 1fr 1fr 1fr auto",gap:7,marginBottom:7,alignItems:"center"}}>
                <input className="field" placeholder="Nomi" value={ing.name} onChange={e=>{const arr=[...calcForm.ingredients];arr[i]={...arr[i],name:e.target.value};setCalcForm({...calcForm,ingredients:arr});}}/>
                <input type="number" className="field" placeholder="Miqdor(g)" value={ing.qty} onChange={e=>{const arr=[...calcForm.ingredients];arr[i]={...arr[i],qty:e.target.value};setCalcForm({...calcForm,ingredients:arr});}}/>
                <select className="field" value={ing.unit} onChange={e=>{const arr=[...calcForm.ingredients];arr[i]={...arr[i],unit:e.target.value};setCalcForm({...calcForm,ingredients:arr});}}>{["g","kg","ml","l","dona"].map(u=><option key={u} value={u}>{u}</option>)}</select>
                <input type="number" className="field" placeholder="Narx/kg" value={ing.cost} onChange={e=>{const arr=[...calcForm.ingredients];arr[i]={...arr[i],cost:e.target.value};setCalcForm({...calcForm,ingredients:arr});}}/>
                <button className="btn btn-danger" onClick={()=>{const arr=calcForm.ingredients.filter((_,j)=>j!==i);setCalcForm({...calcForm,ingredients:arr});}} style={{padding:"6px 9px"}}><Ic n="x" s={11}/></button>
              </div>
            ))}
            <button className="btn btn-ghost" onClick={()=>setCalcForm({...calcForm,ingredients:[...calcForm.ingredients,{name:"",qty:"",unit:"g",cost:""}]})} style={{fontSize:12,padding:"7px 14px"}}><Ic n="plus" s={12}/> Ingredient qo'shish</button>
          </div>
          <button className="btn btn-primary" onClick={calcCost} style={{width:"100%",justifyContent:"center",padding:"12px",marginBottom:16}}>🧮 Hisoblash</button>
          {calcResult&&(
            <div style={{background:"linear-gradient(135deg,rgba(16,185,129,.1),rgba(5,150,105,.05))",border:"1px solid rgba(16,185,129,.25)",borderRadius:13,padding:"18px"}}>
              <div style={{fontWeight:700,fontSize:14,color:"#34d399",marginBottom:13}}>{calcForm.name||"Taom"} — Natija</div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
                {[{l:"Umumiy tannarx",v:money(calcResult.total),c:"#60a5fa"},{l:"1 porsiya tannarxi",v:money(calcResult.perPortion),c:"#fbbf24"},{l:"Tavsiya narx (35%)",v:money(calcResult.margin35),c:"#34d399"},{l:"Tavsiya narx (40%)",v:money(calcResult.margin40),c:"#a78bfa"}].map(s=>(
                  <div key={s.l} style={{background:"rgba(0,0,0,.2)",borderRadius:9,padding:"12px",textAlign:"center"}}>
                    <div style={{fontWeight:700,fontSize:15,color:s.c}}>{s.v}</div>
                    <div style={{fontSize:10,color:"var(--text3)",marginTop:3}}>{s.l}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {tab==="backup"&&(
        <div style={{display:"grid",gap:11}}>
          <div className="glass-card" style={{padding:"20px"}}>
            <div style={{fontWeight:700,fontSize:15,marginBottom:6}}>📥 Ma'lumotlarni eksport qilish</div>
            <div style={{fontSize:12,color:"var(--text3)",marginBottom:14}}>Barcha sotuvlar, menyu va ombor ma'lumotlarini JSON faylga saqlang</div>
            <div style={{fontSize:12,color:"var(--text3)",marginBottom:14}}>
              📊 {sales.length} ta sotuv · {menu.length} ta mahsulot · {stock.length} ta ingredient
            </div>
            <button className="btn btn-primary" onClick={exportData} style={{justifyContent:"center",padding:"11px 22px"}}><Ic n="cloud" s={14}/> Yuklab olish (JSON)</button>
          </div>
          <div className="glass-card" style={{padding:"20px"}}>
            <div style={{fontWeight:700,fontSize:15,marginBottom:6}}>📤 Ma'lumotlarni import qilish</div>
            <div style={{fontSize:12,color:"var(--text3)",marginBottom:14}}>Avval saqlangan backup faylini tiklash</div>
            <label style={{display:"inline-flex",alignItems:"center",gap:7,padding:"10px 18px",background:"var(--surface2)",border:"1px solid var(--border2)",borderRadius:"var(--r-sm)",cursor:"pointer",fontSize:13,fontWeight:600,color:"var(--text2)"}}>
              <Ic n="cloud" s={14}/> Faylni tanlang
              <input type="file" accept=".json" onChange={importData} style={{display:"none"}}/>
            </label>
          </div>
          <div className="glass-card" style={{padding:"20px"}}>
            <div style={{fontWeight:700,fontSize:15,marginBottom:6}}>ℹ️ Muhim eslatma</div>
            <div style={{fontSize:12,color:"var(--text3)",lineHeight:1.7}}>
              • Barcha ma'lumotlar brauzeringizning localStorage'ida saqlanadi<br/>
              • Brauzer tozalanganida ma'lumotlar yo'qolishi mumkin<br/>
              • Muntazam ravishda backup qiling<br/>
              • Har bir akkaunt ma'lumotlari mustaqil saqlanadi
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   QR MENU PAGE - To'liq ishlaydigan versiya
═══════════════════════════════════════════════════════════════════════════ */
function QRMenuPage({ menu, tables, kitchen, saveKitchen, user, money, notify }) {
  const [selTable, setSelTable] = useState(null);
  const [preview, setPreview] = useState(false);
  const [guestCat, setGuestCat] = useState("all");
  const [guestCart, setGuestCart] = useState([]);
  const [guestName, setGuestName] = useState("");
  const [ordered, setOrdered] = useState(false);
  const [qrReady, setQrReady] = useState(false);
  const qrRef = useRef(null);

  const baseUrl = window.location.href.split("?")[0];
  const qrData = selTable
    ? `${baseUrl}?qrmenu=1&restaurant=${encodeURIComponent(user.restaurant)}&table=${encodeURIComponent(selTable.name)}&tid=${selTable.id}`
    : "";

  // QR kod kutubxonasini yuklash
  useEffect(() => {
    if (document.querySelector('#qrcode-script')) {
      setQrReady(true);
      return;
    }
    const script = document.createElement('script');
    script.id = 'qrcode-script';
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js';
    script.onload = () => setQrReady(true);
    script.onerror = () => setQrReady(true);
    document.head.appendChild(script);
  }, []);

  // QR kodni generatsiya qilish
  useEffect(() => {
    if (!selTable || !qrRef.current || !qrReady) return;

    const container = qrRef.current;
    container.innerHTML = '';

    try {
      if (typeof QRCode !== 'undefined') {
        new QRCode(container, {
          text: qrData,
          width: 200,
          height: 200,
          colorDark: "#1a0a2e",
          colorLight: "#ffffff",
          correctLevel: QRCode.CorrectLevel.H
        });
      } else {
        // Fallback
        const div = document.createElement('div');
        div.style.cssText = 'width:200px;height:200px;display:flex;align-items:center;justify-content:center;background:#fff;border-radius:8px;font-size:14px;color:#666;';
        div.textContent = '📱 QR kod yuklanmoqda...';
        container.appendChild(div);
      }
    } catch (e) {
      const div = document.createElement('div');
      div.style.cssText = 'width:200px;height:200px;display:flex;align-items:center;justify-content:center;background:#fff;border-radius:8px;font-size:14px;color:#666;';
      div.textContent = '📱 QR kod';
      container.appendChild(div);
    }
  }, [selTable, qrData, qrReady]);

  const downloadQR = () => {
    const canvas = qrRef.current?.querySelector('canvas');
    if (!canvas) {
      notify("QR kod hali tayyor emas", "error");
      return;
    }
    const link = document.createElement("a");
    link.download = `qr-${selTable?.name || "stol"}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
    notify("QR kod yuklab olindi ✅");
  };

  const printQR = () => {
    const canvas = qrRef.current?.querySelector('canvas');
    if (!canvas) return;
    const win = window.open('', '_blank');
    win.document.write(`<img src="${canvas.toDataURL('image/png')}" style="max-width:100%;"/>`);
    win.document.close();
    win.print();
  };

  const submitOrder = () => {
    if (!guestCart.length) return notify("Savatcha bo'sh!", "error");
    const newItems = guestCart.map(it => ({
      id: Date.now() + Math.random() * 1000,
      tableId: selTable.id,
      tableName: selTable.name,
      itemId: it.id,
      itemName: it.name,
      qty: it.qty,
      status: "new",
      time: nowISO(),
      guestName: guestName || "Mehmon",
    }));
    saveKitchen([...kitchen, ...newItems]);
    setGuestCart([]);
    setOrdered(true);
    setGuestName("");
    notify(`${selTable.name} dan buyurtma keldi! 🔔`);
  };

  const cartAdd = (item) => {
    setGuestCart(c => {
      const i = c.findIndex(x => x.id === item.id);
      if (i >= 0) {
        const n = [...c];
        n[i] = { ...n[i], qty: n[i].qty + 1 };
        return n;
      }
      return [...c, { ...item, qty: 1 }];
    });
  };

  const cartRemove = (id) => {
    setGuestCart(c => c.map(x => x.id === id ? { ...x, qty: x.qty - 1 } : x).filter(x => x.qty > 0));
  };

  const cartTotal = guestCart.reduce((s, x) => s + x.price * x.qty, 0);
  const availMenu = menu.filter(m => m.avail);
  const filtMenu = availMenu.filter(m => guestCat === "all" || m.cat === guestCat);

  return (
    <div className="page-enter">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 22 }}>
        <div>
          <div className="section-title">📱 QR Menyu Tizimi</div>
          <div style={{ fontSize: 12, color: "var(--text3)", marginTop: 2 }}>
            Har stol uchun QR kod yarating — mijozlar telefonida menyu ko'radi va buyurtma beradi
          </div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
        {/* Chap: Stol tanlash + QR */}
        <div>
          <div style={{ fontWeight: 600, fontSize: 13, color: "var(--text2)", marginBottom: 12 }}>
            Stol tanlang:
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(130px,1fr))", gap: 8, marginBottom: 20 }}>
            {tables.map(t => (
              <div
                key={t.id}
                onClick={() => { setSelTable(t); setPreview(false); setOrdered(false); setGuestCart([]); }}
                style={{
                  padding: "14px 12px",
                  borderRadius: 12,
                  cursor: "pointer",
                  textAlign: "center",
                  background: selTable?.id === t.id
                    ? "linear-gradient(135deg,rgba(139,92,246,.2),rgba(59,130,246,.12))"
                    : "var(--surface)",
                  border: `1.5px solid ${selTable?.id === t.id ? "rgba(139,92,246,.5)" : "var(--border)"}`,
                  transition: "all .2s",
                }}
              >
                <div style={{ fontSize: 22, marginBottom: 5 }}>{t.type === "vip" ? "👑" : "🪑"}</div>
                <div style={{ fontWeight: 600, fontSize: 12 }}>{t.name}</div>
                <div style={{ fontSize: 10, color: "var(--text3)", marginTop: 2 }}>{t.cap} kishi</div>
                {t.type === "vip" && <div style={{ marginTop: 4 }}><span className="vip-badge">VIP</span></div>}
              </div>
            ))}
          </div>

          {selTable && (
            <div className="glass-card" style={{ padding: "22px", textAlign: "center" }}>
              <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 4 }}>{selTable.name} — QR Kod</div>
              <div style={{ fontSize: 12, color: "var(--text3)", marginBottom: 16 }}>
                Mijoz ushbu QR ni skanerlaydi va buyurtma beradi
              </div>

              <div className="qr-container" style={{ marginBottom: 16 }}>
                <div ref={qrRef} />
              </div>

              <div style={{
                background: "var(--surface)",
                border: "1px solid var(--border)",
                borderRadius: 8,
                padding: "8px 12px",
                fontSize: 10,
                color: "var(--text3)",
                wordBreak: "break-all",
                marginBottom: 16,
                textAlign: "left",
                lineHeight: 1.5,
              }}>
                🔗 {qrData.slice(0, 80)}...
              </div>

              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center" }}>
                <button className="btn btn-primary" onClick={downloadQR} style={{ padding: "9px 16px", fontSize: 12 }}>
                  ⬇️ PNG yuklab olish
                </button>
                <button className="btn btn-ghost" onClick={printQR} style={{ padding: "9px 14px", fontSize: 12 }}>
                  🖨️ Chop etish
                </button>
                <button
                  className="btn btn-ghost"
                  onClick={() => { setPreview(true); setOrdered(false); setGuestCart([]); }}
                  style={{ padding: "9px 14px", fontSize: 12 }}>
                  👁️ Mijoz ko'rinishi
                </button>
              </div>

              <div style={{ marginTop: 14, padding: "10px 14px", background: "rgba(139,92,246,.08)", border: "1px solid rgba(139,92,246,.2)", borderRadius: 8, fontSize: 11, color: "var(--text3)", textAlign: "left", lineHeight: 1.7 }}>
                <b style={{ color: "#c4b5fd" }}>Qanday ishlaydi:</b><br />
                1. Stolga QR kod chop etib qo'ying<br />
                2. Mijoz telefonidan skanerlaydi<br />
                3. Menyu ochiladi, buyurtma beradi<br />
                4. Buyurtma oshxona ekraniga tushadi 🍳
              </div>
            </div>
          )}

          {!selTable && (
            <div style={{ textAlign: "center", padding: "50px 20px", color: "var(--text3)" }}>
              <div style={{ fontSize: 48, marginBottom: 12 }}>📱</div>
              <div style={{ fontSize: 14, fontWeight: 500 }}>Stol tanlang</div>
              <div style={{ fontSize: 12, marginTop: 4 }}>QR kod avtomatik yaratiladi</div>
            </div>
          )}
        </div>

        {/* O'ng: Mijoz preview yoki info */}
        <div>
          {preview && selTable ? (
            <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 16, overflow: "hidden" }}>
              <div style={{ background: "linear-gradient(135deg,#1a0a2e,#0f1f3d)", padding: "16px 18px", display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ fontSize: 22 }}>🍽️</div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14, color: "#fff" }}>{user.restaurant}</div>
                  <div style={{ fontSize: 11, color: "rgba(255,255,255,.5)" }}>{selTable.name} — Online Menyu</div>
                </div>
                <button onClick={() => setPreview(false)} className="btn btn-icon" style={{ marginLeft: "auto", padding: "5px", border: "none", background: "rgba(255,255,255,.1)", color: "#fff" }}>
                  <Ic n="x" s={14} />
                </button>
              </div>

              {ordered ? (
                <div style={{ padding: "40px 24px", textAlign: "center" }}>
                  <div style={{ fontSize: 52, marginBottom: 14 }}>✅</div>
                  <div style={{ fontWeight: 700, fontSize: 18, marginBottom: 6 }}>Buyurtma qabul qilindi!</div>
                  <div style={{ fontSize: 13, color: "var(--text3)", marginBottom: 20 }}>Oshpaz tayyorlayapti, biroz kuting...</div>
                  <button className="btn btn-primary" onClick={() => { setOrdered(false); setGuestCart([]); }} style={{ padding: "10px 20px" }}>
                    ← Menyuga qaytish
                  </button>
                </div>
              ) : (
                <div style={{ padding: "16px" }}>
                  <div style={{ display: "flex", gap: 6, marginBottom: 14, flexWrap: "wrap" }}>
                    {[["all", "🍽️ Barchasi"], ["food", "🥘 Taomlar"], ["drink", "🥤 Ichimliklar"], ["sweet", "🍰 Shirinliklar"]].map(([v, l]) => (
                      <button key={v} className={`pill ${guestCat === v ? "active" : ""}`} onClick={() => setGuestCat(v)} style={{ fontSize: 11, padding: "5px 11px" }}>
                        {l}
                      </button>
                    ))}
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, maxHeight: 340, overflowY: "auto", marginBottom: 14 }}>
                    {filtMenu.map(m => {
                      const inCart = guestCart.find(x => x.id === m.id);
                      return (
                        <div key={m.id} style={{
                          background: inCart ? "linear-gradient(135deg,rgba(139,92,246,.12),rgba(59,130,246,.06))" : "var(--card)",
                          border: `1px solid ${inCart ? "rgba(139,92,246,.35)" : "var(--border)"}`,
                          borderRadius: 10,
                          padding: "11px",
                          cursor: "pointer",
                          transition: "all .2s",
                          position: "relative",
                        }} onClick={() => cartAdd(m)}>
                          <div style={{ fontSize: 22, marginBottom: 5 }}>{m.cat === "food" ? "🥘" : m.cat === "drink" ? "🥤" : "🍰"}</div>
                          <div style={{ fontWeight: 600, fontSize: 12, lineHeight: 1.3, marginBottom: 4 }}>{m.name}</div>
                          <div style={{ fontSize: 12, fontWeight: 700, color: "#60a5fa" }}>{money(m.price)}</div>
                          {inCart && (
                            <div style={{
                              position: "absolute",
                              top: 6,
                              right: 6,
                              background: "#8b5cf6",
                              color: "#fff",
                              borderRadius: "50%",
                              width: 18,
                              height: 18,
                              fontSize: 10,
                              fontWeight: 700,
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                            }}>{inCart.qty}</div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {guestCart.length > 0 && (
                    <div style={{ borderTop: "1px solid var(--border)", paddingTop: 14 }}>
                      <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 10, color: "#fbbf24" }}>
                        🛒 Savatcha ({guestCart.reduce((s, x) => s + x.qty, 0)} ta)
                      </div>
                      {guestCart.map(it => (
                        <div key={it.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 7, fontSize: 12 }}>
                          <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{it.name}</span>
                          <div style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
                            <button onClick={() => cartRemove(it.id)} style={{ width: 18, height: 18, borderRadius: 4, background: "rgba(239,68,68,.15)", border: "none", color: "#f87171", cursor: "pointer", fontSize: 11, display: "flex", alignItems: "center", justifyContent: "center" }}>−</button>
                            <span style={{ fontWeight: 600, minWidth: 14, textAlign: "center" }}>{it.qty}</span>
                            <button onClick={() => cartAdd(it)} style={{ width: 18, height: 18, borderRadius: 4, background: "rgba(139,92,246,.15)", border: "none", color: "#c4b5fd", cursor: "pointer", fontSize: 11, display: "flex", alignItems: "center", justifyContent: "center" }}>+</button>
                            <span style={{ color: "#60a5fa", fontWeight: 700, minWidth: 60, textAlign: "right" }}>{money(it.price * it.qty)}</span>
                          </div>
                        </div>
                      ))}
                      <div style={{ borderTop: "1px solid var(--border)", marginTop: 10, paddingTop: 10 }}>
                        <input
                          className="field"
                          placeholder="Ismingiz (ixtiyoriy)"
                          value={guestName}
                          onChange={e => setGuestName(e.target.value)}
                          style={{ marginBottom: 10, padding: "8px 11px", fontSize: 12 }}
                        />
                        <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 800, fontSize: 15, color: "#34d399", marginBottom: 12 }}>
                          <span>Jami:</span><span>{money(cartTotal)}</span>
                        </div>
                        <button className="btn btn-success" onClick={submitOrder} style={{ width: "100%", justifyContent: "center", padding: "11px", fontSize: 13 }}>
                          ✅ Buyurtma berish
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div className="glass-card" style={{ padding: "18px" }}>
                <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 14, color: "#c4b5fd" }}>📊 QR Menyu statistikasi</div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  {[
                    { l: "Jami stollar", v: tables.length + " ta", c: "#60a5fa" },
                    { l: "Mavjud taomlar", v: availMenu.length + " ta", c: "#34d399" },
                    { l: "Onlayn buyurtmalar", v: kitchen.filter(k => k.guestName).length + " ta", c: "#fbbf24" },
                    { l: "Kutmoqda", v: kitchen.filter(k => k.status === "new").length + " ta", c: "#f87171" },
                  ].map(s => (
                    <div key={s.l} style={{ background: "var(--surface)", borderRadius: 9, padding: "12px", textAlign: "center" }}>
                      <div style={{ fontWeight: 700, fontSize: 16, color: s.c }}>{s.v}</div>
                      <div style={{ fontSize: 10, color: "var(--text3)", marginTop: 2 }}>{s.l}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="glass-card" style={{ padding: "18px" }}>
                <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 14 }}>🚀 Qanday sozlash kerak</div>
                {[
                  { n: "1", t: "Stol tanlang", d: "Chap paneldan stol yoki VIP xonani tanlang" },
                  { n: "2", t: "QR kod yuklab oling", d: "PNG formatida yuklab olib chop eting" },
                  { n: "3", t: "Stolga joylashtiring", d: "Ramkaga solib stolga qo'ying yoki laminatsiya qiling" },
                  { n: "4", t: "Mijozlar buyurtma beradi", d: "Buyurtma oshxona ekraniga avtomatik tushadi" },
                ].map(s => (
                  <div key={s.n} style={{ display: "flex", gap: 12, alignItems: "flex-start", marginBottom: 12, paddingBottom: 12, borderBottom: "1px solid var(--border)" }}>
                    <div style={{ width: 28, height: 28, borderRadius: "50%", background: "linear-gradient(135deg,#8b5cf6,#3b82f6)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 700, color: "#fff", flexShrink: 0 }}>{s.n}</div>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 13 }}>{s.t}</div>
                      <div style={{ fontSize: 12, color: "var(--text3)", marginTop: 2 }}>{s.d}</div>
                    </div>
                  </div>
                ))}
              </div>

              {kitchen.filter(k => k.guestName).length > 0 && (
                <div className="glass-card" style={{ padding: "18px" }}>
                  <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 12, color: "#fbbf24" }}>📱 Online buyurtmalar</div>
                  {kitchen.filter(k => k.guestName).slice(-5).reverse().map(k => (
                    <div key={k.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0", borderBottom: "1px solid var(--border)", fontSize: 12 }}>
                      <div>
                        <div style={{ fontWeight: 600 }}>{k.itemName} ×{k.qty}</div>
                        <div style={{ fontSize: 11, color: "var(--text3)" }}>{k.tableName} · {k.guestName}</div>
                      </div>
                      <span style={{
                        fontSize: 10,
                        padding: "2px 8px",
                        borderRadius: 6,
                        fontWeight: 600,
                        background: k.status === "new" ? "rgba(139,92,246,.15)" : "rgba(16,185,129,.12)",
                        color: k.status === "new" ? "#c4b5fd" : "#34d399",
                      }}>{k.status === "new" ? "Kutmoqda" : "Tayyor"}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}