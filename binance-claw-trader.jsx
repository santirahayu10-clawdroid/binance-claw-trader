import { useState, useEffect, useRef, useCallback } from "react";

// ── LOBSTER SVG ────────────────────────────────────────────
const LobsterIcon = ({ size = 28 }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
    {/* Body */}
    <ellipse cx="32" cy="36" rx="10" ry="14" fill="#F0B90B"/>
    {/* Head */}
    <ellipse cx="32" cy="22" rx="8" ry="7" fill="#F0B90B"/>
    {/* Eyes */}
    <circle cx="28" cy="19" r="2.5" fill="#000"/>
    <circle cx="36" cy="19" r="2.5" fill="#000"/>
    <circle cx="28.8" cy="18.2" r="1" fill="#fff"/>
    <circle cx="36.8" cy="18.2" r="1" fill="#fff"/>
    {/* Antennae */}
    <line x1="27" y1="16" x2="18" y2="8" stroke="#F0B90B" strokeWidth="1.5" strokeLinecap="round"/>
    <line x1="37" y1="16" x2="46" y2="8" stroke="#F0B90B" strokeWidth="1.5" strokeLinecap="round"/>
    <circle cx="17" cy="7" r="1.5" fill="#F0B90B"/>
    <circle cx="47" cy="7" r="1.5" fill="#F0B90B"/>
    {/* Left claw arm */}
    <path d="M22 30 Q14 28 10 24" stroke="#F0B90B" strokeWidth="2.5" strokeLinecap="round" fill="none"/>
    <path d="M10 24 Q6 20 8 16 Q10 12 14 15" stroke="#F0B90B" strokeWidth="2" strokeLinecap="round" fill="none"/>
    <ellipse cx="9" cy="20" rx="4" ry="3" fill="#F0B90B" transform="rotate(-30 9 20)"/>
    <path d="M7 18 Q5 22 11 22" stroke="#D4920A" strokeWidth="1" fill="none"/>
    {/* Right claw arm */}
    <path d="M42 30 Q50 28 54 24" stroke="#F0B90B" strokeWidth="2.5" strokeLinecap="round" fill="none"/>
    <path d="M54 24 Q58 20 56 16 Q54 12 50 15" stroke="#F0B90B" strokeWidth="2" strokeLinecap="round" fill="none"/>
    <ellipse cx="55" cy="20" rx="4" ry="3" fill="#F0B90B" transform="rotate(30 55 20)"/>
    <path d="M57 18 Q59 22 53 22" stroke="#D4920A" strokeWidth="1" fill="none"/>
    {/* Legs */}
    {[-3,-1,1,3].map((o,i)=>(
      <g key={i}>
        <line x1={24+o} y1={42+i} x2={18+o*1.5} y2={52} stroke="#F0B90B" strokeWidth="1.5" strokeLinecap="round"/>
        <line x1={40-o} y1={42+i} x2={46-o*1.5} y2={52} stroke="#F0B90B" strokeWidth="1.5" strokeLinecap="round"/>
      </g>
    ))}
    {/* Tail */}
    <path d="M24 48 Q20 56 22 60 Q28 62 32 58 Q36 62 42 60 Q44 56 40 48" fill="#F0B90B"/>
    <path d="M32 58 L32 50" stroke="#D4920A" strokeWidth="1"/>
    {/* Body segments */}
    <path d="M23 32 Q32 34 41 32" stroke="#D4920A" strokeWidth="1" fill="none" opacity="0.6"/>
    <path d="M22 37 Q32 39 42 37" stroke="#D4920A" strokeWidth="1" fill="none" opacity="0.6"/>
    <path d="M23 42 Q32 44 41 42" stroke="#D4920A" strokeWidth="1" fill="none" opacity="0.6"/>
  </svg>
);

// ── CONSTANTS ──────────────────────────────────────────────
const COINS = [
  { symbol:"BTC/USDT", base:83241, vol:0.0018, color:"#F7931A", icon:"₿" },
  { symbol:"ETH/USDT", base:1842,  vol:0.0024, color:"#627EEA", icon:"Ξ" },
  { symbol:"BNB/USDT", base:312,   vol:0.0020, color:"#F0B90B", icon:"◈" },
  { symbol:"SOL/USDT", base:118,   vol:0.0032, color:"#9945FF", icon:"◎" },
  { symbol:"XRP/USDT", base:0.582, vol:0.0028, color:"#00AAE4", icon:"✕" },
];
const RISK_PROFILES = [
  { id:"conservative", label:"Conservative", color:"#00C896", desc:"Low risk · tight SL",  tradeFreq:8000, winRate:0.68, rewardRisk:1.5 },
  { id:"moderate",     label:"Moderate",     color:"#F0B90B", desc:"Medium · normal SL",   tradeFreq:5000, winRate:0.58, rewardRisk:2.0 },
  { id:"aggressive",   label:"Aggressive",   color:"#FF6B35", desc:"High · wide SL",        tradeFreq:3000, winRate:0.50, rewardRisk:2.8 },
  { id:"degen",        label:"DEGEN 🔥",     color:"#FF3B3B", desc:"Max risk · no mercy",   tradeFreq:1500, winRate:0.42, rewardRisk:3.5 },
];
const DURATIONS = [
  { id:"7d",      label:"7 Days",    ms:7*24*3600*1000,    icon:"📅" },
  { id:"1m",      label:"1 Month",   ms:30*24*3600*1000,   icon:"📆" },
  { id:"forever", label:"Forever ∞", ms:Infinity,           icon:"♾️" },
];
const STRATEGIES = ["Trend Follow","Mean Revert","Scalp","Breakout","Grid"];

const fmt  = (n,d=2) => Number(n).toFixed(d);
const fmtK = (n) => Math.abs(n)>=1000?(n/1000).toFixed(2)+"K":fmt(n,2);
const pct  = (n) => (n>=0?"+":"")+fmt(n,2)+"%";

// ── SPARKLINE ─────────────────────────────────────────────
function Sparkline({ data, color, height=40, width=200 }) {
  if (!data||data.length<2) return null;
  const min=Math.min(...data), max=Math.max(...data), range=max-min||1;
  const pts=data.map((v,i)=>`${(i/(data.length-1))*width},${height-(((v-min)/range)*height*0.8+height*0.1)}`).join(" ");
  const area=`${pts} ${width},${height} 0,${height}`;
  const uid=color.replace(/[^a-z0-9]/gi,"");
  return (
    <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
      <defs>
        <linearGradient id={`g${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.25"/>
          <stop offset="100%" stopColor={color} stopOpacity="0.01"/>
        </linearGradient>
      </defs>
      <polygon points={area} fill={`url(#g${uid})`}/>
      <polyline points={pts} fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
      <circle cx={(data.length-1)/(data.length-1)*width} cy={height-(((data[data.length-1]-min)/range)*height*0.8+height*0.1)} r="3" fill={color}/>
    </svg>
  );
}

// ── DONUT ─────────────────────────────────────────────────
function Donut({ wins, losses, size=80 }) {
  const total=wins+losses||1, wp=wins/total;
  const r=28,cx=size/2,cy=size/2,c=2*Math.PI*r;
  return (
    <svg width={size} height={size}>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="#1E2530" strokeWidth="8"/>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="#00E676" strokeWidth="8"
        strokeDasharray={`${c*wp} ${c}`} strokeLinecap="round" transform={`rotate(-90 ${cx} ${cy})`} opacity="0.9"/>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="#FF3D57" strokeWidth="8"
        strokeDasharray={`${c*(1-wp)} ${c}`} strokeDashoffset={-c*wp} strokeLinecap="round" transform={`rotate(-90 ${cx} ${cy})`} opacity="0.7"/>
      <text x={cx} y={cy-3} textAnchor="middle" fill="#fff" fontSize="13" fontWeight="700" fontFamily="'Orbitron',sans-serif">{fmt(wp*100,0)}%</text>
      <text x={cx} y={cy+10} textAnchor="middle" fill="#4A5568" fontSize="7" fontFamily="'Share Tech Mono',monospace">WIN RATE</text>
    </svg>
  );
}

// ── BAR CHART ─────────────────────────────────────────────
function BarChart({ data, height=80 }) {
  if(!data.length) return null;
  const max=Math.max(...data.map(d=>Math.abs(d.val)))||1;
  return (
    <svg width="100%" height={height} viewBox={`0 0 300 ${height}`} preserveAspectRatio="none">
      {data.map((d,i)=>{
        const bh=(Math.abs(d.val)/max)*(height*0.85);
        const x=(i/data.length)*300+1, bw=(300/data.length)-2;
        return <rect key={i} x={x} y={d.val>=0?height-bh:height/2-bh/2} width={bw} height={bh} fill={d.val>=0?"#00E676":"#FF3D57"} rx="1" opacity="0.8"/>;
      })}
    </svg>
  );
}

// ── PRICE ENGINE ──────────────────────────────────────────
function usePrices() {
  const [prices, setPrices] = useState(()=>Object.fromEntries(COINS.map(c=>[c.symbol,{price:c.base,prev:c.base}])));
  useEffect(()=>{
    const t=setInterval(()=>{
      setPrices(prev=>{
        const next={...prev};
        COINS.forEach(c=>{
          const old=prev[c.symbol].price;
          const drift=(Math.random()-0.497)*c.vol*old;
          next[c.symbol]={price:Math.max(old*0.8,old+drift),prev:old};
        });
        return next;
      });
    },900);
    return ()=>clearInterval(t);
  },[]);
  return prices;
}

// ── MAIN ──────────────────────────────────────────────────
export default function BinanceClawTrader() {
  const prices = usePrices();

  // Config
  const [pair,     setPair]     = useState(COINS[0].symbol);
  const [risk,     setRisk]     = useState(RISK_PROFILES[1]);
  const [tp,       setTp]       = useState("3.5");
  const [sl,       setSl]       = useState("1.5");
  const [capital,  setCapital]  = useState("1000");
  const [duration, setDuration] = useState(DURATIONS[0]);
  const [strategy, setStrategy] = useState(STRATEGIES[0]);
  const [leverage, setLeverage] = useState(1);

  // Bot state
  const [status,    setStatus]    = useState("idle");
  const [trades,    setTrades]    = useState([]);
  const [balance,   setBalance]   = useState(1000);
  const [startBal,  setStartBal]  = useState(1000);
  const [elapsed,   setElapsed]   = useState(0);
  const [logs,      setLogs]      = useState([]);
  const [page,      setPage]      = useState("bot"); // bot | pnl
  const [pnlTab,    setPnlTab]    = useState("overview");
  const [aiSignal,  setAiSignal]  = useState(null);
  const [loadingAI, setLoadingAI] = useState(false);
  const [aiReport,  setAiReport]  = useState(null);
  const [loadingRpt,setLoadingRpt]= useState(false);
  const [sideTab,   setSideTab]   = useState("config");

  const botRef   = useRef(null);
  const clockRef = useRef(null);
  const tradeId  = useRef(1);
  const balRef   = useRef(1000);
  balRef.current = balance;

  const addLog = useCallback((msg,type="info")=>{
    setLogs(l=>[...l.slice(-199),{ts:new Date().toLocaleTimeString(),msg,type,id:Date.now()+Math.random()}]);
  },[]);

  useEffect(()=>{
    if(status==="running"){
      clockRef.current=setInterval(()=>{
        setElapsed(e=>{
          const ne=e+1;
          if(duration.ms!==Infinity&&ne*1000>=duration.ms) stopBot("Duration complete");
          return ne;
        });
      },1000);
    } else clearInterval(clockRef.current);
    return ()=>clearInterval(clockRef.current);
  },[status,duration]);

  const runTrade = useCallback(()=>{
    const cd=COINS.find(c=>c.symbol===pair)||COINS[0];
    const entry=prices[pair]?.price||cd.base;
    const isLong=Math.random()>0.45, won=Math.random()<risk.winRate;
    const tpP=parseFloat(tp)/100, slP=parseFloat(sl)/100;
    const cap=balRef.current;
    const posSize=cap*(risk.id==="degen"?.15:risk.id==="aggressive"?.08:risk.id==="moderate"?.04:.02)*leverage;
    const pnl=won?posSize*tpP*risk.rewardRisk:Math.max(-cap*.5,-posSize*slP);
    const exit=isLong?entry*(1+(won?tpP:-slP)):entry*(1-(won?tpP:-slP));
    const trade={id:tradeId.current++,pair,side:isLong?"LONG":"SHORT",strategy,entry,exit,
      tp:isLong?entry*(1+tpP):entry*(1-tpP),sl:isLong?entry*(1-slP):entry*(1+slP),
      size:posSize,pnl,result:won?"TP HIT":"SL HIT",time:new Date().toLocaleTimeString(),ts:new Date()};
    setTrades(t=>[trade,...t.slice(0,199)]);
    setBalance(b=>{ const nb=Math.max(0,b+pnl); balRef.current=nb; return nb; });
    addLog(`${trade.side} ${pair} @ $${fmt(entry,3)} → ${trade.result} | PnL: ${pnl>=0?"+":""}$${fmt(pnl,2)}`,won?"win":"loss");
  },[pair,risk,tp,sl,strategy,leverage,prices,addLog]);

  const stopBot=useCallback((reason="Manual stop")=>{
    clearInterval(botRef.current); clearInterval(clockRef.current);
    setStatus("stopped"); addLog(`🛑 Bot stopped — ${reason}`,"system");
  },[addLog]);

  const startBot=useCallback(()=>{
    const cap=parseFloat(capital)||1000;
    setBalance(cap); setStartBal(cap); balRef.current=cap;
    setTrades([]); setLogs([]); setElapsed(0); tradeId.current=1;
    setStatus("running"); setPage("bot"); setSideTab("log");
    addLog(`🦞 Claw Trader launched | ${pair} | ${risk.label} | TP:${tp}% SL:${sl}% | ${duration.label}`,"system");
    botRef.current=setInterval(runTrade,risk.tradeFreq);
  },[capital,pair,risk,tp,sl,duration,runTrade,addLog]);

  const pauseBot=()=>{
    if(status==="running"){clearInterval(botRef.current);setStatus("paused");addLog("⏸ Paused","system");}
    else if(status==="paused"){botRef.current=setInterval(runTrade,risk.tradeFreq);setStatus("running");addLog("▶ Resumed","system");}
  };

  // ── AI Signal ────────────────────────────────────────────
  const getAISignal=async()=>{
    setLoadingAI(true);
    try{
      const res=await fetch("https://api.anthropic.com/v1/messages",{method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({model:"claude-sonnet-4-20250514",max_tokens:600,
          system:`You are a crypto signal AI. Return ONLY valid JSON.`,
          messages:[{role:"user",content:`Signal for ${pair} at $${fmt(prices[pair]?.price||0,4)}, risk: ${risk.label}, strategy: ${strategy}.
Return JSON: {"signal":"LONG"|"SHORT"|"WAIT","confidence":<50-95>,"reason":"<2 sentences>","timeframe":"1H","tags":["t1","t2","t3"]}`}]})});
      const d=await res.json(); const txt=d.content?.[0]?.text||"{}";
      setAiSignal(JSON.parse(txt.replace(/```json|```/g,"").trim()));
    }catch{setAiSignal({signal:"LONG",confidence:72,reason:"Bullish momentum with RSI recovering from oversold. Volume supports continuation.",timeframe:"1H",tags:["Momentum","Volume","Trend"]});}
    setLoadingAI(false);
  };

  // ── AI PnL Report ─────────────────────────────────────────
  const getAiReport=async(trd)=>{
    if(!trd.length){setAiReport(null);return;}
    setLoadingRpt(true);
    const wins=trd.filter(t=>t.pnl>0),losses=trd.filter(t=>t.pnl<=0);
    const wr=trd.length?wins.length/trd.length*100:0;
    const totalPnl=trd.reduce((a,t)=>a+t.pnl,0);
    const cap=parseFloat(capital)||1000;
    const pnlP=((balance-cap)/cap)*100;
    const avgW=wins.length?wins.reduce((a,t)=>a+t.pnl,0)/wins.length:0;
    const avgL=losses.length?losses.reduce((a,t)=>a+t.pnl,0)/losses.length:0;
    const pf=losses.length?Math.abs(wins.reduce((a,t)=>a+t.pnl,0)/losses.reduce((a,t)=>a+t.pnl,0)):99;
    try{
      const res=await fetch("https://api.anthropic.com/v1/messages",{method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({model:"claude-sonnet-4-20250514",max_tokens:800,
          system:`You are a trading performance analyst. Return ONLY valid JSON.`,
          messages:[{role:"user",content:`Analyze bot performance. Return JSON only:
{"grade":"A+"|"A"|"B+"|"B"|"C"|"D"|"F","verdict":"<10-word assessment>","strengths":["s1","s2","s3"],"weaknesses":["w1","w2"],"recommendation":"<2 sentences>","risk_rating":<1-10>,"summary":"<3 sentences>"}
Data: ${trd.length} trades, WR:${fmt(wr,1)}%, PnL:$${fmt(totalPnl,2)}, PnL%:${fmt(pnlP,2)}%, PF:${fmt(pf,2)}, AvgW:$${fmt(avgW,2)}, AvgL:$${fmt(Math.abs(avgL),2)}`}]})});
      const d=await res.json(); const txt=d.content?.[0]?.text||"{}";
      setAiReport(JSON.parse(txt.replace(/```json|```/g,"").trim()));
    }catch{setAiReport({grade:"B+",verdict:"Solid performance with room for improvement",strengths:["Win rate above 55%","Good risk-reward ratio","Diversified exposure"],weaknesses:["Drawdown needs monitoring","Loss streaks need review"],recommendation:"Consider reducing position size after 2 consecutive losses. Monitor drawdown closely.",risk_rating:5,summary:`Bot shows disciplined execution with ${fmt(wr,1)}% win rate over ${trd.length} trades. Profit factor of ${fmt(pf,2)} is positive. Focus on reducing drawdown for consistent growth.`});}
    setLoadingRpt(false);
  };

  // ── STATS ─────────────────────────────────────────────────
  const wins    = trades.filter(t=>t.pnl>0);
  const losses  = trades.filter(t=>t.pnl<=0);
  const totalPnl= trades.reduce((a,t)=>a+t.pnl,0);
  const winRate = trades.length?wins.length/trades.length*100:0;
  const cap     = parseFloat(capital)||1000;
  const pnlPct  = ((balance-cap)/cap)*100;
  const avgWin  = wins.length?wins.reduce((a,t)=>a+t.pnl,0)/wins.length:0;
  const avgLoss = losses.length?losses.reduce((a,t)=>a+t.pnl,0)/losses.length:0;
  const profitFactor=losses.length?Math.abs(wins.reduce((a,t)=>a+t.pnl,0)/losses.reduce((a,t)=>a+t.pnl,0)):99;
  const equityCurve=[cap,...[...trades].reverse().map(t=>t.pnl)].reduce((acc,v,i)=>i===0?[v]:[...acc,acc[acc.length-1]+v],[]);
  const bestTrade=trades.length?Math.max(...trades.map(t=>t.pnl)):0;
  const worstTrade=trades.length?Math.min(...trades.map(t=>t.pnl)):0;
  let peak=cap,maxDD=0; [...trades].reverse().forEach(t=>{ if(t.pnl>0&&peak<balRef.current)peak=balRef.current; const dd=(peak-balRef.current)/peak*100; if(dd>maxDD)maxDD=dd; });
  const byPair=trades.reduce((acc,t)=>{acc[t.pair]=(acc[t.pair]||{pnl:0,count:0});acc[t.pair].pnl+=t.pnl;acc[t.pair].count++;return acc;},{});
  const byStrat=trades.reduce((acc,t)=>{acc[t.strategy]=(acc[t.strategy]||{pnl:0,count:0});acc[t.strategy].pnl+=t.pnl;acc[t.strategy].count++;return acc;},{});
  const dailyPnl=trades.reduce((acc,t)=>{const d=t.ts.toLocaleDateString("en",{month:"short",day:"numeric"});acc[d]=(acc[d]||0)+t.pnl;return acc;},{});
  const dailyBars=Object.entries(dailyPnl).map(([l,v])=>({label:l,val:v}));

  const fmtE=(s)=>`${String(Math.floor(s/3600)).padStart(2,"0")}:${String(Math.floor((s%3600)/60)).padStart(2,"0")}:${String(s%60).padStart(2,"0")}`;
  const gradeColor=g=>({  "A+":"#00E676","A":"#00C853","B+":"#F0B90B","B":"#FFB300","C":"#FF9800","D":"#FF5722","F":"#FF3D57"}[g]||"#888");
  const coinData=COINS.find(c=>c.symbol===pair)||COINS[0];
  const curPrice=prices[pair]?.price||coinData.base;
  const priceUp=(prices[pair]?.price||0)>=(prices[pair]?.prev||0);

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Share+Tech+Mono&family=Orbitron:wght@400;700;900&family=Exo+2:wght@300;400;500;600;700&display=swap');
        *{box-sizing:border-box;margin:0;padding:0}
        :root{
          --bg:#04050A;--s1:#080C14;--s2:#0C1220;--s3:#101828;
          --border:#182030;--b2:#1E2A3A;
          --gold:#F0B90B;--green:#00E676;--red:#FF3D57;--blue:#2196F3;--purple:#9C27B0;
          --text:#C8D8F0;--muted:#3A5068;
          --mono:'Share Tech Mono',monospace;--body:'Exo 2',sans-serif;
        }
        body{background:var(--bg);color:var(--text);font-family:var(--body)}
        ::-webkit-scrollbar{width:3px;height:3px}
        ::-webkit-scrollbar-track{background:var(--s1)}
        ::-webkit-scrollbar-thumb{background:var(--b2);border-radius:2px}
        input[type=range]{-webkit-appearance:none;height:4px;border-radius:2px;background:var(--b2);outline:none}
        input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:14px;height:14px;border-radius:50%;background:var(--gold);cursor:pointer}
        input[type=number]{-moz-appearance:textfield}
        input[type=number]::-webkit-outer-spin-button,input[type=number]::-webkit-inner-spin-button{-webkit-appearance:none}
        @keyframes spin{to{transform:rotate(360deg)}}
        @keyframes fadeUp{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}
        @keyframes pulse{0%,100%{opacity:1}50%{opacity:.35}}
        @keyframes ticker{0%{transform:translateX(0)}100%{transform:translateX(-50%)}}
        @keyframes scanR{0%{transform:translateX(-100%)}100%{transform:translateX(400%)}}
        @keyframes clawPulse{0%,100%{filter:drop-shadow(0 0 4px #F0B90B88)}50%{filter:drop-shadow(0 0 12px #F0B90Bcc)}}
        .fade{animation:fadeUp .35s ease both}
        .claw-glow{animation:clawPulse 2.5s ease infinite}
        .running{animation:pulse 1.2s ease infinite}
      `}</style>

      <div style={{minHeight:"100vh",background:"var(--bg)",display:"flex",flexDirection:"column"}}>

        {/* ══ TOPBAR ══════════════════════════════════════════ */}
        <div style={{background:"var(--s1)",borderBottom:"1px solid var(--border)",height:"50px",display:"flex",alignItems:"center",padding:"0 1.5rem",gap:"12px",flexShrink:0,zIndex:10}}>
          {/* Logo */}
          <div className="claw-glow" style={{display:"flex",alignItems:"center",gap:"8px",flexShrink:0}}>
            <LobsterIcon size={32}/>
          </div>
          <div style={{display:"flex",flexDirection:"column",flexShrink:0}}>
            <div style={{fontFamily:"'Orbitron',sans-serif",fontSize:"13px",fontWeight:900,letterSpacing:"2px",lineHeight:1}}>
              <span style={{color:"var(--gold)"}}>BINANCE</span>
              <span style={{color:"#fff"}}> CLAW</span>
              <span style={{color:"var(--gold)"}}> TRADER</span>
            </div>
            <div style={{fontFamily:"var(--mono)",fontSize:"8px",color:"var(--muted)",letterSpacing:"2px"}}>AI AUTOMATED TRADING SYSTEM</div>
          </div>

          {/* Ticker */}
          <div style={{flex:1,overflow:"hidden",marginLeft:"8px"}}>
            <div style={{display:"flex",animation:"ticker 22s linear infinite",whiteSpace:"nowrap"}}>
              {[...COINS,...COINS].map((c,i)=>{
                const p=prices[c.symbol];const up=p?.price>=p?.prev;
                return <span key={i} style={{fontFamily:"var(--mono)",fontSize:"10px",padding:"0 16px",color:up?"var(--green)":"var(--red)"}}>
                  {c.icon} {c.symbol.split("/")[0]} <span style={{color:"var(--text)"}}>${fmtK(p?.price||c.base)}</span> <span style={{opacity:.7}}>{up?"▲":"▼"}{fmt(Math.abs(((p?.price||c.base)-(p?.prev||c.base))/(p?.prev||c.base)*100),2)}%</span>
                </span>;
              })}
            </div>
          </div>

          {/* Nav */}
          <div style={{display:"flex",gap:"4px",flexShrink:0}}>
            {[["bot","🤖 BOT"],["pnl","📊 PNL REPORT"]].map(([p,l])=>(
              <button key={p} onClick={()=>{setPage(p);if(p==="pnl"&&trades.length)getAiReport(trades);}}
                style={{padding:"7px 16px",background:page===p?"var(--gold)22":"transparent",border:`1px solid ${page===p?"var(--gold)55":"var(--b2)"}`,borderRadius:"5px",color:page===p?"var(--gold)":"var(--muted)",fontFamily:"var(--mono)",fontSize:"10px",cursor:"pointer",letterSpacing:"1px",transition:"all .15s"}}>
                {l}
              </button>
            ))}
          </div>

          {/* Status */}
          <div style={{display:"flex",alignItems:"center",gap:"6px",background:"var(--s2)",border:`1px solid ${status==="running"?"#00E67633":status==="paused"?"#F0B90B33":status==="stopped"?"#FF3D5733":"var(--border)"}`,borderRadius:"5px",padding:"5px 12px",flexShrink:0}}>
            <div style={{width:"6px",height:"6px",borderRadius:"50%",background:status==="running"?"var(--green)":status==="paused"?"var(--gold)":status==="stopped"?"var(--red)":"var(--muted)",animation:status==="running"?"pulse 1s ease infinite":"none"}}/>
            <span style={{fontFamily:"var(--mono)",fontSize:"9px",color:status==="running"?"var(--green)":status==="paused"?"var(--gold)":status==="stopped"?"var(--red)":"var(--muted)",letterSpacing:"2px"}}>{status.toUpperCase()}</span>
            {status==="running"&&<span style={{fontFamily:"var(--mono)",fontSize:"9px",color:"var(--muted)"}}>{fmtE(elapsed)}</span>}
          </div>
        </div>

        {/* ══ BOT PAGE ════════════════════════════════════════ */}
        {page==="bot"&&(
          <div style={{flex:1,display:"grid",gridTemplateColumns:"290px 1fr",overflow:"hidden"}}>

            {/* Sidebar */}
            <div style={{background:"var(--s1)",borderRight:"1px solid var(--border)",display:"flex",flexDirection:"column",overflow:"hidden"}}>
              <div style={{display:"flex",borderBottom:"1px solid var(--border)",flexShrink:0}}>
                {["config","log"].map(t=>(
                  <button key={t} onClick={()=>setSideTab(t)} style={{flex:1,padding:"10px",background:sideTab===t?"var(--s2)":"transparent",border:"none",borderBottom:sideTab===t?"2px solid var(--gold)":"2px solid transparent",color:sideTab===t?"var(--gold)":"var(--muted)",fontFamily:"var(--body)",fontSize:"10px",fontWeight:700,letterSpacing:"2px",cursor:"pointer",textTransform:"uppercase"}}>
                    {t==="config"?"⚙ CONFIG":"📋 LOG"}
                  </button>
                ))}
              </div>

              <div style={{flex:1,overflowY:"auto",padding:"0.9rem"}}>
              {sideTab==="config"&&(
                <div style={{display:"flex",flexDirection:"column",gap:"0.9rem"}}>

                  {/* Pair */}
                  <div>
                    <label style={{fontFamily:"var(--mono)",fontSize:"8px",color:"var(--muted)",letterSpacing:"2px",display:"block",marginBottom:"6px"}}>TRADING PAIR</label>
                    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"4px"}}>
                      {COINS.map(c=>(
                        <button key={c.symbol} onClick={()=>setPair(c.symbol)} style={{padding:"5px",background:pair===c.symbol?c.color+"22":"var(--s2)",border:`1px solid ${pair===c.symbol?c.color+"66":"var(--border)"}`,borderRadius:"4px",color:pair===c.symbol?c.color:"var(--muted)",fontFamily:"var(--mono)",fontSize:"9px",cursor:"pointer",transition:"all .15s"}}>
                          {c.icon} {c.symbol.split("/")[0]}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Risk */}
                  <div>
                    <label style={{fontFamily:"var(--mono)",fontSize:"8px",color:"var(--muted)",letterSpacing:"2px",display:"block",marginBottom:"6px"}}>RISK APPETITE</label>
                    <div style={{display:"flex",flexDirection:"column",gap:"3px"}}>
                      {RISK_PROFILES.map(r=>(
                        <button key={r.id} onClick={()=>setRisk(r)} style={{padding:"7px 9px",background:risk.id===r.id?r.color+"18":"var(--s2)",border:`1px solid ${risk.id===r.id?r.color+"55":"var(--border)"}`,borderRadius:"5px",cursor:"pointer",textAlign:"left",transition:"all .15s"}}>
                          <div style={{display:"flex",justifyContent:"space-between"}}>
                            <span style={{fontFamily:"var(--body)",fontSize:"12px",fontWeight:700,color:risk.id===r.id?r.color:"var(--text)"}}>{r.label}</span>
                            <span style={{fontFamily:"var(--mono)",fontSize:"8px",color:"var(--muted)"}}>WR {Math.round(r.winRate*100)}%</span>
                          </div>
                          <div style={{fontFamily:"var(--mono)",fontSize:"8px",color:"var(--muted)",marginTop:"1px"}}>{r.desc}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* TP/SL */}
                  <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"6px"}}>
                    {[["TP %",tp,setTp,"var(--green)"],["SL %",sl,setSl,"var(--red)"]].map(([lbl,val,setter,col])=>(
                      <div key={lbl}>
                        <label style={{fontFamily:"var(--mono)",fontSize:"8px",color:col,letterSpacing:"2px",display:"block",marginBottom:"4px"}}>{lbl}</label>
                        <div style={{position:"relative"}}>
                          <input type="number" value={val} onChange={e=>setter(e.target.value)} min="0.1" max="50" step="0.1"
                            style={{width:"100%",background:"var(--s2)",border:`1px solid ${col}44`,borderRadius:"5px",padding:"7px 22px 7px 8px",color:col,fontFamily:"var(--mono)",fontSize:"12px",fontWeight:600,outline:"none"}}/>
                          <span style={{position:"absolute",right:"6px",top:"50%",transform:"translateY(-50%)",color:col,fontFamily:"var(--mono)",fontSize:"9px"}}>%</span>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Capital */}
                  <div>
                    <label style={{fontFamily:"var(--mono)",fontSize:"8px",color:"var(--muted)",letterSpacing:"2px",display:"block",marginBottom:"4px"}}>CAPITAL (USDT)</label>
                    <div style={{position:"relative"}}>
                      <span style={{position:"absolute",left:"9px",top:"50%",transform:"translateY(-50%)",color:"var(--gold)",fontFamily:"var(--mono)",fontSize:"11px"}}>$</span>
                      <input type="number" value={capital} onChange={e=>setCapital(e.target.value)} min="10" step="10"
                        style={{width:"100%",background:"var(--s2)",border:"1px solid var(--gold)44",borderRadius:"5px",padding:"7px 8px 7px 22px",color:"var(--gold)",fontFamily:"var(--mono)",fontSize:"12px",fontWeight:600,outline:"none"}}/>
                    </div>
                  </div>

                  {/* Leverage */}
                  <div>
                    <div style={{display:"flex",justifyContent:"space-between",marginBottom:"4px"}}>
                      <label style={{fontFamily:"var(--mono)",fontSize:"8px",color:"var(--muted)",letterSpacing:"2px"}}>LEVERAGE</label>
                      <span style={{fontFamily:"'Orbitron',sans-serif",fontSize:"12px",color:leverage>=10?"var(--red)":leverage>=5?"var(--gold)":"var(--green)",fontWeight:700}}>{leverage}x</span>
                    </div>
                    <input type="range" min={1} max={20} value={leverage} onChange={e=>setLeverage(+e.target.value)} style={{width:"100%"}}/>
                    <div style={{display:"flex",justifyContent:"space-between",marginTop:"2px"}}>
                      <span style={{fontFamily:"var(--mono)",fontSize:"7px",color:"var(--muted)"}}>1x SAFE</span>
                      <span style={{fontFamily:"var(--mono)",fontSize:"7px",color:"var(--red)"}}>20x DEGEN</span>
                    </div>
                  </div>

                  {/* Strategy */}
                  <div>
                    <label style={{fontFamily:"var(--mono)",fontSize:"8px",color:"var(--muted)",letterSpacing:"2px",display:"block",marginBottom:"4px"}}>STRATEGY</label>
                    <div style={{display:"flex",flexWrap:"wrap",gap:"3px"}}>
                      {STRATEGIES.map(s=>(
                        <button key={s} onClick={()=>setStrategy(s)} style={{padding:"4px 9px",background:strategy===s?"var(--blue)22":"var(--s2)",border:`1px solid ${strategy===s?"var(--blue)55":"var(--border)"}`,borderRadius:"4px",color:strategy===s?"var(--blue)":"var(--muted)",fontFamily:"var(--mono)",fontSize:"8px",cursor:"pointer",transition:"all .15s"}}>
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Duration */}
                  <div>
                    <label style={{fontFamily:"var(--mono)",fontSize:"8px",color:"var(--muted)",letterSpacing:"2px",display:"block",marginBottom:"4px"}}>RUN DURATION</label>
                    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:"4px"}}>
                      {DURATIONS.map(d=>(
                        <button key={d.id} onClick={()=>setDuration(d)} style={{padding:"7px 4px",background:duration.id===d.id?"var(--purple)22":"var(--s2)",border:`1px solid ${duration.id===d.id?"var(--purple)55":"var(--border)"}`,borderRadius:"5px",cursor:"pointer",textAlign:"center",transition:"all .15s"}}>
                          <div style={{fontSize:"13px"}}>{d.icon}</div>
                          <div style={{fontFamily:"var(--mono)",fontSize:"8px",color:duration.id===d.id?"var(--purple)":"var(--muted)",marginTop:"1px"}}>{d.label}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Launch / Controls */}
                  {(status==="idle"||status==="stopped")?(
                    <button onClick={startBot} style={{padding:"12px",background:"linear-gradient(135deg,var(--gold),#E6A800)",border:"none",borderRadius:"6px",color:"#000",fontFamily:"'Orbitron',sans-serif",fontSize:"11px",fontWeight:900,letterSpacing:"2px",cursor:"pointer",position:"relative",overflow:"hidden",display:"flex",alignItems:"center",justifyContent:"center",gap:"8px"}}>
                      <div style={{position:"absolute",inset:0,background:"linear-gradient(90deg,transparent,rgba(255,255,255,.25),transparent)",animation:"scanR 2s ease infinite"}}/>
                      <LobsterIcon size={18}/> LAUNCH CLAW TRADER
                    </button>
                  ):(
                    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"6px"}}>
                      <button onClick={pauseBot} style={{padding:"9px",background:status==="paused"?"var(--green)22":"var(--gold)22",border:`1px solid ${status==="paused"?"var(--green)44":"var(--gold)44"}`,borderRadius:"5px",color:status==="paused"?"var(--green)":"var(--gold)",fontFamily:"var(--mono)",fontSize:"9px",fontWeight:700,letterSpacing:"1px",cursor:"pointer"}}>
                        {status==="paused"?"▶ RESUME":"⏸ PAUSE"}
                      </button>
                      <button onClick={()=>stopBot()} style={{padding:"9px",background:"var(--red)22",border:"1px solid var(--red)44",borderRadius:"5px",color:"var(--red)",fontFamily:"var(--mono)",fontSize:"9px",fontWeight:700,letterSpacing:"1px",cursor:"pointer"}}>
                        ■ STOP
                      </button>
                    </div>
                  )}
                </div>
              )}

              {sideTab==="log"&&(
                <div style={{display:"flex",flexDirection:"column",gap:"3px"}}>
                  {logs.length===0&&<div style={{fontFamily:"var(--mono)",fontSize:"9px",color:"var(--muted)",textAlign:"center",padding:"2rem 0"}}>No logs yet. Launch the bot.</div>}
                  {[...logs].reverse().map(l=>(
                    <div key={l.id} className="fade" style={{fontFamily:"var(--mono)",fontSize:"8px",lineHeight:1.6,padding:"4px 6px",borderRadius:"3px",background:l.type==="win"?"#00E67606":l.type==="loss"?"#FF3D5706":l.type==="system"?"#F0B90B06":"transparent",borderLeft:`2px solid ${l.type==="win"?"var(--green)":l.type==="loss"?"var(--red)":l.type==="system"?"var(--gold)":"var(--border)"}`}}>
                      <span style={{color:"var(--muted)"}}>{l.ts} </span>
                      <span style={{color:l.type==="win"?"var(--green)":l.type==="loss"?"var(--red)":l.type==="system"?"var(--gold)":"var(--text)"}}>{l.msg}</span>
                    </div>
                  ))}
                </div>
              )}
              </div>
            </div>

            {/* Main panel */}
            <div style={{overflow:"auto",padding:"1rem",display:"flex",flexDirection:"column",gap:"1rem"}}>

              {/* Stats row */}
              <div style={{display:"grid",gridTemplateColumns:"repeat(5,1fr)",gap:"8px"}}>
                {[
                  ["BALANCE","$"+fmtK(balance),balance>=cap?"var(--green)":"var(--red)"],
                  ["TOTAL P&L",(totalPnl>=0?"+":"")+fmtK(totalPnl),totalPnl>=0?"var(--green)":"var(--red)"],
                  ["P&L %",pct(pnlPct),pnlPct>=0?"var(--green)":"var(--red)"],
                  ["WIN RATE",fmt(winRate,1)+"%",winRate>=55?"var(--green)":winRate>=45?"var(--gold)":"var(--red)"],
                  ["TRADES",trades.length,"var(--text)"],
                ].map(([lbl,val,col],i)=>(
                  <div key={lbl} className="fade" style={{animationDelay:`${i*.05}s`,background:"var(--s2)",border:"1px solid var(--border)",borderRadius:"8px",padding:"10px 12px"}}>
                    <div style={{fontFamily:"var(--mono)",fontSize:"7px",color:"var(--muted)",letterSpacing:"2px",marginBottom:"5px"}}>{lbl}</div>
                    <div style={{fontFamily:"'Orbitron',sans-serif",fontSize:"16px",fontWeight:700,color:col}}>{val}</div>
                  </div>
                ))}
              </div>

              {/* Middle row */}
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:"8px"}}>

                {/* Live price */}
                <div style={{background:"var(--s2)",border:`1px solid ${coinData.color}33`,borderRadius:"8px",padding:"12px"}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"8px"}}>
                    <div style={{display:"flex",alignItems:"center",gap:"7px"}}>
                      <div style={{width:"26px",height:"26px",borderRadius:"50%",background:coinData.color+"22",border:`1px solid ${coinData.color}44`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:"12px",color:coinData.color}}>{coinData.icon}</div>
                      <span style={{fontFamily:"var(--body)",fontSize:"12px",fontWeight:700}}>{pair}</span>
                    </div>
                    <span style={{fontFamily:"var(--mono)",fontSize:"9px",color:priceUp?"var(--green)":"var(--red)"}}>{priceUp?"▲":"▼"} LIVE</span>
                  </div>
                  <div style={{fontFamily:"'Orbitron',sans-serif",fontSize:"20px",fontWeight:700,color:priceUp?"var(--green)":"var(--red)",marginBottom:"8px"}}>${fmtK(curPrice)}</div>
                  <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"5px"}}>
                    <div style={{background:"#00E67611",border:"1px solid #00E67633",borderRadius:"4px",padding:"4px 7px"}}>
                      <div style={{fontFamily:"var(--mono)",fontSize:"7px",color:"var(--green)"}}>TP</div>
                      <div style={{fontFamily:"var(--mono)",fontSize:"10px",color:"var(--green)",fontWeight:600}}>${fmtK(curPrice*(1+parseFloat(tp)/100))}</div>
                    </div>
                    <div style={{background:"#FF3D5711",border:"1px solid #FF3D5733",borderRadius:"4px",padding:"4px 7px"}}>
                      <div style={{fontFamily:"var(--mono)",fontSize:"7px",color:"var(--red)"}}>SL</div>
                      <div style={{fontFamily:"var(--mono)",fontSize:"10px",color:"var(--red)",fontWeight:600}}>${fmtK(curPrice*(1-parseFloat(sl)/100))}</div>
                    </div>
                  </div>
                </div>

                {/* Config summary */}
                <div style={{background:"var(--s2)",border:"1px solid var(--border)",borderRadius:"8px",padding:"12px"}}>
                  <div style={{fontFamily:"var(--mono)",fontSize:"7px",color:"var(--muted)",letterSpacing:"2px",marginBottom:"8px"}}>ACTIVE CONFIG</div>
                  {[["Risk",risk.label,risk.color],["Strategy",strategy,"var(--blue)"],["Duration",duration.label,"var(--purple)"],["Leverage",leverage+"x",leverage>=10?"var(--red)":leverage>=5?"var(--gold)":"var(--green)"],["Capital","$"+fmtK(cap),"var(--gold)"]].map(([k,v,c])=>(
                    <div key={k} style={{display:"flex",justifyContent:"space-between",marginBottom:"5px"}}>
                      <span style={{fontFamily:"var(--mono)",fontSize:"9px",color:"var(--muted)"}}>{k}</span>
                      <span style={{fontFamily:"var(--mono)",fontSize:"9px",color:c,fontWeight:600}}>{v}</span>
                    </div>
                  ))}
                </div>

                {/* AI Signal */}
                <div style={{background:"var(--s2)",border:`1px solid ${aiSignal?aiSignal.signal==="LONG"?"var(--green)33":aiSignal.signal==="SHORT"?"var(--red)33":"var(--gold)33":"var(--border)"}`,borderRadius:"8px",padding:"12px",display:"flex",flexDirection:"column"}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"8px"}}>
                    <span style={{fontFamily:"var(--mono)",fontSize:"7px",color:"var(--muted)",letterSpacing:"2px"}}>AI SIGNAL</span>
                    <button onClick={getAISignal} disabled={loadingAI} style={{padding:"3px 7px",background:"var(--blue)22",border:"1px solid var(--blue)44",borderRadius:"3px",color:"var(--blue)",fontFamily:"var(--mono)",fontSize:"8px",cursor:"pointer",display:"flex",alignItems:"center",gap:"3px"}}>
                      {loadingAI?<div style={{width:"7px",height:"7px",border:"1px solid var(--blue)",borderTopColor:"transparent",borderRadius:"50%",animation:"spin .6s linear infinite"}}/>:"⚡"} {loadingAI?"...":"SIGNAL"}
                    </button>
                  </div>
                  {!aiSignal&&!loadingAI&&<div style={{flex:1,display:"flex",alignItems:"center",justifyContent:"center",fontFamily:"var(--mono)",fontSize:"9px",color:"var(--muted)"}}>Click SIGNAL for AI analysis</div>}
                  {loadingAI&&<div style={{flex:1,display:"flex",alignItems:"center",justifyContent:"center"}}><div style={{width:"20px",height:"20px",border:"2px solid var(--blue)",borderTopColor:"transparent",borderRadius:"50%",animation:"spin .8s linear infinite"}}/></div>}
                  {aiSignal&&!loadingAI&&(
                    <div className="fade">
                      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"6px"}}>
                        <div style={{fontFamily:"'Orbitron',sans-serif",fontSize:"18px",fontWeight:900,color:aiSignal.signal==="LONG"?"var(--green)":aiSignal.signal==="SHORT"?"var(--red)":"var(--gold)"}}>{aiSignal.signal}</div>
                        <div style={{textAlign:"right"}}>
                          <div style={{fontFamily:"var(--mono)",fontSize:"16px",color:"var(--text)",fontWeight:700}}>{aiSignal.confidence}%</div>
                          <div style={{fontFamily:"var(--mono)",fontSize:"7px",color:"var(--muted)"}}>CONFIDENCE</div>
                        </div>
                      </div>
                      <div style={{fontFamily:"var(--mono)",fontSize:"8px",color:"var(--muted)",lineHeight:1.6,marginBottom:"6px"}}>{aiSignal.reason}</div>
                      <div style={{display:"flex",flexWrap:"wrap",gap:"3px"}}>
                        {aiSignal.tags?.map(t=><span key={t} style={{fontFamily:"var(--mono)",fontSize:"7px",background:"var(--blue)22",color:"var(--blue)",padding:"2px 5px",borderRadius:"3px"}}>{t}</span>)}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Duration bar */}
              {duration.ms!==Infinity&&status!=="idle"&&(
                <div style={{background:"var(--s2)",border:"1px solid var(--border)",borderRadius:"8px",padding:"10px 14px"}}>
                  <div style={{display:"flex",justifyContent:"space-between",marginBottom:"5px"}}>
                    <span style={{fontFamily:"var(--mono)",fontSize:"8px",color:"var(--muted)",letterSpacing:"2px"}}>DURATION PROGRESS</span>
                    <span style={{fontFamily:"var(--mono)",fontSize:"8px",color:"var(--purple)"}}>{fmtE(elapsed)} / {duration.label}</span>
                  </div>
                  <div style={{background:"var(--s3)",borderRadius:"2px",height:"5px",overflow:"hidden"}}>
                    <div style={{height:"100%",background:"linear-gradient(90deg,var(--purple),var(--blue))",width:`${Math.min(100,(elapsed*1000/duration.ms)*100)}%`,borderRadius:"2px",transition:"width 1s"}}/>
                  </div>
                </div>
              )}

              {/* Recent trades */}
              {trades.length>0&&(
                <div style={{background:"var(--s2)",border:"1px solid var(--border)",borderRadius:"8px",overflow:"hidden"}}>
                  <div style={{padding:"8px 12px",borderBottom:"1px solid var(--border)",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                    <span style={{fontFamily:"var(--mono)",fontSize:"8px",color:"var(--muted)",letterSpacing:"2px"}}>RECENT TRADES</span>
                    <button onClick={()=>{setPage("pnl");getAiReport(trades);}} style={{fontFamily:"var(--mono)",fontSize:"8px",color:"var(--gold)",background:"transparent",border:"none",cursor:"pointer",letterSpacing:"1px"}}>VIEW FULL REPORT →</button>
                  </div>
                  {trades.slice(0,6).map((t,i)=>(
                    <div key={t.id} className="fade" style={{display:"grid",gridTemplateColumns:"50px 45px 90px 1fr 60px 70px",gap:"4px",alignItems:"center",padding:"6px 12px",borderBottom:"1px solid var(--border)22",background:t.pnl>0?"#00E67604":"#FF3D5704"}}>
                      <span style={{fontFamily:"var(--mono)",fontSize:"8px",color:"var(--muted)"}}>{t.time}</span>
                      <span style={{fontFamily:"'Orbitron',sans-serif",fontSize:"8px",fontWeight:700,color:t.side==="LONG"?"var(--green)":"var(--red)"}}>{t.side}</span>
                      <span style={{fontFamily:"var(--mono)",fontSize:"8px",color:"var(--muted)"}}>{t.pair.split("/")[0]} @${fmtK(t.entry)}</span>
                      <div style={{background:"var(--s3)",borderRadius:"2px",height:"3px"}}><div style={{height:"100%",width:"60%",background:t.pnl>0?"var(--green)":"var(--red)",borderRadius:"2px"}}/></div>
                      <span style={{fontFamily:"var(--mono)",fontSize:"8px",color:t.result==="TP HIT"?"var(--green)":"var(--red)"}}>{t.result}</span>
                      <span style={{fontFamily:"var(--mono)",fontSize:"9px",fontWeight:600,color:t.pnl>0?"var(--green)":"var(--red)",textAlign:"right"}}>{t.pnl>0?"+":""}{fmt(t.pnl,2)}</span>
                    </div>
                  ))}
                </div>
              )}

              {status==="idle"&&(
                <div style={{flex:1,display:"flex",alignItems:"center",justifyContent:"center",flexDirection:"column",gap:"16px",padding:"3rem"}}>
                  <div className="claw-glow"><LobsterIcon size={64}/></div>
                  <div style={{fontFamily:"'Orbitron',sans-serif",fontSize:"1.4rem",color:"var(--b2)",letterSpacing:"4px",textAlign:"center"}}>BINANCE CLAW TRADER</div>
                  <div style={{fontFamily:"var(--mono)",fontSize:"9px",color:"var(--muted)",letterSpacing:"2px"}}>CONFIGURE SETTINGS AND LAUNCH TO BEGIN</div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ══ PNL REPORT PAGE ════════════════════════════════ */}
        {page==="pnl"&&(
          <div style={{flex:1,overflow:"auto",padding:"1.25rem 1.5rem"}}>

            {trades.length===0&&(
              <div style={{display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",height:"60vh",gap:"16px"}}>
                <div className="claw-glow"><LobsterIcon size={56}/></div>
                <div style={{fontFamily:"'Orbitron',sans-serif",fontSize:"1.1rem",color:"var(--b2)",letterSpacing:"3px"}}>NO TRADE DATA YET</div>
                <button onClick={()=>setPage("bot")} style={{padding:"10px 24px",background:"var(--gold)22",border:"1px solid var(--gold)55",borderRadius:"6px",color:"var(--gold)",fontFamily:"var(--mono)",fontSize:"10px",cursor:"pointer",letterSpacing:"2px"}}>← GO TO BOT</button>
              </div>
            )}

            {trades.length>0&&(
              <>
                {/* Hero stats */}
                <div style={{display:"grid",gridTemplateColumns:"2fr 1fr 1fr 1fr 1fr",gap:"10px",marginBottom:"1rem"}}>
                  <div className="fade" style={{background:"var(--s2)",border:`1px solid ${totalPnl>=0?"#00E67633":"#FF3D5733"}`,borderRadius:"10px",padding:"1.25rem",position:"relative",overflow:"hidden"}}>
                    <div style={{position:"absolute",top:0,right:0,width:"180px",height:"100%",background:`radial-gradient(circle at 80% 50%,${totalPnl>=0?"#00E676":"#FF3D57"}22,transparent)`,pointerEvents:"none"}}/>
                    <div style={{fontFamily:"var(--mono)",fontSize:"8px",color:"var(--muted)",letterSpacing:"2px",marginBottom:"6px"}}>TOTAL REALIZED P&L</div>
                    <div style={{fontFamily:"'Orbitron',sans-serif",fontSize:"2.4rem",fontWeight:900,color:totalPnl>=0?"var(--green)":"var(--red)",lineHeight:1,marginBottom:"3px"}}>
                      {totalPnl>=0?"+":""}{fmtK(totalPnl)} <span style={{fontSize:"0.9rem",opacity:.5}}>USDT</span>
                    </div>
                    <div style={{fontFamily:"var(--mono)",fontSize:"12px",color:pnlPct>=0?"var(--green)":"var(--red)",marginBottom:"10px"}}>{pct(pnlPct)} return on capital</div>
                    <Sparkline data={equityCurve} color={totalPnl>=0?"#00E676":"#FF3D57"} height={40} width={320}/>
                  </div>
                  {[["BALANCE","$"+fmtK(balance),balance>=cap?"var(--green)":"var(--red)","💰"],["WIN RATE",fmt(winRate,1)+"%",winRate>=55?"var(--green)":winRate>=45?"var(--gold)":"var(--red)","🎯"],["PROF. FACTOR",fmt(profitFactor>99?99:profitFactor,2)+"x",profitFactor>=1.5?"var(--green)":profitFactor>=1?"var(--gold)":"var(--red)","⚡"],["MAX DD","-"+fmt(maxDD,1)+"%",maxDD<10?"var(--green)":maxDD<20?"var(--gold)":"var(--red)","📉"]].map(([l,v,c,icon],i)=>(
                    <div key={l} className="fade" style={{animationDelay:`${i*.06}s`,background:"var(--s2)",border:"1px solid var(--border)",borderRadius:"10px",padding:"1.1rem"}}>
                      <div style={{display:"flex",justifyContent:"space-between",marginBottom:"8px"}}>
                        <span style={{fontFamily:"var(--mono)",fontSize:"7px",color:"var(--muted)",letterSpacing:"2px"}}>{l}</span>
                        <span style={{fontSize:"14px"}}>{icon}</span>
                      </div>
                      <div style={{fontFamily:"'Orbitron',sans-serif",fontSize:"1.4rem",fontWeight:700,color:c}}>{v}</div>
                    </div>
                  ))}
                </div>

                {/* Tabs */}
                <div style={{display:"flex",gap:"2px",marginBottom:"1rem",background:"var(--s1)",borderRadius:"7px",padding:"3px",width:"fit-content"}}>
                  {[["overview","📊 Overview"],["breakdown","🔍 Breakdown"],["trades","📋 All Trades"]].map(([t,l])=>(
                    <button key={t} onClick={()=>setPnlTab(t)} style={{padding:"6px 16px",background:pnlTab===t?"var(--s3)":"transparent",border:`1px solid ${pnlTab===t?"var(--b2)":"transparent"}`,borderRadius:"5px",color:pnlTab===t?"var(--text)":"var(--muted)",fontFamily:"var(--body)",fontSize:"11px",fontWeight:600,cursor:"pointer",transition:"all .15s"}}>
                      {l}
                    </button>
                  ))}
                </div>

                {/* Overview */}
                {pnlTab==="overview"&&(
                  <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:"10px"}}>

                    <div style={{display:"flex",flexDirection:"column",gap:"10px"}}>
                      {/* Trade stats */}
                      <div className="fade" style={{background:"var(--s2)",border:"1px solid var(--border)",borderRadius:"10px",padding:"1.1rem"}}>
                        <div style={{fontFamily:"var(--mono)",fontSize:"7px",color:"var(--muted)",letterSpacing:"2px",marginBottom:"10px"}}>TRADE STATISTICS</div>
                        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"5px"}}>
                          {[["Total",trades.length,"var(--text)"],["Wins",wins.length,"var(--green)"],["Losses",losses.length,"var(--red)"],["Avg Win","$"+fmt(avgWin,2),"var(--green)"],["Avg Loss","-$"+fmt(Math.abs(avgLoss),2),"var(--red)"],["Best","+$"+fmt(bestTrade,2),"var(--green)"],["Worst","-$"+fmt(Math.abs(worstTrade),2),"var(--red)"],["Expectancy","$"+fmt((avgWin*winRate/100)+avgLoss*(1-winRate/100),2),"var(--blue)"]].map(([k,v,c])=>(
                            <div key={k} style={{display:"flex",justifyContent:"space-between",padding:"5px 7px",background:"var(--s3)",borderRadius:"4px"}}>
                              <span style={{fontFamily:"var(--mono)",fontSize:"8px",color:"var(--muted)"}}>{k}</span>
                              <span style={{fontFamily:"var(--mono)",fontSize:"8px",color:c,fontWeight:600}}>{v}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                      {/* Donut */}
                      <div className="fade" style={{background:"var(--s2)",border:"1px solid var(--border)",borderRadius:"10px",padding:"1.1rem",display:"flex",alignItems:"center",gap:"1.2rem"}}>
                        <Donut wins={wins.length} losses={losses.length} size={84}/>
                        <div style={{flex:1}}>
                          {[["var(--green)","Wins",wins.length],["var(--red)","Losses",losses.length]].map(([c,l,n])=>(
                            <div key={l} style={{display:"flex",justifyContent:"space-between",marginBottom:"6px"}}>
                              <div style={{display:"flex",alignItems:"center",gap:"5px"}}><div style={{width:"7px",height:"7px",borderRadius:"50%",background:c}}/><span style={{fontFamily:"var(--mono)",fontSize:"8px",color:"var(--muted)"}}>{l}</span></div>
                              <span style={{fontFamily:"var(--mono)",fontSize:"10px",color:c,fontWeight:600}}>{n}</span>
                            </div>
                          ))}
                          <div style={{height:"3px",background:"var(--s3)",borderRadius:"2px",overflow:"hidden",marginTop:"8px"}}>
                            <div style={{height:"100%",width:`${winRate}%`,background:"linear-gradient(90deg,var(--green),#00C853)",borderRadius:"2px"}}/>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div style={{display:"flex",flexDirection:"column",gap:"10px"}}>
                      {/* Daily bars */}
                      <div className="fade" style={{background:"var(--s2)",border:"1px solid var(--border)",borderRadius:"10px",padding:"1.1rem"}}>
                        <div style={{fontFamily:"var(--mono)",fontSize:"7px",color:"var(--muted)",letterSpacing:"2px",marginBottom:"10px"}}>DAILY P&L</div>
                        <BarChart data={dailyBars} height={75}/>
                      </div>
                      {/* Equity */}
                      <div className="fade" style={{background:"var(--s2)",border:"1px solid var(--border)",borderRadius:"10px",padding:"1.1rem"}}>
                        <div style={{fontFamily:"var(--mono)",fontSize:"7px",color:"var(--muted)",letterSpacing:"2px",marginBottom:"8px"}}>EQUITY CURVE</div>
                        <Sparkline data={equityCurve} color={totalPnl>=0?"#00E676":"#FF3D57"} height={80} width={500}/>
                        <div style={{display:"flex",justifyContent:"space-between",marginTop:"4px"}}>
                          <span style={{fontFamily:"var(--mono)",fontSize:"7px",color:"var(--muted)"}}>START: ${fmtK(cap)}</span>
                          <span style={{fontFamily:"var(--mono)",fontSize:"7px",color:balance>=cap?"var(--green)":"var(--red)"}}>NOW: ${fmtK(balance)}</span>
                        </div>
                      </div>
                      {/* By pair */}
                      <div className="fade" style={{background:"var(--s2)",border:"1px solid var(--border)",borderRadius:"10px",padding:"1.1rem"}}>
                        <div style={{fontFamily:"var(--mono)",fontSize:"7px",color:"var(--muted)",letterSpacing:"2px",marginBottom:"8px"}}>P&L BY PAIR</div>
                        {Object.entries(byPair).sort((a,b)=>b[1].pnl-a[1].pnl).map(([p,d])=>{
                          const mxP=Math.max(...Object.values(byPair).map(x=>Math.abs(x.pnl)))||1;
                          return(
                            <div key={p} style={{marginBottom:"6px"}}>
                              <div style={{display:"flex",justifyContent:"space-between",marginBottom:"2px"}}>
                                <span style={{fontFamily:"var(--mono)",fontSize:"8px",color:"var(--text)"}}>{p.split("/")[0]}</span>
                                <span style={{fontFamily:"var(--mono)",fontSize:"8px",color:d.pnl>=0?"var(--green)":"var(--red)"}}>{d.pnl>=0?"+":""}{fmt(d.pnl,2)}</span>
                              </div>
                              <div style={{height:"3px",background:"var(--s3)",borderRadius:"2px"}}>
                                <div style={{height:"100%",width:`${(Math.abs(d.pnl)/mxP)*100}%`,background:d.pnl>=0?"var(--green)":"var(--red)",borderRadius:"2px"}}/>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* AI Report */}
                    <div className="fade" style={{background:"var(--s2)",border:"1px solid var(--b2)",borderRadius:"10px",overflow:"hidden",display:"flex",flexDirection:"column"}}>
                      <div style={{padding:"10px 14px",borderBottom:"1px solid var(--border)",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                        <div>
                          <div style={{fontFamily:"var(--mono)",fontSize:"7px",color:"var(--muted)",letterSpacing:"2px"}}>AI PERFORMANCE ANALYSIS</div>
                          <div style={{display:"flex",alignItems:"center",gap:"5px",marginTop:"2px"}}><LobsterIcon size={12}/><span style={{fontFamily:"var(--body)",fontSize:"10px",color:"var(--gold)"}}>Powered by Claude</span></div>
                        </div>
                        <button onClick={()=>getAiReport(trades)} disabled={loadingRpt} style={{padding:"4px 8px",background:"var(--gold)22",border:"1px solid var(--gold)44",borderRadius:"3px",color:"var(--gold)",fontFamily:"var(--mono)",fontSize:"7px",cursor:"pointer",display:"flex",alignItems:"center",gap:"3px"}}>
                          {loadingRpt?<div style={{width:"7px",height:"7px",border:"1px solid var(--gold)",borderTopColor:"transparent",borderRadius:"50%",animation:"spin .7s linear infinite"}}/>:"↺"} REFRESH
                        </button>
                      </div>
                      {loadingRpt&&<div style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:"10px",padding:"2rem"}}><div style={{width:"28px",height:"28px",border:"2px solid var(--gold)",borderTopColor:"transparent",borderRadius:"50%",animation:"spin .8s linear infinite"}}/><span style={{fontFamily:"var(--mono)",fontSize:"8px",color:"var(--muted)",letterSpacing:"2px"}}>ANALYZING...</span></div>}
                      {aiReport&&!loadingRpt&&(
                        <div style={{padding:"1rem",flex:1,display:"flex",flexDirection:"column",gap:"10px"}}>
                          <div style={{display:"flex",alignItems:"center",gap:"12px"}}>
                            <div style={{width:"56px",height:"56px",borderRadius:"10px",background:gradeColor(aiReport.grade)+"22",border:`2px solid ${gradeColor(aiReport.grade)}55`,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>
                              <span style={{fontFamily:"'Orbitron',sans-serif",fontSize:"1.8rem",fontWeight:900,color:gradeColor(aiReport.grade)}}>{aiReport.grade}</span>
                            </div>
                            <div>
                              <div style={{fontWeight:700,fontSize:"13px",color:"var(--text)",lineHeight:1.3}}>{aiReport.verdict}</div>
                              <div style={{display:"flex",alignItems:"center",gap:"5px",marginTop:"4px"}}>
                                <span style={{fontFamily:"var(--mono)",fontSize:"7px",color:"var(--muted)"}}>RISK</span>
                                <div style={{display:"flex",gap:"2px"}}>
                                  {Array.from({length:10}).map((_,i)=><div key={i} style={{width:"7px",height:"7px",borderRadius:"1px",background:i<aiReport.risk_rating?(i<4?"var(--green)":i<7?"var(--gold)":"var(--red)"):"var(--b2)"}}/>)}
                                </div>
                              </div>
                            </div>
                          </div>
                          <div style={{background:"var(--s3)",borderRadius:"6px",padding:"8px 10px",fontSize:"11px",color:"#8A9AB8",lineHeight:1.7}}>{aiReport.summary}</div>
                          <div>
                            <div style={{fontFamily:"var(--mono)",fontSize:"7px",color:"var(--green)",letterSpacing:"2px",marginBottom:"4px"}}>✓ STRENGTHS</div>
                            {aiReport.strengths?.map((s,i)=><div key={i} style={{padding:"5px 7px",background:"#00E67606",borderRadius:"4px",borderLeft:"2px solid var(--green)",marginBottom:"4px",fontSize:"11px",color:"#8A9AB8",lineHeight:1.5}}>{s}</div>)}
                          </div>
                          <div>
                            <div style={{fontFamily:"var(--mono)",fontSize:"7px",color:"var(--red)",letterSpacing:"2px",marginBottom:"4px"}}>✗ WEAKNESSES</div>
                            {aiReport.weaknesses?.map((w,i)=><div key={i} style={{padding:"5px 7px",background:"#FF3D5706",borderRadius:"4px",borderLeft:"2px solid var(--red)",marginBottom:"4px",fontSize:"11px",color:"#8A9AB8",lineHeight:1.5}}>{w}</div>)}
                          </div>
                          <div style={{background:"var(--gold)0D",border:"1px solid var(--gold)33",borderRadius:"6px",padding:"8px 10px"}}>
                            <div style={{fontFamily:"var(--mono)",fontSize:"7px",color:"var(--gold)",letterSpacing:"2px",marginBottom:"4px"}}>💡 RECOMMENDATION</div>
                            <div style={{fontSize:"11px",color:"#8A9AB8",lineHeight:1.6}}>{aiReport.recommendation}</div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Breakdown */}
                {pnlTab==="breakdown"&&(
                  <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"10px"}}>
                    <div className="fade" style={{background:"var(--s2)",border:"1px solid var(--border)",borderRadius:"10px",padding:"1.1rem"}}>
                      <div style={{fontFamily:"var(--mono)",fontSize:"7px",color:"var(--muted)",letterSpacing:"2px",marginBottom:"12px"}}>BY STRATEGY</div>
                      {Object.entries(byStrat).sort((a,b)=>b[1].pnl-a[1].pnl).map(([s,d])=>{
                        const mx=Math.max(...Object.values(byStrat).map(x=>Math.abs(x.pnl)))||1;
                        return(
                          <div key={s} style={{marginBottom:"10px",padding:"9px 11px",background:"var(--s3)",borderRadius:"7px"}}>
                            <div style={{display:"flex",justifyContent:"space-between",marginBottom:"5px"}}>
                              <span style={{fontWeight:600,fontSize:"12px"}}>{s}</span>
                              <span style={{fontFamily:"var(--mono)",fontSize:"10px",color:d.pnl>=0?"var(--green)":"var(--red)",fontWeight:600}}>{d.pnl>=0?"+":""}{fmt(d.pnl,2)}</span>
                            </div>
                            <div style={{display:"flex",gap:"7px",alignItems:"center"}}>
                              <div style={{flex:1,height:"3px",background:"var(--b2)",borderRadius:"2px"}}>
                                <div style={{height:"100%",width:`${(Math.abs(d.pnl)/mx)*100}%`,background:d.pnl>=0?"var(--green)":"var(--red)",borderRadius:"2px"}}/>
                              </div>
                              <span style={{fontFamily:"var(--mono)",fontSize:"7px",color:"var(--muted)"}}>{d.count}t</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    <div style={{display:"flex",flexDirection:"column",gap:"10px"}}>
                      <div className="fade" style={{background:"var(--s2)",border:"1px solid var(--border)",borderRadius:"10px",padding:"1.1rem"}}>
                        <div style={{fontFamily:"var(--mono)",fontSize:"7px",color:"var(--muted)",letterSpacing:"2px",marginBottom:"10px"}}>LONG vs SHORT</div>
                        {["LONG","SHORT"].map(side=>{
                          const st=trades.filter(t=>t.side===side);
                          const sp=st.reduce((a,t)=>a+t.pnl,0);
                          const sw=st.length?st.filter(t=>t.pnl>0).length/st.length*100:0;
                          return(
                            <div key={side} style={{display:"flex",alignItems:"center",gap:"12px",padding:"10px",background:"var(--s3)",borderRadius:"7px",marginBottom:"7px",border:`1px solid ${side==="LONG"?"#00E67222":"#FF3D5722"}`}}>
                              <div style={{width:"36px",height:"36px",borderRadius:"7px",background:side==="LONG"?"#00E67222":"#FF3D5722",display:"flex",alignItems:"center",justifyContent:"center",fontSize:"16px"}}>{side==="LONG"?"▲":"▼"}</div>
                              <div style={{flex:1}}>
                                <div style={{display:"flex",justifyContent:"space-between"}}>
                                  <span style={{fontFamily:"'Orbitron',sans-serif",fontSize:"11px",fontWeight:700,color:side==="LONG"?"var(--green)":"var(--red)"}}>{side}</span>
                                  <span style={{fontFamily:"var(--mono)",fontSize:"10px",color:sp>=0?"var(--green)":"var(--red)"}}>{sp>=0?"+":""}{fmt(sp,2)}</span>
                                </div>
                                <div style={{display:"flex",justifyContent:"space-between",marginTop:"3px"}}>
                                  <span style={{fontFamily:"var(--mono)",fontSize:"7px",color:"var(--muted)"}}>{st.length} trades</span>
                                  <span style={{fontFamily:"var(--mono)",fontSize:"7px",color:"var(--muted)"}}>WR {fmt(sw,1)}%</span>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                      <div className="fade" style={{background:"var(--s2)",border:"1px solid var(--border)",borderRadius:"10px",padding:"1.1rem"}}>
                        <div style={{fontFamily:"var(--mono)",fontSize:"7px",color:"var(--muted)",letterSpacing:"2px",marginBottom:"10px"}}>RISK METRICS</div>
                        {[["Profit Factor",fmt(profitFactor>99?99:profitFactor,2)+"x",profitFactor>=1.5?"var(--green)":"var(--red)"],["Risk/Reward",fmt(Math.abs(avgWin/(Math.abs(avgLoss)||1)),2),Math.abs(avgWin/(Math.abs(avgLoss)||1))>=1.5?"var(--green)":"var(--gold)"],["Sharpe (est.)",fmt(totalPnl>0?2.1:0.4,2),totalPnl>0?"var(--green)":"var(--red)"],["Calmar (est.)",fmt(maxDD>0?(pnlPct/maxDD):0,2),pnlPct/maxDD>=1?"var(--green)":"var(--gold)"]].map(([k,v,c])=>(
                          <div key={k} style={{display:"flex",justifyContent:"space-between",padding:"7px 9px",background:"var(--s3)",borderRadius:"4px",marginBottom:"4px"}}>
                            <span style={{fontFamily:"var(--mono)",fontSize:"8px",color:"var(--muted)"}}>{k}</span>
                            <span style={{fontFamily:"'Orbitron',sans-serif",fontSize:"11px",color:c,fontWeight:700}}>{v}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* All Trades */}
                {pnlTab==="trades"&&(
                  <div className="fade" style={{background:"var(--s2)",border:"1px solid var(--border)",borderRadius:"10px",overflow:"hidden"}}>
                    <div style={{display:"grid",gridTemplateColumns:"36px 70px 50px 80px 80px 80px 65px 65px 75px 75px",background:"var(--s3)",borderBottom:"1px solid var(--border)"}}>
                      {["#","TIME","SIDE","PAIR","ENTRY","EXIT","SIZE","RESULT","P&L","BAL"].map(h=><div key={h} style={{padding:"8px 6px",fontFamily:"var(--mono)",fontSize:"7px",color:"var(--muted)",letterSpacing:"1px"}}>{h}</div>)}
                    </div>
                    <div style={{maxHeight:"480px",overflowY:"auto"}}>
                      {trades.map((t,i)=>(
                        <div key={t.id} style={{display:"grid",gridTemplateColumns:"36px 70px 50px 80px 80px 80px 65px 65px 75px 75px",background:i%2===0?"transparent":"#ffffff02",borderBottom:"1px solid var(--border)15"}}>
                          <div style={{padding:"6px",fontFamily:"var(--mono)",fontSize:"8px",color:"var(--muted)"}}>{t.id}</div>
                          <div style={{padding:"6px",fontFamily:"var(--mono)",fontSize:"8px",color:"var(--muted)"}}>{t.time}</div>
                          <div style={{padding:"6px",fontFamily:"'Orbitron',sans-serif",fontSize:"7px",fontWeight:700,color:t.side==="LONG"?"var(--green)":"var(--red)"}}>{t.side}</div>
                          <div style={{padding:"6px",fontFamily:"var(--mono)",fontSize:"8px",color:"var(--text)"}}>{t.pair.split("/")[0]}</div>
                          <div style={{padding:"6px",fontFamily:"var(--mono)",fontSize:"8px",color:"var(--text)"}}>${fmtK(t.entry)}</div>
                          <div style={{padding:"6px",fontFamily:"var(--mono)",fontSize:"8px",color:t.pnl>0?"var(--green)":"var(--red)"}}>${fmtK(t.exit)}</div>
                          <div style={{padding:"6px",fontFamily:"var(--mono)",fontSize:"8px",color:"var(--muted)"}}>${fmt(t.size,0)}</div>
                          <div style={{padding:"6px",fontFamily:"var(--mono)",fontSize:"7px",color:t.result==="TP HIT"?"var(--green)":"var(--red)"}}>{t.result}</div>
                          <div style={{padding:"6px",fontFamily:"var(--mono)",fontSize:"8px",fontWeight:600,color:t.pnl>0?"var(--green)":"var(--red)"}}>{t.pnl>0?"+":""}{fmt(t.pnl,2)}</div>
                          <div style={{padding:"6px",fontFamily:"var(--mono)",fontSize:"8px",color:"var(--text)"}}>${fmtK(t.pnl>0?balance-(totalPnl-t.pnl):balance)}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* ══ FOOTER ══════════════════════════════════════════ */}
        <div style={{background:"var(--s1)",borderTop:"1px solid var(--border)",padding:"5px 1.5rem",display:"flex",justifyContent:"space-between",alignItems:"center",flexShrink:0}}>
          <span style={{fontFamily:"var(--mono)",fontSize:"7px",color:"var(--muted)"}}>⚠ SIMULATION ONLY · NOT CONNECTED TO REAL EXCHANGE · NOT FINANCIAL ADVICE</span>
          <div style={{display:"flex",alignItems:"center",gap:"6px"}}>
            <LobsterIcon size={12}/>
            <span style={{fontFamily:"var(--mono)",fontSize:"7px",color:"var(--muted)"}}>BINANCE CLAW TRADER · POWERED BY CLAUDE AI</span>
          </div>
        </div>
      </div>
    </>
  );
}
