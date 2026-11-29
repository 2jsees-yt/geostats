import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Activity, ArrowDownRight, ArrowUpRight, BarChart3, Check, ChevronDown,
  CircleHelp, Compass, ExternalLink, Film, Globe2, LayoutDashboard, Menu,
  Plus, Search, Settings2, ShieldCheck, Trash2, Trophy, Video, X
} from "lucide-react";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis
} from "recharts";
import { supabase } from "./supabase";
import "./style.css";

const countrySeed = [
  ["NL","Netherlands","🇳🇱"],["US","United States","🇺🇸"],["FR","France","🇫🇷"],
  ["JP","Japan","🇯🇵"],["BR","Brazil","🇧🇷"],["AU","Australia","🇦🇺"],
  ["DE","Germany","🇩🇪"],["GB","United Kingdom","🇬🇧"],["IT","Italy","🇮🇹"],
  ["ES","Spain","🇪🇸"],["SE","Sweden","🇸🇪"],["NO","Norway","🇳🇴"],
  ["FI","Finland","🇫🇮"],["PL","Poland","🇵🇱"],["MX","Mexico","🇲🇽"],
  ["CA","Canada","🇨🇦"],["AR","Argentina","🇦🇷"],["ZA","South Africa","🇿🇦"],
  ["TR","Turkey","🇹🇷"],["TH","Thailand","🇹🇭"],["ID","Indonesia","🇮🇩"],
  ["NZ","New Zealand","🇳🇿"],["CH","Switzerland","🇨🇭"],["AT","Austria","🇦🇹"]
].map(([code,name,flag])=>({code,name,flag}));

const demoVideos = [
  {id:"v1",title:"I Tried to Guess 25 Countries in a Row",published_at:"2025-11-18",youtube_id:"",thumbnail_url:"",youtube_url:"https://www.youtube.com/results?search_query=GeoGuessr",description:"DEMO DATA — replace with the creator's real video."},
  {id:"v2",title:"Can I Identify Every European Country?",published_at:"2025-10-04",youtube_id:"",thumbnail_url:"",youtube_url:"https://www.youtube.com/results?search_query=GeoGuessr",description:"DEMO DATA — replace with the creator's real video."},
  {id:"v3",title:"The Hardest GeoGuessr Challenge",published_at:"2025-08-21",youtube_id:"",thumbnail_url:"",youtube_url:"https://www.youtube.com/results?search_query=GeoGuessr",description:"DEMO DATA — replace with the creator's real video."},
  {id:"v4",title:"I Played GeoGuessr With No Moving",published_at:"2025-06-12",youtube_id:"",thumbnail_url:"",youtube_url:"https://www.youtube.com/results?search_query=GeoGuessr",description:"DEMO DATA — replace with the creator's real video."},
  {id:"v5",title:"Can You Beat My Country Streak?",published_at:"2025-03-02",youtube_id:"",thumbnail_url:"",youtube_url:"https://www.youtube.com/results?search_query=GeoGuessr",description:"DEMO DATA — replace with the creator's real video."}
];

const demoRounds = [
  ["v1",1,"NL","NL",5000],["v1",2,"FR","FR",4890],["v1",3,"JP","KR",1200],["v1",4,"US","US",4700],["v1",5,"BR","BR",4500],
  ["v2",1,"DE","DE",4980],["v2",2,"IT","IT",4900],["v2",3,"PL","CZ",2100],["v2",4,"SE","SE",4800],["v2",5,"ES","ES",4700],
  ["v3",1,"AU","AU",4300],["v3",2,"ZA","NA",900],["v3",3,"TR","TR",4600],["v3",4,"TH","TH",4200],["v3",5,"ID","MY",1800],
  ["v4",1,"CA","CA",4700],["v4",2,"GB","GB",4900],["v4",3,"NO","NO",4800],["v4",4,"FI","SE",2300],["v4",5,"CH","CH",4950],
  ["v5",1,"MX","MX",4500],["v5",2,"AR","AR",4400],["v5",3,"NZ","AU",1800],["v5",4,"AT","AT",4900],["v5",5,"NL","NL",5000]
].map((r,i)=>({id:"r"+(i+1),video_id:r[0],round_number:r[1],actual_country_code:r[2],guessed_country_code:r[3],score:r[4]}));

const countryName = (code,countries=countrySeed) =>
  countries.find(c=>c.code===code)?.name || code || "Unknown";

const countryFlag = (code,countries=countrySeed) =>
  countries.find(c=>c.code===code)?.flag || "🌐";
const fmtDate = value => value ? new Date(value+"T12:00:00").toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"}) : "No date";
const readStore = (key, fallback) => { try { const v=localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch { return fallback; } };

function App(){
  const [videos,setVideos]=useState(()=>readStore("geostats-videos",demoVideos));
  const [rounds,setRounds]=useState(()=>readStore("geostats-rounds",demoRounds));
  const [countries,setCountries]=useState(countrySeed);
  const [page,setPage]=useState("Overview");
  const [selectedVideo,setSelectedVideo]=useState(null);
  const [query,setQuery]=useState("");
  const [mobileNav,setMobileNav]=useState(false);
  const [modal,setModal]=useState(null);
  const [toast,setToast]=useState("");
  const [videoForm,setVideoForm]=useState({title:"",published_at:"",youtube_url:""});
  const [roundForm,setRoundForm]=useState({video_id:"",round_number:"",actual_country_code:"NL",guessed_country_code:"NL",score:""});
  const [activeFilter,setActiveFilter]=useState("All time");
  const [isDemo,setIsDemo]=useState(()=>readStore("geostats-demo",true));
  const [cloudLoading,setCloudLoading]=useState(!!supabase);
  const [cloudError,setCloudError]=useState("");
  const [session,setSession]=useState(null);
  const [isAdmin,setIsAdmin]=useState(false);

  function notify(message){setToast(message)}

  useEffect(()=>{if(!supabase)return;let alive=true;
    async function loadCloud(){
const [
  {data:videoData,error:videoError},
  {data:roundData,error:roundError},
  {data:countryData,error:countryError}
]=await Promise.all([
  supabase.from("videos").select("*").order("published_at",{ascending:false}),
  supabase.from("rounds").select("*").order("round_number",{ascending:true}),
  supabase.from("countries").select("*").order("name",{ascending:true})
]);
      if(!alive)return;
      if(videoError||roundError||countryError){setCloudError(videoError?.message||roundError?.message||"Could not load cloud data.");setCloudLoading(false);return;}
      setVideos(videoData||[]);
      setRounds(roundData||[]);
      setCountries(countryData||[]);
      setIsDemo(false);setCloudLoading(false);
    }
    supabase.auth.getSession().then(({data})=>{if(alive)setSession(data.session||null)});
    const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,nextSession)=>setSession(nextSession));
    loadCloud();
    return ()=>{alive=false;subscription.unsubscribe()};
  },[]);

  useEffect(()=>{
    let alive=true;
    async function checkAdmin(){
      if(!supabase||!session?.user){setIsAdmin(false);return;}
      const {data,error}=await supabase.from("admin_users").select("user_id").eq("user_id",session.user.id).maybeSingle();
      if(alive)setIsAdmin(!error&&!!data);
    }
    checkAdmin();return ()=>{alive=false};
  },[session]);

  useEffect(()=>{if(!supabase){localStorage.setItem("geostats-videos",JSON.stringify(videos));localStorage.setItem("geostats-rounds",JSON.stringify(rounds));localStorage.setItem("geostats-demo",JSON.stringify(isDemo));}},[videos,rounds,isDemo]);
  useEffect(()=>{if(toast){const t=setTimeout(()=>setToast(""),3000);return()=>clearTimeout(t)}},[toast]);
  useEffect(()=>{
    const onNavCountries=()=>setPage("Countries");
    const onNavVideos=()=>setPage("Videos");
    document.addEventListener("navigate-countries",onNavCountries);
    document.addEventListener("navigate-videos",onNavVideos);
    return ()=>{document.removeEventListener("navigate-countries",onNavCountries);document.removeEventListener("navigate-videos",onNavVideos)};
  },[]);

  const videoMap=useMemo(()=>Object.fromEntries(videos.map(v=>[v.id,v])),[videos]);
  const filteredRounds=useMemo(()=>activeFilter==="All time"?rounds:rounds.filter(r=>videoMap[r.video_id]?.published_at?.startsWith(activeFilter)),[rounds,activeFilter,videoMap]);
  const stats=useMemo(()=>{const valid=filteredRounds.filter(r=>r.actual_country_code&&r.guessed_country_code);const correct=valid.filter(r=>r.actual_country_code===r.guessed_country_code);const unique=new Set(valid.map(r=>r.actual_country_code));return {videos:activeFilter==="All time"?videos.length:new Set(filteredRounds.map(r=>r.video_id)).size,rounds:filteredRounds.length,correct:correct.length,incorrect:valid.length-correct.length,accuracy:valid.length?Math.round(correct.length/valid.length*100):0,unique:unique.size,valid:valid.length}},[videos,filteredRounds,activeFilter]);
  const countryStats=useMemo(()=>{const map={};filteredRounds.forEach(r=>{if(!r.actual_country_code)return;const code=r.actual_country_code;map[code]??={code,name:countryName(code,countries),flag:countryFlag(code,countries),seen:0,correct:0,wrong:0};map[code].seen++;if(r.guessed_country_code===code)map[code].correct++;else map[code].wrong++});return Object.values(map).sort((a,b)=>b.correct-a.correct||b.seen-a.seen)},[filteredRounds,countries]);
  const videoStats=useMemo(()=>videos.map(v=>{const rs=filteredRounds.filter(r=>r.video_id===v.id);const valid=rs.filter(r=>r.actual_country_code&&r.guessed_country_code);const correct=valid.filter(r=>r.actual_country_code===r.guessed_country_code).length;return {...v,rounds:rs.length,correct,accuracy:valid.length?Math.round(correct/valid.length*100):0,score:rs.reduce((sum,r)=>sum+(Number(r.score)||0),0)}}).sort((a,b)=>(b.published_at||"").localeCompare(a.published_at||"")),[videos,filteredRounds]);
  const topCountries=countryStats.slice(0,7);
  const monthly=useMemo(()=>{const months={};rounds.forEach(r=>{const date=videoMap[r.video_id]?.published_at;if(!date)return;const key=date.slice(0,7);months[key]??={month:new Date(key+"-15").toLocaleDateString("en-US",{month:"short",year:"2-digit"}),correct:0,total:0};if(r.actual_country_code&&r.guessed_country_code){months[key].total++;if(r.actual_country_code===r.guessed_country_code)months[key].correct++}});return Object.values(months).sort((a,b)=>a.month.localeCompare(b.month)).map(m=>({...m,accuracy:m.total?Math.round(m.correct/m.total*100):0}))},[rounds,videoMap]);
  const years=["All time",...Array.from(new Set(videos.map(v=>v.published_at?.slice(0,4)).filter(Boolean))).sort().reverse()];
  const currentVideo=selectedVideo?videos.find(v=>v.id===selectedVideo):null;
  const videoRounds=currentVideo?rounds.filter(r=>r.video_id===currentVideo.id).sort((a,b)=>a.round_number-b.round_number):[];

  async function addVideo(e){
    e.preventDefault();if(!isAdmin){notify("Sign in with an authorized admin account first.");return}if(!videoForm.title.trim()){notify("Add a video title first.");return}
    const match=videoForm.youtube_url.match(/(?:v=|youtu\.be\/)([\w-]{11})/);
    const next={title:videoForm.title.trim(),published_at:videoForm.published_at||null,youtube_url:videoForm.youtube_url||null,youtube_id:match?.[1]||null,thumbnail_url:match?.[1]?`https://img.youtube.com/vi/${match[1]}/hqdefault.jpg`:null,description:""};
    if(supabase){const {data,error}=await supabase.from("videos").insert(next).select().single();if(error){notify(`Could not save video: ${error.message}`);return}setVideos(v=>[data,...v])}else{const local={...next,id:crypto.randomUUID()};setVideos(v=>[local,...v])}
    setVideoForm({title:"",published_at:"",youtube_url:""});setModal(null);setIsDemo(false);notify("Video added.");
  }
  async function addRound(e){
    e.preventDefault();if(!isAdmin){notify("Sign in with an authorized admin account first.");return}if(!roundForm.video_id){notify("Choose a video.");return}
    const next={video_id:roundForm.video_id,round_number:Number(roundForm.round_number)||1,actual_country_code:roundForm.actual_country_code,guessed_country_code:roundForm.guessed_country_code,score:roundForm.score===""?null:Number(roundForm.score)};
    if(supabase){const {data,error}=await supabase.from("rounds").insert(next).select().single();if(error){notify(`Could not save round: ${error.message}`);return}setRounds(r=>[...r,data])}else{setRounds(r=>[...r,{...next,id:crypto.randomUUID()}])}
    setRoundForm(f=>({...f,round_number:String(rounds.filter(r=>r.video_id===f.video_id).length+2),score:""}));setModal(null);setIsDemo(false);notify("Round added.");
  }
  async function deleteVideo(id){if(!isAdmin){notify("Admin access required.");return}if(!confirm("Delete this video and all its rounds?"))return;
    if(supabase){const {error}=await supabase.from("videos").delete().eq("id",id);if(error){notify(`Could not delete video: ${error.message}`);return}}
    setVideos(v=>v.filter(x=>x.id!==id));setRounds(r=>r.filter(x=>x.video_id!==id));if(selectedVideo===id){setSelectedVideo(null);setPage("Videos")}notify("Video deleted.");
  }
  async function deleteRound(id){if(!isAdmin){notify("Admin access required.");return}if(supabase){const {error}=await supabase.from("rounds").delete().eq("id",id);if(error){notify(`Could not delete round: ${error.message}`);return}}setRounds(r=>r.filter(x=>x.id!==id));notify("Round deleted.")}
  function resetDemo(){if(supabase){notify("Demo reset is disabled while cloud storage is connected.");return}if(!confirm("Reset the app to its fictional demo data? Your local edits will be lost."))return;setVideos(demoVideos);setRounds(demoRounds);setIsDemo(true);setSelectedVideo(null);setPage("Overview");notify("Demo data restored.")}
  function openVideo(id){setSelectedVideo(id);setPage("Video detail")}
  const nav=[["Overview",LayoutDashboard],["Videos",Film],["Countries",Globe2],["Statistics",BarChart3]];
  const pageTitle=selectedVideo&&page==="Video detail"?"Video details":page;
  const navClick=p=>{setPage(p);setSelectedVideo(null);setMobileNav(false)};

  return <div className="app-shell">
    <aside className={`sidebar ${mobileNav?"mobile-open":""}`}>
      <div className="brand"><div className="brand-mark"><Compass size={21}/></div><div><b>GeoStats</b><span>CREATOR ANALYTICS</span></div><button className="mobile-close icon-btn" onClick={()=>setMobileNav(false)}><X size={18}/></button></div>
      <div className="workspace-label">WORKSPACE</div>
      <nav>{nav.map(([label,Icon])=><button key={label} className={`nav-item ${page===label||(label==="Videos"&&page==="Video detail")?"active":""}`} onClick={()=>navClick(label)}><Icon size={18}/><span>{label}</span>{label==="Videos"&&<span className="nav-count">{videos.length}</span>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="creator-card"><div className="avatar">GG</div><div><b>Creator dashboard</b><span>GeoGuessr channel</span></div><span className="online-dot"/></div><button className={`nav-item ${page==="Admin"?"active":""}`} onClick={()=>{setPage("Admin");setSelectedVideo(null);setMobileNav(false)}}><Settings2 size={18}/><span>Admin & data</span></button><div className="sidebar-foot">GEOSTATS <span>v1.1</span></div></div>
    </aside>
    {mobileNav&&<div className="scrim" onClick={()=>setMobileNav(false)}/>}
    <main className="main-area">
      <header className="topbar"><button className="mobile-menu icon-btn" onClick={()=>setMobileNav(true)}><Menu size={20}/></button><div className="breadcrumbs">Workspace <span>/</span> <b>{pageTitle}</b></div><div className="top-actions"><div className="sync-status"><span className={supabase&&!cloudLoading&&!cloudError?"connected-dot":""}/>{!supabase?"Local data":cloudLoading?"Connecting…":cloudError?"Cloud error":"Cloud data"}</div>{session?.user&&<span className="small muted">{session.user.email}</span>}<div className="profile" title={session?.user?.email||"Not signed in"}>{session?.user?.email?.[0]?.toUpperCase()||"E"}</div></div></header>
      <div className="content">
        {cloudError&&<div className="data-warning"><CircleHelp size={16}/><span>Could not load Supabase data: {cloudError}. Check the project URL, anon key, table names and read policies.</span></div>}
        {isDemo&&!supabase&&<div className="demo-banner"><div className="demo-icon"><ShieldCheck size={16}/></div><div><b>Preview mode · fictional demo data</b><span>These numbers are examples, not the YouTuber's real results. Add verified videos and rounds in Admin.</span></div><button onClick={()=>setPage("Admin")}>Add real data <ArrowUpRight size={14}/></button></div>}
        {page==="Overview"&&<Overview stats={stats} years={years} activeFilter={activeFilter} setActiveFilter={setActiveFilter} topCountries={topCountries} videoStats={videoStats} monthly={monthly} openVideo={openVideo} countryStats={countryStats}/>}
        {page==="Videos"&&<Videos videos={videoStats} query={query} setQuery={setQuery} openVideo={openVideo} deleteVideo={deleteVideo}/>}
        {page==="Video detail"&&currentVideo&&<VideoDetail video={currentVideo} rounds={videoRounds} deleteRound={deleteRound} onBack={()=>setPage("Videos")}/>}
        {page==="Countries"&&<Countries
  countryStats={countryStats}
  rounds={filteredRounds}
  countries={countries}
/>}
        {page==="Statistics"&&<Statistics stats={stats} monthly={monthly} videoStats={videoStats} countryStats={countryStats}/>}
        {page==="Admin"&&<Admin videos={videos} rounds={rounds} setModal={setModal} resetDemo={resetDemo} isDemo={isDemo} supabaseConnected={!!supabase} session={session} isAdmin={isAdmin} cloudLoading={cloudLoading} onSignIn={async(email,password)=>{const {error}=await supabase.auth.signInWithPassword({email,password});if(error)notify(`Login failed: ${error.message}`);else notify("Signed in. Checking admin access…")}} onSignOut={async()=>{await supabase.auth.signOut();notify("Signed out.")}} onDeleteVideo={deleteVideo}/>}
      </div>
      <footer className="footer"><span>GEOSTATS ANALYTICS</span><span>Built for GeoGuessr video tracking · {supabase?"Supabase cloud storage":"Browser storage mode"}</span></footer>
    </main>
    {modal==="video"&&<Modal title="Add a YouTube video" onClose={()=>setModal(null)}><form className="form-stack" onSubmit={addVideo}><Field label="Video title"><input required value={videoForm.title} onChange={e=>setVideoForm({...videoForm,title:e.target.value})} placeholder="e.g. Guessing 50 countries"/></Field><Field label="Publish date"><input type="date" value={videoForm.published_at} onChange={e=>setVideoForm({...videoForm,published_at:e.target.value})}/></Field><Field label="YouTube URL"><input value={videoForm.youtube_url} onChange={e=>setVideoForm({...videoForm,youtube_url:e.target.value})} placeholder="https://youtube.com/watch?v=..."/></Field><div className="form-note">A YouTube thumbnail is generated automatically when the URL contains a video ID.</div><button className="primary-btn" type="submit" disabled={!isAdmin}><Plus size={16}/> Save video</button></form></Modal>}
  {modal==="round"&&<Modal title="Add a GeoGuessr round" onClose={()=>setModal(null)}><form className="form-stack" onSubmit={addRound}><Field label="Video"><select required value={roundForm.video_id} onChange={e=>setRoundForm({...roundForm,video_id:e.target.value})}><option value="">Select a video</option>{videos.map(v=><option key={v.id} value={v.id}>{v.title}</option>)}</select></Field><Field label="Round number"><input required type="number" min="1" value={roundForm.round_number} onChange={e=>setRoundForm({...roundForm,round_number:e.target.value})}/></Field><div className="form-grid">
  <Field label="Actual country">
    <CountrySelect
      value={roundForm.actual_country_code}
      countries={countries}
      onChange={v=>setRoundForm({...roundForm,actual_country_code:v})}
    />
  </Field>

  <Field label="Guessed country">
    <CountrySelect
      value={roundForm.guessed_country_code}
      countries={countries}
      onChange={v=>setRoundForm({...roundForm,guessed_country_code:v})}
    />
  </Field>
</div><Field label="Score (optional)"><input type="number" min="0" value={roundForm.score} onChange={e=>setRoundForm({...roundForm,score:e.target.value})} placeholder="e.g. 4820"/></Field><div className="form-note">Correctness is calculated automatically by comparing the two countries.</div><button className="primary-btn" type="submit" disabled={!isAdmin}><Plus size={16}/> Save round</button></form></Modal>}
    {toast&&<div className="toast"><Check size={16}/>{toast}</div>}
  </div>;
}
function Field({label,children}){return <label className="field"><span>{label}</span>{children}</label>}
function CountrySelect({value,onChange,countries}){
  return (
    <select value={value} onChange={e=>onChange(e.target.value)}>
      {countries.map(c=>(
        <option key={c.code} value={c.code}>
          {c.flag} {c.name}
        </option>
      ))}
    </select>
  );
}
function PageHeading({eyebrow,title,description,action}){return <div className="page-heading"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{description}</p></div>{action}</div>}
function StatCard({label,value,sub,icon:Icon,tone="blue",trend}){return <div className="stat-card"><div className="stat-top"><span>{label}</span><div className={`stat-icon ${tone}`}><Icon size={17}/></div></div><div className="stat-value">{value}</div><div className="stat-sub">{trend&&<span className="trend"><ArrowUpRight size={13}/>{trend}</span>}{sub}</div></div>}
function Overview({stats,years,activeFilter,setActiveFilter,topCountries,videoStats,monthly,openVideo,countryStats}){
 const best=[...videoStats].sort((a,b)=>b.correct-a.correct)[0];
 return <><PageHeading eyebrow="YOUR CHANNEL AT A GLANCE" title="Overview" description="A complete picture of your GeoGuessr performance across every tracked video." action={<select className="period-select" value={activeFilter} onChange={e=>setActiveFilter(e.target.value)}>{years.map(y=><option key={y}>{y}</option>)}</select>}/>
 <div className="stat-grid"><StatCard label="Total videos" value={stats.videos.toLocaleString()} sub="Tracked on this dashboard" icon={Video} tone="violet"/><StatCard label="Total rounds" value={stats.rounds.toLocaleString()} sub="Rounds with recorded data" icon={Activity} tone="blue"/><StatCard label="Correct guesses" value={stats.correct.toLocaleString()} sub={`${stats.incorrect} incorrect guesses`} icon={Check} tone="green"/><StatCard label="Accuracy rate" value={`${stats.accuracy}%`} sub={`${stats.valid} scored rounds`} icon={Trophy} tone="amber"/><StatCard label="Unique countries" value={stats.unique.toLocaleString()} sub="Actual locations encountered" icon={Globe2} tone="cyan"/></div>
 <div className="dashboard-grid"><section className="panel performance-panel"><PanelTitle title="Performance over time" subtitle="Correct answers and total rounds by video month" right={<span className="legend"><i/> Accuracy</span>}/><div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><AreaChart data={monthly} margin={{top:10,right:10,left:-20,bottom:0}}><defs><linearGradient id="accFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#7c6cff" stopOpacity={.3}/><stop offset="95%" stopColor="#7c6cff" stopOpacity={0}/></linearGradient></defs><CartesianGrid stroke="#252d40" vertical={false}/><XAxis dataKey="month" tick={{fill:"#778198",fontSize:11}} axisLine={false} tickLine={false}/><YAxis domain={[0,100]} tick={{fill:"#778198",fontSize:11}} axisLine={false} tickLine={false} tickFormatter={v=>v+"%"}/><Tooltip contentStyle={{background:"#151c2b",border:"1px solid #29334a",borderRadius:10,color:"#fff"}} formatter={v=>[`${v}%`,"Accuracy"]}/><Area type="monotone" dataKey="accuracy" stroke="#8b7cff" strokeWidth={2.5} fill="url(#accFill)" activeDot={{r:5,fill:"#a69bff"}}/></AreaChart></ResponsiveContainer></div></section>
 <section className="panel countries-panel"><PanelTitle title="Top countries" subtitle="Most correctly identified"/><div className="country-rank-list">{topCountries.length?topCountries.map((c,i)=><div className="country-rank" key={c.code}><span className="rank-num">{String(i+1).padStart(2,"0")}</span><span className="flag">{c.flag}</span><span className="country-name">{c.name}</span><div className="mini-bar"><i style={{width:`${Math.max(4,c.correct/(topCountries[0]?.correct||1)*100)}%`}}/></div><b>{c.correct}</b></div>):<Empty text="No country data yet"/>}</div><button className="text-link" onClick={()=>document.dispatchEvent(new CustomEvent("navigate-countries"))}>Explore all countries <ArrowUpRight size={14}/></button></section></div>
 <div className="section-head"><div><div className="eyebrow">RECENT ACTIVITY</div><h2>Latest videos</h2></div><button className="text-link" onClick={()=>document.dispatchEvent(new CustomEvent("navigate-videos"))}>View all videos <ArrowUpRight size={14}/></button></div>
 <div className="video-table panel"><table><thead><tr><th>VIDEO</th><th>DATE</th><th>ROUNDS</th><th>CORRECT</th><th>ACCURACY</th><th/></tr></thead><tbody>{videoStats.slice(0,4).map(v=><tr key={v.id} onClick={()=>openVideo(v.id)} className="click-row"><td><div className="video-cell"><Thumbnail video={v}/><b>{v.title}</b></div></td><td>{fmtDate(v.published_at)}</td><td>{v.rounds}</td><td className="good-text">{v.correct}</td><td><Accuracy value={v.accuracy}/></td><td><ExternalLink size={15} className="muted"/></td></tr>)}</tbody></table>{!videoStats.length&&<Empty text="Add a video to get started"/>}</div>
 {best&&<div className="insight-strip"><div className="insight-icon"><Trophy size={18}/></div><div><b>Top performance</b><span>“{best.title}” currently leads with {best.correct} correct guesses across {best.rounds} rounds.</span></div></div>}
 </>;
}
function PanelTitle({title,subtitle,right}){return <div className="panel-title"><div><h3>{title}</h3><p>{subtitle}</p></div>{right}</div>}
function Thumbnail({video}){return <div className="thumb">{video.thumbnail_url?<img src={video.thumbnail_url} alt="" onError={e=>e.currentTarget.style.display="none"}/>:<div className="thumb-placeholder"><Globe2 size={20}/></div>}</div>}
function Accuracy({value}){return <div className="accuracy-cell"><div className="accuracy-track"><i style={{width:value+"%"}}/></div><b>{value}%</b></div>}
function Empty({text}){return <div className="empty-state"><Globe2 size={24}/><span>{text}</span></div>}
function Videos({videos,query,setQuery,openVideo,deleteVideo}){const filtered=videos.filter(v=>v.title.toLowerCase().includes(query.toLowerCase()));return <><PageHeading eyebrow="VIDEO LIBRARY" title="All videos" description="Browse every tracked GeoGuessr upload and dive into its round-by-round results." action={<span className="result-count">{videos.length} videos tracked</span>}/><div className="toolbar"><div className="search-box"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search videos..."/></div><span className="muted small">{filtered.length} results</span></div><div className="video-grid">{filtered.map(v=><article className="video-card" key={v.id}><button className="video-card-main" onClick={()=>openVideo(v.id)}><div className="card-thumb"><Thumbnail video={v}/><span className="round-chip">{v.rounds} ROUNDS</span></div><div className="video-card-body"><div className="date-line">{fmtDate(v.published_at)}</div><h3>{v.title}</h3><div className="video-metrics"><span><Check size={14}/>{v.correct} correct</span><span><Activity size={14}/>{v.accuracy}% accuracy</span></div><Accuracy value={v.accuracy}/></div></button><div className="video-card-foot"><span>{v.rounds} tracked rounds</span><button className="icon-btn danger-hover" onClick={()=>deleteVideo(v.id)} title="Delete video"><Trash2 size={15}/></button></div></article>)}</div>{!filtered.length&&<Empty text="No videos match your search."/>}</>}
function VideoDetail({video,rounds,deleteRound,onBack}){const correct=rounds.filter(r=>r.actual_country_code===r.guessed_country_code).length;return <><button className="back-link" onClick={onBack}>← Back to videos</button><PageHeading eyebrow="VIDEO BREAKDOWN" title={video.title} description={`Published ${fmtDate(video.published_at)} · ${rounds.length} tracked rounds`} action={video.youtube_url&&<a className="secondary-btn" href={video.youtube_url} target="_blank" rel="noreferrer">Watch on YouTube <ExternalLink size={14}/></a>}/><div className="stat-grid detail-stats"><StatCard label="Rounds" value={rounds.length} sub="Recorded rounds" icon={Activity}/><StatCard label="Correct" value={correct} sub="Correct country guesses" icon={Check} tone="green"/><StatCard label="Incorrect" value={rounds.length-correct} sub="Incorrect country guesses" icon={X} tone="amber"/><StatCard label="Accuracy" value={`${rounds.length?Math.round(correct/rounds.length*100):0}%`} sub="Correct / total rounds" icon={Trophy} tone="violet"/></div><section className="panel"><PanelTitle title="Round-by-round results" subtitle="Actual location compared with the creator's guess"/><div className="video-table"><table><thead><tr><th>ROUND</th><th>ACTUAL COUNTRY</th><th>GUESSED COUNTRY</th><th>RESULT</th><th>SCORE</th><th/></tr></thead><tbody>{rounds.map(r=>{const ok=r.actual_country_code===r.guessed_country_code;return <tr key={r.id}><td className="round-number">#{r.round_number}</td><td><span className="flag">{countryFlag(r.actual_country_code)}</span>{countryName(r.actual_country_code)}</td><td><span className="flag">{countryFlag(r.guessed_country_code)}</span>{countryName(r.guessed_country_code)}</td><td><span className={`status-pill ${ok?"success":"error"}`}>{ok?<Check size={12}/>:<X size={12}/>} {ok?"Correct":"Incorrect"}</span></td><td>{r.score==null?"—":Number(r.score).toLocaleString()}</td><td><button className="icon-btn danger-hover" onClick={()=>deleteRound(r.id)} title="Delete round"><Trash2 size={14}/></button></td></tr>})}</tbody></table>{!rounds.length&&<Empty text="No rounds recorded for this video yet."/>}</div></section></>}
function Countries({countryStats,rounds,countries}){const max=Math.max(1,...countryStats.map(c=>c.seen));return <><PageHeading eyebrow="GEOGRAPHIC BREAKDOWN" title="Countries" description="See which countries appear most often and where guesses are most accurate."/><div className="country-overview-grid"><div className="panel country-map-panel"><PanelTitle title="World coverage" subtitle="Countries encountered in tracked rounds"/><WorldDots countryStats={countryStats}/><div className="map-legend"><span><i className="dot seen"/> Encountered</span><span><i className="dot unseen"/> Not tracked</span></div><div className="map-footnote">Interactive geographic coverage visualization is planned; country-level records are available in the table.</div></div><div className="panel country-summary"><div className="eyebrow">GLOBAL COVERAGE</div><div className="big-number">{countryStats.length}<small> / {countries.length}</small></div><p>Unique countries encountered in tracked rounds</p><div className="coverage-track"><i style={{width:`${countryStats.length/countries.length*100}%`}}/></div><div className="summary-bottom"><span>Countries tracked</span><b>{countryStats.length}</b></div></div></div><section className="panel country-table-panel"><PanelTitle title="Country leaderboard" subtitle="Ranked by correct guesses"/><div className="video-table"><table><thead><tr><th>COUNTRY</th><th>ROUNDS SEEN</th><th>CORRECT</th><th>INCORRECT</th><th>ACCURACY</th></tr></thead><tbody>{countryStats.map((c,i)=><tr key={c.code}><td><span className="rank-num">{String(i+1).padStart(2,"0")}</span><span className="flag">{c.flag}</span><b>{c.name}</b></td><td>{c.seen}</td><td className="good-text">{c.correct}</td><td className="bad-text">{c.wrong}</td><td><Accuracy value={c.seen?Math.round(c.correct/c.seen*100):0}/></td></tr>)}</tbody></table>{!countryStats.length&&<Empty text="No country data yet."/>}</div></section></>}
function WorldDots({countryStats}){const active=new Set(countryStats.map(c=>c.code));const dots=Array.from({length:145},(_,i)=>({x:((i*37)%97)+1,y:((i*19+Math.floor(i/7)*11)%72)+12,active:i%3===0||active.size>0&&i%5===0}));return <div className="world-dots" aria-label="Decorative world coverage visualization"><svg viewBox="0 0 720 310" role="img"><defs><pattern id="dots" width="18" height="18" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.25" fill="#303b52"/></pattern></defs><rect width="720" height="310" fill="url(#dots)"/>{dots.map((d,i)=><circle key={i} cx={d.x*7.2} cy={d.y*3.1} r={d.active?2.1:1.2} fill={d.active?"#8b7cff":"#344057"} opacity={d.active?.95:.35}/>)}</svg></div>}
function Statistics({stats,monthly,videoStats,countryStats}){const best=[...videoStats].sort((a,b)=>b.accuracy-a.accuracy).slice(0,5);const top=countryStats.slice(0,8);return <><PageHeading eyebrow="DEEP DIVE" title="Statistics" description="Explore accuracy trends, country patterns and your strongest video performances."/><div className="stat-grid"><StatCard label="Overall accuracy" value={`${stats.accuracy}%`} sub="Across all recorded rounds" icon={Trophy} tone="violet"/><StatCard label="Avg. correct / video" value={videoStats.length?(videoStats.reduce((s,v)=>s+v.correct,0)/videoStats.length).toFixed(1):"0"} sub="Mean correct guesses" icon={Activity}/><StatCard label="Best video accuracy" value={`${Math.max(0,...videoStats.map(v=>v.accuracy))}%`} sub="Highest individual video" icon={ArrowUpRight} tone="green"/><StatCard label="Total scored points" value={videoStats.reduce((s,v)=>s+v.score,0).toLocaleString()} sub="Sum of entered round scores" icon={Trophy} tone="amber"/></div><div className="dashboard-grid"><section className="panel performance-panel"><PanelTitle title="Accuracy trend" subtitle="Monthly correct-guess percentage"/><div className="chart-wrap tall"><ResponsiveContainer width="100%" height="100%"><AreaChart data={monthly}><defs><linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#42c6a5" stopOpacity={.28}/><stop offset="100%" stopColor="#42c6a5" stopOpacity={0}/></linearGradient></defs><CartesianGrid stroke="#252d40" vertical={false}/><XAxis dataKey="month" tick={{fill:"#778198",fontSize:11}} axisLine={false} tickLine={false}/><YAxis domain={[0,100]} tick={{fill:"#778198",fontSize:11}} axisLine={false} tickLine={false} tickFormatter={v=>v+"%"}/><Tooltip contentStyle={{background:"#151c2b",border:"1px solid #29334a",borderRadius:10}} formatter={v=>[v+"%","Accuracy"]}/><Area dataKey="accuracy" stroke="#42c6a5" fill="url(#trendFill)" strokeWidth={2.5}/></AreaChart></ResponsiveContainer></div></section><section className="panel"><PanelTitle title="Country appearances" subtitle="Most frequently encountered countries"/><div className="chart-wrap tall"><ResponsiveContainer width="100%" height="100%"><BarChart data={top} layout="vertical" margin={{left:4,right:8}}><CartesianGrid stroke="#252d40" horizontal={false}/><XAxis type="number" tick={{fill:"#778198",fontSize:10}} axisLine={false} tickLine={false}/><YAxis type="category" dataKey="name" width={104} tick={{fill:"#aeb7ca",fontSize:11}} axisLine={false} tickLine={false}/><Tooltip contentStyle={{background:"#151c2b",border:"1px solid #29334a",borderRadius:10}}/><Bar dataKey="seen" fill="#8b7cff" radius={[0,5,5,0]}/></BarChart></ResponsiveContainer></div></section></div><section className="panel best-panel"><PanelTitle title="Best video performances" subtitle="Ranked by accuracy · minimum one recorded round"/><div className="video-table"><table><thead><tr><th>RANK</th><th>VIDEO</th><th>ROUNDS</th><th>CORRECT</th><th>ACCURACY</th></tr></thead><tbody>{best.map((v,i)=><tr key={v.id}><td><span className={`medal medal-${i+1}`}>{i+1}</span></td><td><b>{v.title}</b></td><td>{v.rounds}</td><td className="good-text">{v.correct}</td><td><Accuracy value={v.accuracy}/></td></tr>)}</tbody></table>{!best.length&&<Empty text="No video statistics yet."/>}</div></section></>}
function Admin({videos,rounds,setModal,resetDemo,isDemo,supabaseConnected,session,isAdmin,cloudLoading,onSignIn,onSignOut,onDeleteVideo}){
 const [email,setEmail]=useState("");const [password,setPassword]=useState("");
 return <><PageHeading eyebrow="DATA MANAGEMENT" title="Admin & data" description="Sign in to manage the shared video catalogue and GeoGuessr round results."/>
 {!supabaseConnected&&<section className="panel setup-panel"><PanelTitle title="Supabase is not configured" subtitle="Cloud login is unavailable until the environment variables are set"/><p className="muted">Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your Vercel project settings, then redeploy.</p></section>}
 {supabaseConnected&&<section className="panel setup-panel"><PanelTitle title="Administrator login" subtitle="Only accounts added to the admin_users table can edit shared data"/>
 {cloudLoading?<p>Connecting to Supabase…</p>:!session?<form className="form-stack" onSubmit={e=>{e.preventDefault();onSignIn(email,password)}}><Field label="Email address"><input type="email" required autoComplete="username" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/></Field><Field label="Password"><input type="password" required autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Your Supabase Auth password"/></Field><button className="primary-btn" type="submit">Sign in</button></form>:<div className="connection-row"><div className="connection-copy"><b>{session.user.email}</b><span>{isAdmin?"Admin access active. You can add and delete videos and rounds.":"Signed in, but this account is not listed in admin_users yet."}</span></div><span className={`status-pill ${isAdmin?"success":"neutral"}`}>{isAdmin?"Admin":"No admin access"}</span><button className="secondary-btn" onClick={onSignOut}>Sign out</button></div>}
 </section>}
 <div className="admin-cards"><div className="panel admin-card"><div className="admin-card-icon purple"><Film size={20}/></div><div><b>{videos.length} videos</b><span>{supabaseConnected?"Loaded from Supabase":"Stored in this browser"}</span></div><button className="secondary-btn" disabled={!isAdmin} onClick={()=>setModal("video")}>Add video <Plus size={14}/></button></div><div className="panel admin-card"><div className="admin-card-icon green"><Activity size={20}/></div><div><b>{rounds.length} rounds</b><span>Country guesses recorded</span></div><button className="secondary-btn" disabled={!isAdmin||!videos.length} onClick={()=>setModal("round")}>Add round <Plus size={14}/></button></div></div>
 <section className="panel setup-panel"><PanelTitle title="Database connection" subtitle="Current data storage status"/><div className="connection-row"><div className="connection-indicator"><span className={supabaseConnected?"connected":""}/></div><div className="connection-copy"><b>{supabaseConnected?"Supabase cloud configured":"Browser storage active"}</b><span>{supabaseConnected?"Videos and rounds are loaded from Supabase. Changes require an authorized admin login.":"This version stores changes in this browser only."}</span></div><span className={`status-pill ${supabaseConnected?"success":"neutral"}`}>{supabaseConnected?"Cloud":"Local only"}</span></div>
 {!supabaseConnected&&<div className="setup-steps"><div><b>01</b><span>Set VITE_SUPABASE_URL in Vercel.</span></div><div><b>02</b><span>Set VITE_SUPABASE_ANON_KEY in Vercel.</span></div><div><b>03</b><span>Redeploy the website after saving the variables.</span></div></div>}</section>
 {!supabaseConnected&&<section className="panel data-panel"><PanelTitle title="Local data tools" subtitle="Demo data is only stored in this browser"/><div className="data-tool-row"><div><b>{isDemo?"Demo dataset is active":"Custom dataset active"}</b><span>{isDemo?"Fictional example records are loaded.":"You have made changes to the initial dataset."}</span></div><button className="secondary-btn" onClick={resetDemo}>Restore demo data</button></div></section>}
 <section className="panel"><PanelTitle title="Current videos" subtitle={isAdmin?"Delete a video to remove all associated rounds":"Sign in as an administrator to manage videos"}/><div className="video-table"><table><thead><tr><th>VIDEO</th><th>PUBLISHED</th><th>ROUNDS</th><th/></tr></thead><tbody>{videos.map(v=><tr key={v.id}><td><b>{v.title}</b></td><td>{fmtDate(v.published_at)}</td><td>{rounds.filter(r=>r.video_id===v.id).length}</td><td><button className="icon-btn danger-hover" disabled={!isAdmin} onClick={()=>onDeleteVideo(v.id)}><Trash2 size={15}/></button></td></tr>)}</tbody></table>{!videos.length&&<Empty text="No videos have been added yet."/>}</div></section>
 </>;
}
function Modal({title,onClose,children}){return <div className="modal-backdrop" onMouseDown={e=>e.target===e.currentTarget&&onClose()}><div className="modal"><div className="modal-head"><h2>{title}</h2><button className="icon-btn" onClick={onClose}><X size={18}/></button></div>{children}</div></div>}

const root=createRoot(document.getElementById("root"));
root.render(<App/>);
