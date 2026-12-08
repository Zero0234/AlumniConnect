import React, { useMemo, useState } from 'react';
import {
  Activity, AlertCircle, Archive, ArrowRight, ArrowUpRight, Award, Bell,
  BookOpen, BriefcaseBusiness, CalendarDays, CheckCheck, ChevronDown,
  ChevronLeft, ChevronRight, ClipboardList, Clock3, Download, Ellipsis,
  Eye, FileBarChart, FileText, Filter, GraduationCap, LayoutDashboard,
  LogOut, Mail, Menu, MessageSquare, MoreHorizontal, Paperclip, Pencil,
  Plus, Search, Send, Settings as SettingsIcon, ShieldCheck,
  SlidersHorizontal, Sparkles, Star, Trophy, Upload, Users, UserRound,
  UserRoundCheck, UserRoundPlus, X, CalendarCheck, MapPin, PanelLeftClose,
  PanelLeftOpen, Gift, LockKeyhole, Smartphone, Save, EyeOff,
  CircleDollarSign, HeartHandshake, Megaphone, CheckCircle2, RotateCcw
} from 'lucide-react';

const navItems = [
  { id: 'Dashboard', icon: LayoutDashboard },
  { id: 'Alumni Records', icon: Users },
  { id: 'Event Management', icon: CalendarDays },
  { id: 'Visit Log', icon: ClipboardList },
  { id: 'Engagement Points', icon: Award },
  { id: 'Announcements', icon: Megaphone },
  { id: 'Yearbook Availability', icon: BookOpen },
  { id: 'Job Opportunities', icon: BriefcaseBusiness },
  { id: 'Reports & Analytics', icon: FileBarChart },
  { id: 'Messages', icon: MessageSquare },
  { id: 'Settings', icon: SettingsIcon },
];

const alumniSeed = [
  ['2024-001','Juan Miguel Santos','2024','BS Information Technology','College of Computer Studies','Employed'],
  ['2024-002','Maria Angelica Reyes','2024','BS Business Administration','College of Business','Employed'],
  ['2023-014','John Patrick Dela Cruz','2023','BS Civil Engineering','College of Engineering','Self-employed'],
  ['2023-021','Sofia Mae Villanueva','2023','BS Accountancy','College of Business','Further Studies'],
  ['2022-008','Gabriel Flores','2022','BS Information Technology','College of Computer Studies','Employed'],
  ['2022-019','Andrea Mendoza','2022','Bachelor of Secondary Education','College of Education','Seeking'],
  ['2021-033','Paolo Garcia','2021','BS Hospitality Management','College of Hospitality','Employed'],
  ['2021-041','Nicole Bautista','2021','BS Psychology','College of Arts & Sciences','Employed'],
  ['2020-017','Rafael Lim','2020','BS Civil Engineering','College of Engineering','Self-employed'],
  ['2019-026','Camille Navarro','2019','BS Accountancy','College of Business','Employed'],
];

const visitsSeed = [
  ['VL-2418','Maria Angelica Reyes','Alumni Homecoming','Nov 28, 2024','10:24 AM','Campus Tour','Completed'],
  ['VL-2417','Juan Miguel Santos','Transcript Request','Nov 28, 2024','09:45 AM','Registrar','Completed'],
  ['VL-2416','Sofia Mae Villanueva','Career Consultation','Nov 27, 2024','02:18 PM','Career Center','In progress'],
  ['VL-2415','Gabriel Flores','Library Access','Nov 27, 2024','11:06 AM','Library','Completed'],
  ['VL-2414','Andrea Mendoza','Alumni ID Renewal','Nov 26, 2024','03:32 PM','Alumni Office','Pending'],
  ['VL-2413','Paolo Garcia','Document Pickup','Nov 26, 2024','01:20 PM','Registrar','Completed'],
  ['VL-2412','Nicole Bautista','Campus Visit','Nov 25, 2024','09:12 AM','Main Lobby','Completed'],
];

const jobsSeed = [
  { title:'Full-Stack Web Developer', company:'TechNova Solutions', type:'Full-time', place:'Quezon City, Philippines', salary:'₱35,000 – ₱55,000', status:'Active', color:'blue', initials:'TN' },
  { title:'Junior Accountant', company:'BPO Prime Services', type:'Full-time', place:'Makati City, Philippines', salary:'₱25,000 – ₱32,000', status:'Active', color:'purple', initials:'BP' },
  { title:'Human Resources Assistant', company:'Nexus Support', type:'Part-time', place:'Hybrid · Manila', salary:'₱18,000 – ₱24,000', status:'Pending', color:'orange', initials:'NS' },
  { title:'UI/UX Designer', company:'PixelCraft Studio', type:'Full-time', place:'Remote · Philippines', salary:'₱30,000 – ₱45,000', status:'Active', color:'green', initials:'PC' },
  { title:'Marketing Associate', company:'BrightPath Inc.', type:'Full-time', place:'Pasig City, Philippines', salary:'₱22,000 – ₱28,000', status:'Active', color:'pink', initials:'BP' },
  { title:'Data Analyst', company:'Insight Labs', type:'Contract', place:'Taguig City, Philippines', salary:'₱40,000 – ₱60,000', status:'Closed', color:'cyan', initials:'IL' },
];

const eventsSeed = [
  { title:'65th Alumni Night', date:'December 14, 2024', time:'5:00 PM – 10:00 PM', place:'Columban College Gymnasium', type:'Homecoming', status:'Published', attendees:824, capacity:1000, accent:'navy' },
  { title:'Grand Motorcade', date:'December 13, 2024', time:'7:00 AM – 10:00 AM', place:'Olongapo City', type:'Community', status:'Published', attendees:312, capacity:500, accent:'gold' },
  { title:'Meet & Greet: Batch 1999', date:'January 18, 2025', time:'2:00 PM – 5:00 PM', place:'CC Alumni Hall', type:'Reunion', status:'Draft', attendees:48, capacity:120, accent:'blue' },
];

function cx(...classes) { return classes.filter(Boolean).join(' '); }
function initials(name='Admin') { return name.split(' ').map(x=>x[0]).slice(0,2).join('').toUpperCase(); }

function Brand({ compact=false }) {
  return <div className={cx('brand', compact && 'brand-compact')}>
    <div className="brand-seal"><span>AC</span><i /></div>
    {!compact && <div className="brand-copy"><strong>Alumni<span>Connect</span></strong><small>Columban College Inc.</small></div>}
  </div>;
}

function Login({ onLogin }) {
  const [username,setUsername] = useState('Admin');
  const [password,setPassword] = useState('alumni123');
  const [show,setShow] = useState(false);
  const [error,setError] = useState('');
  const submit = (e) => { e.preventDefault(); if (!username.trim() || !password.trim()) { setError('Enter your username and password to continue.'); return; } setError(''); onLogin(username.trim()); };
  return <main className="login-shell">
    <section className="login-brand-panel">
      <div className="login-campus-shape" />
      <div className="login-brand-content">
        <Brand />
        <p className="login-tagline">Strengthening connections,<br/>celebrating achievements,<br/>building our future—together.</p>
      </div>
      <div className="login-yellow-corner" />
      <div className="login-panel-footer">COLUMBAN COLLEGE · ALUMNI COMMUNITY</div>
    </section>
    <section className="login-form-panel">
      <form className="login-form" onSubmit={submit}>
        <div className="login-mini-brand"><Brand /></div>
        <h1>Administrator</h1>
        <p className="muted">Login to continue to your account</p>
        <label className="field-label" htmlFor="username">Username</label>
        <div className="input-wrap"><UserRound size={16}/><input id="username" autoComplete="username" value={username} onChange={e=>setUsername(e.target.value)} placeholder="Enter username" /></div>
        <label className="field-label" htmlFor="password">Password</label>
        <div className="input-wrap"><LockKeyhole size={16}/><input id="password" type={show?'text':'password'} autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Enter password"/><button type="button" className="input-icon-button" onClick={()=>setShow(!show)} aria-label={show?'Hide password':'Show password'}>{show?<EyeOff size={15}/>:<Eye size={15}/>}</button></div>
        {error && <div className="form-error"><AlertCircle size={14}/>{error}</div>}
        <button className="btn btn-primary login-submit" type="submit">Login</button>
        <div className="login-footnote"><ShieldCheck size={14}/> Secure administrator access</div>
      </form>
      <div className="login-copyright">© 2024 Columban College Inc. All rights reserved.</div>
    </section>
  </main>;
}

function Sidebar({ active, onNavigate, onLogout, mobileOpen, setMobileOpen, collapsed, setCollapsed }) {
  return <>
    {mobileOpen && <button className="sidebar-scrim" onClick={()=>setMobileOpen(false)} aria-label="Close menu"/>}
    <aside className={cx('sidebar', mobileOpen && 'sidebar-mobile-open', collapsed && 'sidebar-collapsed')}>
      <div className="sidebar-brand"><Brand compact={collapsed}/>{!collapsed && <div className="sidebar-brand-text"><strong>Alumni<span>Connect</span></strong><small>Columban College Inc.</small></div>}<button className="collapse-btn" onClick={()=>setCollapsed(!collapsed)} aria-label="Collapse sidebar">{collapsed?<PanelLeftOpen size={16}/>:<PanelLeftClose size={16}/>}</button></div>
      <nav className="side-nav" aria-label="Main navigation">
        {navItems.map(({id,icon:Icon})=><button key={id} title={collapsed?id:undefined} onClick={()=>{onNavigate(id);setMobileOpen(false)}} className={cx('nav-item',active===id&&'active')}><Icon size={17}/><span>{id}</span></button>)}
      </nav>
      <div className="sidebar-bottom"><button className="nav-item logout-item" onClick={onLogout}><LogOut size={17}/><span>Logout</span></button><div className="sidebar-version">ALUMNICONNECT <span>v1.0.0</span></div></div>
    </aside>
  </>;
}

function Topbar({ title, onMenu, onLogout, search, setSearch }) {
  const [notifications,setNotifications] = useState(false);
  const [profile,setProfile] = useState(false);
  return <header className="topbar">
    <div className="topbar-left"><button className="mobile-menu-btn" onClick={onMenu} aria-label="Open menu"><Menu size={20}/></button><div className="breadcrumb"><span>AlumniConnect</span><ChevronRight size={13}/><strong>{title}</strong></div></div>
    <div className="topbar-actions">
      <div className="top-search"><Search size={15}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search anything..." aria-label="Search"/><kbd>⌘ K</kbd></div>
      <div className="top-action-wrap"><button className="top-icon-btn" onClick={()=>{setNotifications(!notifications);setProfile(false)}} aria-label="Notifications"><Bell size={18}/><i className="notification-dot"/></button>{notifications&&<div className="popover-panel notifications-pop"><div className="popover-title">Notifications <span className="unread-count">3 new</span></div><div className="notification-row"><span className="notice-icon blue"><CalendarDays size={15}/></span><div><strong>New event registration</strong><p>12 alumni registered for Alumni Night.</p><small>10 minutes ago</small></div></div><div className="notification-row"><span className="notice-icon gold"><Users size={15}/></span><div><strong>Alumni record updated</strong><p>New graduate profile added.</p><small>1 hour ago</small></div></div><div className="notification-row"><span className="notice-icon green"><BriefcaseBusiness size={15}/></span><div><strong>Job post pending review</strong><p>A new opportunity needs approval.</p><small>Yesterday</small></div></div><button className="popover-link" onClick={()=>setNotifications(false)}>Mark all as read</button></div>}</div>
      <div className="top-action-wrap"><button className="profile-trigger" onClick={()=>{setProfile(!profile);setNotifications(false)}}><span className="avatar avatar-small">AD</span><span className="profile-name">Administrator</span><ChevronDown size={13}/></button>{profile&&<div className="popover-panel profile-pop"><div className="profile-pop-head"><span className="avatar">AD</span><div><strong>Administrator</strong><small>admin@columban.edu.ph</small></div></div><button onClick={()=>setProfile(false)}><UserRound size={15}/>My profile</button><button onClick={onLogout}><LogOut size={15}/>Sign out</button></div>}</div>
    </div>
  </header>;
}

function PageTitle({ title, subtitle, action, children }) {
  return <div className="page-heading"><div><div className="eyebrow">ADMINISTRATION</div><h1>{title}</h1>{subtitle&&<p>{subtitle}</p>}</div><div className="page-heading-actions">{children}{action}</div></div>;
}
function StatCard({ icon:Icon, label, value, change, tone='blue', note }) {
  return <div className="stat-card"><div className={cx('stat-icon',tone)}><Icon size={19}/></div><div className="stat-main"><span className="stat-label">{label}</span><strong>{value}</strong><div className="stat-foot">{change&&<span className="stat-change"><ArrowUpRight size={12}/>{change}</span>}{note&&<span>{note}</span>}</div></div></div>;
}
function SectionCard({ title, subtitle, action, children, className='' }) {
  return <section className={cx('panel',className)}><div className="panel-heading"><div><h3>{title}</h3>{subtitle&&<p>{subtitle}</p>}</div>{action}</div>{children}</section>;
}
function Badge({ children, tone='blue' }) { return <span className={cx('badge',tone)}>{children}</span>; }
function Avatar({ name, color='blue' }) { return <span className={cx('avatar',`avatar-${color}`)}>{initials(name)}</span>; }
function EmptyState({ icon:Icon=FileText, title='Nothing here yet', text='Try changing your filters or add a new item.' }) { return <div className="empty-state"><span><Icon size={24}/></span><strong>{title}</strong><p>{text}</p></div>; }

function Dashboard({ goTo }) {
  const months=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const bars=[34,47,39,56,49,68,61,76,66,88,78,95];
  return <>
    <PageTitle title="Admin Dashboard" subtitle="Welcome back! Here's what's happening with your alumni community today." action={<button className="btn btn-outline" onClick={()=>goTo('Reports & Analytics')}><Download size={15}/>Export report</button>}/>
    <div className="stat-grid four">
      <StatCard icon={Users} label="Total Alumni" value="3,520" change="12.8%" note="vs. last year" tone="blue"/>
      <StatCard icon={CalendarCheck} label="Event Registrations" value="824" change="8.4%" note="this month" tone="green"/>
      <StatCard icon={UserRoundCheck} label="Active Members" value="1,245" change="6.2%" note="vs. last month" tone="purple"/>
      <StatCard icon={Gift} label="Total Donations" value="₱248,500" change="15.3%" note="this year" tone="gold"/>
    </div>
    <div className="dashboard-grid">
      <SectionCard title="Recent Alumni" subtitle="Latest registered alumni" action={<button className="text-link" onClick={()=>goTo('Alumni Records')}>View all <ArrowRight size={14}/></button>} className="recent-panel">
        <div className="table-scroll"><table><thead><tr><th>Alumni ID</th><th>Name</th><th>Batch</th><th>Course</th><th>Status</th></tr></thead><tbody>{alumniSeed.slice(0,5).map(a=><tr key={a[0]}><td className="mono muted-cell">{a[0]}</td><td><div className="person-cell"><Avatar name={a[1]}/><strong>{a[1]}</strong></div></td><td>{a[2]}</td><td>{a[3]}</td><td><Badge tone={a[5]==='Employed'?'green':a[5]==='Seeking'?'orange':'blue'}>{a[5]}</Badge></td></tr>)}</tbody></table></div>
      </SectionCard>
      <SectionCard title="Engagement Overview" subtitle="Community activity this month" action={<button className="icon-plain" aria-label="More options"><MoreHorizontal size={18}/></button>}>
        <div className="engagement-summary"><div><strong>1,248</strong><span>Total points earned</span></div><div><strong>68%</strong><span>Member participation</span></div><div><strong>+14.6%</strong><span>Growth this month</span></div></div>
        <div className="mini-chart"><div className="chart-y-labels"><span>100</span><span>75</span><span>50</span><span>25</span><span>0</span></div><div className="mini-bars">{bars.map((h,i)=><div className="bar-col" key={months[i]}><div className="bar" style={{height:`${h}%`}}/><span>{months[i]}</span></div>)}</div></div>
        <div className="chart-legend"><span><i className="legend-dot blue-dot"/>Engagement points</span><span className="muted">Jan – Dec 2024</span></div>
      </SectionCard>
      <SectionCard title="Upcoming Events" subtitle="Keep track of what's coming up" action={<button className="text-link" onClick={()=>goTo('Event Management')}>All events <ArrowRight size={14}/></button>} className="upcoming-panel">
        {eventsSeed.slice(0,2).map((ev,i)=><div className="upcoming-event" key={ev.title}><div className={cx('event-date-tile',i===0?'navy-tile':'gold-tile')}><strong>{i===0?'14':'13'}</strong><span>DEC</span></div><div className="upcoming-event-info"><strong>{ev.title}</strong><p><CalendarDays size={13}/>{ev.date} · {ev.time}</p><p><MapPin size={13}/>{ev.place}</p></div><Badge tone={i===0?'green':'blue'}>{ev.status}</Badge></div>)}
      </SectionCard>
      <SectionCard title="Quick Actions" subtitle="Common administrator tasks" className="quick-panel">
        <div className="quick-actions"><button onClick={()=>goTo('Alumni Records')}><span className="quick-icon blue"><UserRoundPlus size={17}/></span><span><strong>Add alumni</strong><small>Create a new profile</small></span><ChevronRight size={15}/></button><button onClick={()=>goTo('Event Management')}><span className="quick-icon purple"><CalendarDays size={17}/></span><span><strong>Create event</strong><small>Plan an alumni activity</small></span><ChevronRight size={15}/></button><button onClick={()=>goTo('Announcements')}><span className="quick-icon gold"><Megaphone size={17}/></span><span><strong>Post announcement</strong><small>Share community news</small></span><ChevronRight size={15}/></button><button onClick={()=>goTo('Reports & Analytics')}><span className="quick-icon green"><FileBarChart size={17}/></span><span><strong>Generate report</strong><small>Review key metrics</small></span><ChevronRight size={15}/></button></div>
      </SectionCard>
    </div>
    <div className="dashboard-footnote"><span><Activity size={14}/> Data last updated today at 9:42 AM</span><span>AlumniConnect overview · Academic year 2024–2025</span></div>
  </>;
}

function AlumniRecords({ search }) {
  const [filter,setFilter]=useState('All'); const [batch,setBatch]=useState('All batches'); const [modal,setModal]=useState(false); const [records,setRecords]=useState(alumniSeed); const [newName,setNewName]=useState(''); const [newCourse,setNewCourse]=useState('');
  const filtered=useMemo(()=>records.filter(a=>(filter==='All'||a[5]===filter)&&(batch==='All batches'||a[2]===batch)&&a.join(' ').toLowerCase().includes(search.toLowerCase())),[records,filter,batch,search]);
  const addRecord=(e)=>{e.preventDefault();if(!newName.trim())return;setRecords([[`2024-${String(records.length+1).padStart(3,'0')}`,newName,'2024',newCourse||'Undeclared','College of Arts & Sciences','Seeking'],...records]);setNewName('');setNewCourse('');setModal(false);};
  return <>
    <PageTitle title="Alumni Records" subtitle="Manage, organize, and keep alumni profiles up to date." action={<button className="btn btn-primary" onClick={()=>setModal(true)}><Plus size={16}/>Add alumni</button>}/>
    <div className="stat-grid three"><StatCard icon={Users} label="Total Alumni" value="3,520" change="12.8%" tone="blue"/><StatCard icon={UserRoundCheck} label="Employed Alumni" value="2,450" change="9.2%" tone="green"/><StatCard icon={GraduationCap} label="Further Studies" value="1,070" change="4.8%" tone="purple"/></div>
    <SectionCard title="Alumni Directory" subtitle={`${filtered.length} records found`} className="directory-panel">
      <div className="toolbar"><div className="filter-search"><Search size={15}/><input placeholder="Search alumni name, ID, or course..." value={search}/></div><select className="select-control" value={batch} onChange={e=>setBatch(e.target.value)}><option>All batches</option>{['2024','2023','2022','2021','2020','2019'].map(x=><option key={x}>{x}</option>)}</select><select className="select-control" value={filter} onChange={e=>setFilter(e.target.value)}><option>All</option><option>Employed</option><option>Self-employed</option><option>Further Studies</option><option>Seeking</option></select><button className="btn btn-outline btn-sm"><SlidersHorizontal size={14}/>More filters</button><button className="btn btn-outline btn-sm"><Download size={14}/>Export</button></div>
      <div className="table-scroll"><table className="data-table"><thead><tr><th>Alumni ID</th><th>Full Name</th><th>Batch</th><th>Course / Program</th><th>College</th><th>Employment Status</th><th></th></tr></thead><tbody>{filtered.map(a=><tr key={a[0]}><td className="mono muted-cell">{a[0]}</td><td><div className="person-cell"><Avatar name={a[1]}/><strong>{a[1]}</strong></div></td><td>{a[2]}</td><td>{a[3]}</td><td>{a[4]}</td><td><Badge tone={a[5]==='Employed'?'green':a[5]==='Seeking'?'orange':a[5]==='Self-employed'?'purple':'blue'}>{a[5]}</Badge></td><td><button className="icon-plain" aria-label={`More actions for ${a[1]}`}><MoreHorizontal size={17}/></button></td></tr>)}</tbody></table>{filtered.length===0&&<EmptyState icon={Users} title="No alumni found" text="Try a different search or filter."/>}</div>
      <TableFooter count={filtered.length} label="alumni records"/>
    </SectionCard>
    {modal&&<Modal title="Add alumni record" onClose={()=>setModal(false)}><form className="modal-form" onSubmit={addRecord}><label>Full name<input required value={newName} onChange={e=>setNewName(e.target.value)} placeholder="Enter alumni full name"/></label><label>Course / Program<input value={newCourse} onChange={e=>setNewCourse(e.target.value)} placeholder="e.g. BS Information Technology"/></label><label>Batch year<select defaultValue="2024"><option>2024</option><option>2023</option><option>2022</option></select></label><div className="modal-actions"><button type="button" className="btn btn-outline" onClick={()=>setModal(false)}>Cancel</button><button className="btn btn-primary" type="submit"><Plus size={15}/>Save record</button></div></form></Modal>}
  </>;
}

function TableFooter({ count, label }) { return <div className="table-footer"><span>Showing <strong>{count}</strong> {label}</span><div className="pagination"><button disabled><ChevronLeft size={14}/></button><button className="current-page">1</button><button>2</button><button>3</button><span>…</span><button>12</button><button><ChevronRight size={14}/></button></div></div>; }

function EventManagement() {
  const [tab,setTab]=useState('All Events'); const [events,setEvents]=useState(eventsSeed); const [modal,setModal]=useState(false); const [title,setTitle]=useState('');
  const list=events.filter(e=>tab==='All Events'||(tab==='Published'&&e.status==='Published')||(tab==='Drafts'&&e.status==='Draft'));
  return <>
    <PageTitle title="Event Management" subtitle="Plan events, manage registrations, and bring alumni together." action={<button className="btn btn-primary" onClick={()=>setModal(true)}><Plus size={16}/>Create event</button>}/>
    <div className="stat-grid four"><StatCard icon={CalendarDays} label="Total Events" value="5" note="this year" tone="blue"/><StatCard icon={Users} label="Registrations" value="824" change="8.4%" tone="green"/><StatCard icon={TicketIcon} label="Attendance" value="1,420" change="12.5%" tone="purple"/><StatCard icon={Activity} label="Attendance Rate" value="88%" change="5.2%" tone="gold"/></div>
    <SectionCard title="Event Directory" subtitle="Manage your upcoming and past events"><div className="tabs-row">{['All Events','Published','Drafts','Past Events'].map(t=><button onClick={()=>setTab(t)} className={cx('tab-btn',tab===t&&'selected')} key={t}>{t}</button>)}<div className="tabs-spacer"/><button className="btn btn-outline btn-sm"><Filter size={14}/>Filter</button></div>
      <div className="feature-event"><div className="feature-event-copy"><div className="feature-kicker"><span className="live-dot"/>FEATURED EVENT <span>·</span> DECEMBER 14, 2024</div><h2>65th Alumni Night</h2><p>One night. Countless memories. Join us as we celebrate 65 years of connection, achievement, and the Columban spirit.</p><div className="feature-meta"><span><Clock3 size={14}/>5:00 PM – 10:00 PM</span><span><MapPin size={14}/>Columban College Gymnasium</span></div><div className="feature-progress"><span>824 registrations</span><span>82% of 1,000 capacity</span><div><i style={{width:'82%'}}/></div></div></div><div className="feature-event-side"><span className="feature-badge">65 YEARS</span><div className="feature-event-mark"><GraduationCap size={46}/><strong>ALUMNI<br/>NIGHT</strong></div><button className="btn btn-gold" onClick={()=>setModal(true)}>Manage event <ArrowRight size={14}/></button></div></div>
      <div className="event-card-grid">{list.map((ev,i)=><article className="event-card" key={ev.title}><div className={cx('event-cover',`cover-${ev.accent}`)}><span className="cover-date">{ev.date}</span><div className="cover-title">{ev.title}</div><span className="cover-caption">COLUMBAN COLLEGE · ALUMNI COMMUNITY</span></div><div className="event-card-body"><div className="event-card-meta"><Badge tone={ev.status==='Published'?'green':'orange'}>{ev.status}</Badge><span>{ev.type}</span></div><h3>{ev.title}</h3><p><MapPin size={13}/>{ev.place}</p><div className="event-card-bottom"><span><Users size={14}/>{ev.attendees} / {ev.capacity} registered</span><button className="icon-plain"><MoreHorizontal size={17}/></button></div><div className="progress-line"><i style={{width:`${Math.round(ev.attendees/ev.capacity*100)}%`}}/></div></div></article>)}</div>
      {list.length===0&&<EmptyState icon={CalendarDays} title="No events in this view"/>}
    </SectionCard>
    {modal&&<Modal title="Create an event" onClose={()=>setModal(false)}><form className="modal-form" onSubmit={e=>{e.preventDefault();if(title.trim())setEvents([{title,date:'January 25, 2025',time:'9:00 AM – 4:00 PM',place:'Columban College',type:'Alumni Event',status:'Draft',attendees:0,capacity:100,accent:'blue'},...events]);setTitle('');setModal(false);}}><label>Event name<input required value={title} onChange={e=>setTitle(e.target.value)} placeholder="e.g. Alumni career forum"/></label><label>Event type<select><option>Alumni Event</option><option>Reunion</option><option>Community</option><option>Homecoming</option></select></label><label>Event description<textarea placeholder="Tell alumni what to expect..." rows="3"/></label><div className="modal-actions"><button type="button" className="btn btn-outline" onClick={()=>setModal(false)}>Cancel</button><button type="submit" className="btn btn-primary"><Plus size={15}/>Create draft</button></div></form></Modal>}
  </>;
}
function TicketIcon(props){return <ClipboardList {...props}/>;}

function VisitLog() {
  const [logs,setLogs]=useState(visitsSeed); const [status,setStatus]=useState('All visits'); const [search,setSearch]=useState('');
  const filtered=logs.filter(r=>(status==='All visits'||r[6]===status)&&r.join(' ').toLowerCase().includes(search.toLowerCase()));
  return <>
    <PageTitle title="Alumni Visit Logs" subtitle="Monitor campus visits and keep a record of alumni activity." action={<button className="btn btn-primary" onClick={()=>setLogs([['VL-2419','New Alumni Visitor','Campus Visit','Dec 01, 2024','10:00 AM','Alumni Office','Pending'],...logs])}><Plus size={16}/>Add visit log</button>}/>
    <div className="stat-grid four"><StatCard icon={ClipboardList} label="Total Visits" value="308" change="11.4%" tone="blue"/><StatCard icon={Users} label="Unique Visitors" value="26" note="this week" tone="purple"/><StatCard icon={CalendarCheck} label="Completed Visits" value="282" change="8.2%" tone="green"/><StatCard icon={Clock3} label="Pending Requests" value="12" note="needs attention" tone="gold"/></div>
    <SectionCard title="Visit Log Directory" subtitle="A chronological record of alumni campus visits"><div className="toolbar"><div className="filter-search"><Search size={15}/><input placeholder="Search name, purpose, or log ID..." value={search} onChange={e=>setSearch(e.target.value)}/></div><select className="select-control" value={status} onChange={e=>setStatus(e.target.value)}><option>All visits</option><option>Completed</option><option>In progress</option><option>Pending</option></select><button className="btn btn-outline btn-sm"><CalendarDays size={14}/>Date range</button><button className="btn btn-outline btn-sm"><Download size={14}/>Export</button></div>
      <div className="table-scroll"><table className="data-table"><thead><tr><th>Log ID</th><th>Alumni Name</th><th>Purpose of Visit</th><th>Date</th><th>Time</th><th>Office / Location</th><th>Status</th><th></th></tr></thead><tbody>{filtered.map(r=><tr key={r[0]}><td className="mono muted-cell">{r[0]}</td><td><div className="person-cell"><Avatar name={r[1]}/><strong>{r[1]}</strong></div></td><td>{r[2]}</td><td>{r[3]}</td><td>{r[4]}</td><td>{r[5]}</td><td><Badge tone={r[6]==='Completed'?'green':r[6]==='Pending'?'orange':'blue'}>{r[6]}</Badge></td><td><button className="icon-plain"><MoreHorizontal size={17}/></button></td></tr>)}</tbody></table>{filtered.length===0&&<EmptyState icon={ClipboardList} title="No visit logs found"/>}</div><TableFooter count={filtered.length} label="visit logs"/></SectionCard>
  </>;
}

function EngagementPoints() {
  const [period,setPeriod]=useState('This month');
  const members=[['Maria Angelica Reyes','Volunteer','Community Service',2480,'Gold'],['Juan Miguel Santos','Event Participant','Alumni Night',1860,'Silver'],['Sofia Mae Villanueva','Mentor','Career Mentorship',1540,'Silver'],['Gabriel Flores','Donor','Annual Giving',1320,'Bronze'],['Andrea Mendoza','Event Participant','Career Forum',1180,'Bronze']];
  return <>
    <PageTitle title="Engagement Points" subtitle="Reward alumni participation and celebrate your most active members." action={<button className="btn btn-primary"><Plus size={16}/>Award points</button>}/>
    <div className="stat-grid four"><StatCard icon={Award} label="Total Points Issued" value="1,248" change="14.6%" tone="blue"/><StatCard icon={Users} label="Active Contributors" value="1,180" change="9.3%" tone="green"/><StatCard icon={Star} label="Points Redeemed" value="312" note="this month" tone="purple"/><StatCard icon={Trophy} label="Top Contributors" value="48" note="Gold tier" tone="gold"/></div>
    <div className="content-grid-main-side"><SectionCard title="Engagement Activity" subtitle="Point activity across the alumni community"><div className="toolbar compact-toolbar"><span className="toolbar-label">POINT HISTORY</span><select value={period} onChange={e=>setPeriod(e.target.value)} className="select-control"><option>This month</option><option>Last 3 months</option><option>This year</option></select></div><div className="activity-list">{members.map((m,i)=><div className="activity-row" key={m[0]}><Avatar name={m[0]} color={['blue','purple','green','orange','pink'][i]}/><div className="activity-person"><strong>{m[0]}</strong><small>{m[1]} <span>·</span> {m[2]}</small></div><div className="activity-points"><strong>+{m[3].toLocaleString()}</strong><small>points</small></div><Badge tone={m[4]==='Gold'?'gold':m[4]==='Silver'?'slate':'orange'}>{m[4]} tier</Badge><button className="icon-plain"><MoreHorizontal size={17}/></button></div>)}</div><TableFooter count={5} label="contributors"/></SectionCard><SectionCard title="Achievement Badges" subtitle="Available recognition levels" className="badges-panel"><div className="achievement-list"><div className="achievement-item"><span className="achievement-medal gold-medal"><Trophy size={21}/></span><div><strong>Gold Contributor</strong><small>2,000+ points</small></div><b>48</b></div><div className="achievement-item"><span className="achievement-medal silver-medal"><Award size={21}/></span><div><strong>Silver Contributor</strong><small>1,000–1,999 points</small></div><b>126</b></div><div className="achievement-item"><span className="achievement-medal bronze-medal"><Star size={21}/></span><div><strong>Bronze Contributor</strong><small>500–999 points</small></div><b>312</b></div><div className="achievement-item"><span className="achievement-medal blue-medal"><HeartHandshake size={21}/></span><div><strong>Community Starter</strong><small>First 100 points</small></div><b>694</b></div></div><button className="btn btn-outline full-btn">Manage point rules <ArrowRight size={14}/></button></SectionCard></div>
  </>;
}

function Announcements() {
  const [tab,setTab]=useState('All announcements'); const [showCreate,setShowCreate]=useState(false); const [items,setItems]=useState([{title:'Alumni Homecoming 2024',type:'Event',date:'November 20, 2024',status:'Published',desc:'Join us for an unforgettable celebration of memories, friendships, and the Columban spirit. Save the date for our 65th Alumni Night!',art:'homecoming'},{title:'Meet & Greet with Fr. Eric De Guzman',type:'Community',date:'November 12, 2024',status:'Published',desc:'Reconnect with fellow alumni and faculty members. Everyone is welcome to join this special afternoon of stories and fellowship.',art:'meet'},{title:'Alumni Career Forum',type:'Career',date:'October 30, 2024',status:'Draft',desc:'Learn from industry leaders and connect with fellow professionals.',art:'career'}]); const [title,setTitle]=useState('');
  const visible=items.filter(x=>tab==='All announcements'||x.status===tab);
  return <>
    <PageTitle title="Announcements" subtitle="Share important updates, stories, and opportunities with alumni." action={<button className="btn btn-primary" onClick={()=>setShowCreate(true)}><Plus size={16}/>Create announcement</button>}/>
    <div className="stat-grid four"><StatCard icon={Megaphone} label="Total Posts" value="18" change="3 new" tone="blue"/><StatCard icon={Eye} label="Total Views" value="8,420" change="12.5%" tone="green"/><StatCard icon={Users} label="Reach" value="2,102" note="unique alumni" tone="purple"/><StatCard icon={CalendarCheck} label="Scheduled" value="4" note="upcoming posts" tone="gold"/></div>
    <SectionCard title="Announcement Directory" subtitle="Manage community updates and published posts"><div className="tabs-row">{['All announcements','Published','Draft'].map(t=><button className={cx('tab-btn',tab===t&&'selected')} onClick={()=>setTab(t)} key={t}>{t}</button>)}<div className="tabs-spacer"/><button className="btn btn-outline btn-sm"><SlidersHorizontal size={14}/>Filter</button></div><div className="announcement-grid">{visible.map((a,i)=><article className="announcement-card" key={a.title}><div className={cx('announcement-art',a.art)}><div className="announcement-art-mark">{a.art==='homecoming'?<><span>65</span><strong>ALUMNI<br/>HOMEComing</strong><small>DECEMBER 14 · 2024</small></>:a.art==='meet'?<><span>MEET & GREET</span><strong>Reconnect.<br/>Relive. Renew.</strong><small>COLUMBAN COLLEGE</small></>:<><span>CAREER FORUM</span><strong>Build what's<br/>next.</strong><small>ALUMNI COMMUNITY</small></>}</div><span className="art-corner">CC</span></div><div className="announcement-card-content"><div className="announcement-card-meta"><Badge tone={a.status==='Published'?'green':'orange'}>{a.status}</Badge><span>{a.type}</span><span>·</span><span>{a.date}</span><button className="icon-plain"><MoreHorizontal size={16}/></button></div><h3>{a.title}</h3><p>{a.desc}</p><div className="announcement-footer"><span><Eye size={14}/> {i===0?'1,248':i===1?'824':'—'} views</span><div><button className="icon-plain" aria-label="Edit announcement"><Pencil size={14}/></button><button className="icon-plain" aria-label="Share announcement"><ArrowUpRight size={14}/></button></div></div></div></article>)}</div>{visible.length===0&&<EmptyState icon={Megaphone} title="No announcements found"/>}</SectionCard>
    {showCreate&&<Modal title="Create announcement" onClose={()=>setShowCreate(false)}><form className="modal-form" onSubmit={e=>{e.preventDefault();if(title.trim())setItems([{title,type:'General',date:'December 1, 2024',status:'Draft',desc:'New announcement draft. Add a description to share with alumni.',art:'career'},...items]);setTitle('');setShowCreate(false);}}><label>Announcement title<input value={title} onChange={e=>setTitle(e.target.value)} required placeholder="Enter a clear title"/></label><label>Category<select><option>General</option><option>Event</option><option>Career</option><option>Community</option></select></label><label>Message<textarea rows="4" placeholder="Write your announcement..."/></label><div className="modal-actions"><button type="button" className="btn btn-outline" onClick={()=>setShowCreate(false)}>Cancel</button><button className="btn btn-primary">Save draft</button></div></form></Modal>}
  </>;
}

function YearbookAvailability() {
  const batches=[['Batch 2024','2024','420','Available','2024'],['Batch 2023','2023','385','Available','2023'],['Batch 2022','2022','460','Available','2022'],['Batch 2021','2021','395','Limited','2021'],['Batch 2020','2020','512','Available','2020'],['Batch 2019','2019','668','Out of stock','2019']];
  return <>
    <PageTitle title="Yearbook Availability" subtitle="Manage yearbook batches, inventory, and alumni requests." action={<button className="btn btn-primary"><Plus size={16}/>Add yearbook batch</button>}/>
    <div className="stat-grid four"><StatCard icon={BookOpen} label="Total Batches" value="7" note="2018 – 2024" tone="blue"/><StatCard icon={PackageIcon} label="Total Copies" value="2,840" tone="green"/><StatCard icon={ShoppingBagIcon} label="Copies Claimed" value="610" change="18.2%" tone="purple"/><StatCard icon={Clock3} label="Pending Requests" value="42" note="awaiting pickup" tone="gold"/></div>
    <SectionCard title="Yearbook Inventory" subtitle="Browse available yearbooks by graduating batch"><div className="toolbar"><div className="filter-search"><Search size={15}/><input placeholder="Search batch or year..."/></div><select className="select-control"><option>All statuses</option><option>Available</option><option>Limited</option><option>Out of stock</option></select><div className="tabs-spacer"/><button className="btn btn-outline btn-sm"><Download size={14}/>Export inventory</button></div><div className="yearbook-grid">{batches.map((b,i)=><article className="yearbook-card" key={b[0]}><div className={cx('yearbook-cover',`yb-${i%4}`)}><span className="yb-top">COLUMBAN COLLEGE</span><div className="yb-seal"><GraduationCap size={24}/></div><strong>YEARBOOK</strong><small>{b[1]} EDITION</small><span className="yb-bottom">ALUMNI COLLECTION</span></div><div className="yearbook-info"><div><strong>{b[0]}</strong><Badge tone={b[3]==='Available'?'green':b[3]==='Limited'?'orange':'slate'}>{b[3]}</Badge></div><p>{b[2]} copies in inventory</p><div className="inventory-line"><i style={{width:`${b[3]==='Out of stock'?0:b[3]==='Limited'?18:72}%`}}/></div><div className="yearbook-card-bottom"><span><BookOpen size={13}/>{b[1]} edition</span><button className="text-link">View details <ArrowRight size={13}/></button></div></div></article>)}</div></SectionCard>
  </>;
}
function PackageIcon(props){return <Archive {...props}/>;} function ShoppingBagIcon(props){return <Gift {...props}/>;}

function JobOpportunities() {
  const [filter,setFilter]=useState('All'); const [search,setSearch]=useState(''); const [jobs,setJobs]=useState(jobsSeed); const [modal,setModal]=useState(false); const [title,setTitle]=useState('');
  const visible=jobs.filter(j=>(filter==='All'||j.status===filter)&&`${j.title} ${j.company} ${j.place}`.toLowerCase().includes(search.toLowerCase()));
  return <>
    <PageTitle title="Job Opportunities" subtitle="Connect alumni with meaningful career opportunities." action={<button className="btn btn-primary" onClick={()=>setModal(true)}><Plus size={16}/>Post a job</button>}/>
    <div className="stat-grid four"><StatCard icon={BriefcaseBusiness} label="Total Job Posts" value="28" change="4 new" tone="blue"/><StatCard icon={Users} label="Total Applicants" value="342" change="18.4%" tone="green"/><StatCard icon={CheckCircle2} label="Successful Hires" value="18" note="this quarter" tone="purple"/><StatCard icon={Clock3} label="Pending Review" value="4" note="needs approval" tone="gold"/></div>
    <SectionCard title="Career Opportunities" subtitle={`${visible.length} opportunities available`}><div className="toolbar"><div className="filter-search"><Search size={15}/><input placeholder="Search job title, company, or location..." value={search} onChange={e=>setSearch(e.target.value)}/></div><div className="tabs-inline">{['All','Active','Pending','Closed'].map(t=><button className={cx('filter-pill',filter===t&&'active')} onClick={()=>setFilter(t)} key={t}>{t}</button>)}</div><button className="btn btn-outline btn-sm"><SlidersHorizontal size={14}/>Filters</button></div><div className="job-grid">{visible.map((j,i)=><article className="job-card" key={j.title}><div className="job-card-top"><div className={`company-mark ${j.color}`}>{j.initials}</div><button className="icon-plain"><MoreHorizontal size={17}/></button></div><Badge tone={j.status==='Active'?'green':j.status==='Pending'?'orange':'slate'}>{j.status}</Badge><h3>{j.title}</h3><strong className="job-company">{j.company}</strong><div className="job-meta"><span><BriefcaseBusiness size={13}/>{j.type}</span><span><MapPin size={13}/>{j.place}</span></div><div className="job-card-bottom"><strong>{j.salary}</strong><button className="btn btn-outline btn-xs">View details <ArrowUpRight size={12}/></button></div></article>)}</div>{visible.length===0&&<EmptyState icon={BriefcaseBusiness} title="No job opportunities found"/>}</SectionCard>
    {modal&&<Modal title="Post a job opportunity" onClose={()=>setModal(false)}><form className="modal-form" onSubmit={e=>{e.preventDefault();if(title.trim())setJobs([{title,company:'Your organization',type:'Full-time',place:'Philippines · Hybrid',salary:'Salary to be discussed',status:'Pending',color:'blue',initials:'YO'},...jobs]);setTitle('');setModal(false);}}><label>Job title<input required value={title} onChange={e=>setTitle(e.target.value)} placeholder="e.g. Software Engineer"/></label><label>Company<input placeholder="Organization name"/></label><label>Employment type<select><option>Full-time</option><option>Part-time</option><option>Contract</option><option>Internship</option></select></label><label>Location<input placeholder="City or Remote"/></label><div className="modal-actions"><button type="button" className="btn btn-outline" onClick={()=>setModal(false)}>Cancel</button><button className="btn btn-primary">Submit for review</button></div></form></Modal>}
  </>;
}

function ReportsAnalytics() {
  const [range,setRange]=useState('This year'); const bars=[68,49,82,55,92,73];
  return <>
    <PageTitle title="Reports & Analytics" subtitle="Understand alumni activity and measure the impact of your programs." action={<><button className="btn btn-outline"><Download size={15}/>Export PDF</button><button className="btn btn-outline"><FileText size={15}/>Export CSV</button></>}/>
    <div className="stat-grid four"><StatCard icon={Users} label="Total Alumni" value="3,520" change="12.8%" tone="blue"/><StatCard icon={Activity} label="Engagement Rate" value="89.4%" change="5.2%" tone="green"/><StatCard icon={UserRoundCheck} label="Employment Rate" value="68.0%" change="3.7%" tone="purple"/><StatCard icon={CircleDollarSign} label="Total Donations" value="₱824K" change="18.6%" tone="gold"/></div>
    <div className="report-grid"><SectionCard title="Alumni by Department" subtitle="Distribution of registered alumni"><div className="donut-layout"><div className="donut-chart"><div><strong>3,520</strong><span>Total alumni</span></div></div><div className="donut-legend">{[['College of Business','28%','#2459b8'],['Computer Studies','24%','#16a579'],['Engineering','18%','#8057d5'],['Education','16%','#edaa35'],['Arts & Sciences','14%','#e46c7b']].map(([name,val,color])=><div key={name}><i style={{background:color}}/><span>{name}</span><strong>{val}</strong></div>)}</div></div></SectionCard><SectionCard title="Employment by Department" subtitle="Employment distribution"><div className="report-bars">{bars.map((h,i)=><div className="report-bar-col" key={i}><span>{[420,310,515,350,580,460][i]}</span><i style={{height:`${h}%`}}/><small>{['BUS','CCS','ENG','EDU','CAS','CHM'][i]}</small></div>)}</div><div className="chart-legend"><span><i className="legend-dot blue-dot"/>Employed alumni</span><span className="muted">Academic year 2024–2025</span></div></SectionCard></div>
    <SectionCard title="Detailed Department Breakdown" subtitle="Alumni employment and engagement by academic department"><div className="toolbar"><span className="toolbar-label">DEPARTMENT SUMMARY</span><div className="tabs-spacer"/><select className="select-control" value={range} onChange={e=>setRange(e.target.value)}><option>This year</option><option>Last year</option><option>All time</option></select></div><div className="table-scroll"><table className="data-table"><thead><tr><th>Department</th><th>Total Alumni</th><th>Employed</th><th>Employment Rate</th><th>Active Members</th><th>Engagement</th></tr></thead><tbody>{[['College of Business','985','720','73.1%','810','82%'],['Computer Studies','845','610','72.2%','760','90%'],['College of Engineering','620','430','69.4%','515','83%'],['College of Education','570','345','60.5%','470','78%'],['Arts & Sciences','500','295','59.0%','420','84%']].map(r=><tr key={r[0]}><td><strong>{r[0]}</strong></td><td>{r[1]}</td><td>{r[2]}</td><td><strong className="positive-text">{r[3]}</strong></td><td>{r[4]}</td><td><div className="tiny-progress"><i style={{width:r[5]}}/></div><small className="muted">{r[5]}</small></td></tr>)}</tbody></table></div></SectionCard>
  </>;
}

function Messages() {
  const threads=[{name:'John Tres',role:'Alumni · Batch 2019',preview:'Thank you for the invitation! I would love to join...',time:'10:42 AM',unread:2,color:'purple',online:true},{name:'Maria Reyes',role:'Alumni · Batch 2022',preview:'May I ask about the yearbook claiming process?',time:'9:18 AM',unread:1,color:'blue'},{name:'Alumni Relations Office',role:'Internal team',preview:'The final list of attendees is ready for review.',time:'Yesterday',unread:0,color:'green'},{name:'Patrick Dela Cruz',role:'Alumni · Batch 2020',preview:'I have attached my updated contact information.',time:'Yesterday',unread:0,color:'orange'},{name:'Sofia Villanueva',role:'Alumni · Batch 2023',preview:'See you at the career forum!',time:'Monday',unread:0,color:'pink'}];
  const [selected,setSelected]=useState(0); const [message,setMessage]=useState(''); const [sent,setSent]=useState([]); const active=threads[selected];
  return <>
    <PageTitle title="Messages" subtitle="Communicate with alumni and manage conversations." action={<button className="btn btn-primary"><Pencil size={15}/>Compose message</button>}/>
    <div className="messaging-layout"><aside className="inbox-sidebar"><div className="inbox-head"><h3>Inbox <span>12</span></h3><button className="icon-plain"><Pencil size={15}/></button></div><div className="inbox-search"><Search size={14}/><input placeholder="Search messages..."/></div><div className="inbox-tabs"><button className="selected">All <span>12</span></button><button>Unread</button><button>Archived</button></div><div className="thread-list">{threads.map((t,i)=><button className={cx('thread-item',selected===i&&'selected')} onClick={()=>setSelected(i)} key={t.name}><div className="thread-avatar-wrap"><Avatar name={t.name} color={t.color}/>{t.online&&<i className="online-dot"/>}</div><div className="thread-main"><div className="thread-title"><strong>{t.name}</strong><small>{t.time}</small></div><div className="thread-preview">{t.preview}</div><small className="thread-role">{t.role}</small></div>{t.unread>0&&<span className="unread-badge">{t.unread}</span>}</button>)}</div></aside>
      <section className="conversation"><div className="conversation-head"><div className="person-cell"><Avatar name={active.name} color={active.color}/><div><strong>{active.name}</strong><small>{active.role} {active.online&&<span className="online-label">· Online</span>}</small></div></div><div className="conversation-actions"><button className="icon-plain"><Search size={17}/></button><button className="icon-plain"><Ellipsis size={18}/></button></div></div><div className="conversation-body"><div className="date-divider"><span>Today, December 1</span></div><div className="message-row received"><Avatar name={active.name} color={active.color}/><div className="message-bubble-wrap"><span className="message-sender">{active.name}</span><div className="message-bubble">Good morning! I hope you're doing well. I just wanted to follow up regarding the upcoming alumni activities. Thank you for keeping us connected with the Columban community.</div><small>9:32 AM</small></div></div><div className="message-row sent"><div className="message-bubble-wrap"><div className="message-bubble">Good morning, {active.name.split(' ')[0]}! Thank you for reaching out. We're glad to have you involved. I'll be happy to help with any questions you have.</div><small>9:45 AM <CheckCheck size={12}/></small></div></div><div className="message-row received"><Avatar name={active.name} color={active.color}/><div className="message-bubble-wrap"><span className="message-sender">{active.name}</span><div className="message-bubble">{active.preview} Looking forward to seeing everyone again!</div><small>10:42 AM</small></div></div>{sent.map((s,i)=><div className="message-row sent" key={i}><div className="message-bubble-wrap"><div className="message-bubble">{s}</div><small>Just now <CheckCheck size={12}/></small></div></div>)}</div><form className="composer" onSubmit={e=>{e.preventDefault();if(message.trim()){setSent([...sent,message.trim()]);setMessage('');}}}><div className="composer-tools"><button type="button" className="icon-plain" aria-label="Attach file"><Paperclip size={17}/></button><button type="button" className="icon-plain" aria-label="Add emoji"><Sparkles size={17}/></button></div><input value={message} onChange={e=>setMessage(e.target.value)} placeholder="Write a message..."/><button className="btn btn-primary send-btn" disabled={!message.trim()}><Send size={15}/>Send</button></form></section>
      <aside className="contact-info"><div className="contact-profile"><Avatar name={active.name} color={active.color}/><strong>{active.name}</strong><span>{active.role}</span><Badge tone="green">Active member</Badge></div><div className="contact-section"><h4>CONTACT INFORMATION</h4><div><Mail size={14}/><span>{active.name.toLowerCase().replaceAll(' ','.')}@gmail.com</span></div><div><Smartphone size={14}/><span>+63 917 000 0000</span></div><div><MapPin size={14}/><span>Olongapo City, Philippines</span></div></div><div className="contact-section"><h4>ALUMNI DETAILS</h4><div><GraduationCap size={14}/><span>Columban College</span></div><div><CalendarDays size={14}/><span>Batch 2019</span></div></div><div className="contact-section"><h4>SHARED FILES</h4><div className="shared-file"><span><FileText size={16}/></span><div><strong>Alumni_Event_Details.pdf</strong><small>2.4 MB · Nov 28, 2024</small></div><Download size={14}/></div></div></aside></div>
  </>;
}

function Settings() {
  const [section,setSection]=useState('General'); const [saved,setSaved]=useState(false); const [toggles,setToggles]=useState({email:true,push:true,weekly:false,public:true});
  const sections=['General','Profile & Account','User Management','Program Preferences','Privacy & Security','Notification Settings','Payment Information','System Maintenance'];
  return <>
    <PageTitle title="Settings" subtitle="Manage your account, preferences, and portal configuration." action={<button className="btn btn-outline" onClick={()=>setSaved(false)}><RotateCcw size={14}/>Discard changes</button>}/>
    <div className="settings-layout"><aside className="settings-nav"><div className="settings-nav-label">PREFERENCES</div>{sections.map(s=><button className={cx(section===s&&'selected')} onClick={()=>setSection(s)} key={s}>{s==='General'?<SettingsIcon size={15}/>:s==='Profile & Account'?<UserRound size={15}/>:s==='User Management'?<Users size={15}/>:s==='Program Preferences'?<SlidersHorizontal size={15}/>:s==='Privacy & Security'?<ShieldCheck size={15}/>:s==='Notification Settings'?<Bell size={15}/>:s==='Payment Information'?<CircleDollarSign size={15}/>:<WrenchIcon size={15}/>}<span>{s}</span></button>)}</aside>
      <section className="settings-content"><div className="settings-section-head"><div><h2>{section}</h2><p>Configure your {section.toLowerCase()} preferences and settings.</p></div><button className="text-link">Learn more <ArrowUpRight size={13}/></button></div>
        {section==='General'?<><div className="settings-block"><h3>General Information</h3><p className="settings-desc">Basic information about your alumni portal.</p><div className="settings-fields"><label>Portal name<input defaultValue="AlumniConnect"/></label><label>Institution name<input defaultValue="Columban College Inc."/></label><label>Contact email<input defaultValue="alumni@columban.edu.ph"/></label><label>Time zone<select defaultValue="Asia/Manila"><option value="Asia/Manila">(GMT+08:00) Asia/Manila</option><option>UTC</option></select></label></div></div><div className="settings-block"><h3>Branding & Appearance</h3><p className="settings-desc">Customize how your portal appears to alumni.</p><div className="branding-row"><div className="brand-preview"><Brand/></div><div><strong>Portal logo</strong><p className="muted">Recommended size: 400 × 120 px. PNG or SVG.</p><button className="btn btn-outline btn-sm"><Upload size={14}/>Upload logo</button></div></div><div className="color-setting"><div><strong>Primary color</strong><small>Used for buttons, links, and highlights.</small></div><span className="color-swatch"/><code>#0B347C</code><button className="btn btn-outline btn-xs">Change</button></div></div><div className="settings-block"><h3>Portal Preferences</h3><div className="toggle-setting"><div><strong>Public alumni directory</strong><small>Allow alumni to browse the public member directory.</small></div><Switch checked={toggles.public} onChange={v=>setToggles({...toggles,public:v})}/></div><div className="toggle-setting"><div><strong>Weekly activity summary</strong><small>Receive a weekly summary of portal activity.</small></div><Switch checked={toggles.weekly} onChange={v=>setToggles({...toggles,weekly:v})}/></div></div></>:section==='Notification Settings'?<div className="settings-block"><h3>Notification Preferences</h3><p className="settings-desc">Choose which updates you want to receive.</p>{[['email','Email notifications','Receive important updates through email.'],['push','Push notifications','Get alerts for new registrations and messages.'],['weekly','Weekly digest','A weekly summary of alumni activity.']].map(([key,label,desc])=><div className="toggle-setting" key={key}><div><strong>{label}</strong><small>{desc}</small></div><Switch checked={toggles[key]} onChange={v=>setToggles({...toggles,[key]:v})}/></div>)}</div>:<div className="settings-block"><div className="settings-placeholder"><span><SettingsIcon size={24}/></span><h3>{section}</h3><p>Manage your {section.toLowerCase()} configuration here. These options can be connected to your application settings and backend.</p><button className="btn btn-outline btn-sm">Configure {section.toLowerCase()} <ArrowRight size={14}/></button></div></div>}
        <div className="settings-save-row"><span className="muted"><ShieldCheck size={14}/>Changes are saved securely.</span><button className="btn btn-primary" onClick={()=>setSaved(true)}><Save size={15}/>{saved?'Changes saved':'Save changes'}</button></div>
      </section></div>
  </>;
}
function WrenchIcon(props){return <SlidersHorizontal {...props}/>;}
function Switch({checked,onChange}){return <button type="button" role="switch" aria-checked={checked} onClick={()=>onChange(!checked)} className={cx('switch',checked&&'on')}><i/></button>;}

function Modal({title,onClose,children}) { return <div className="modal-backdrop" onClick={onClose}><section className="modal-card" onClick={e=>e.stopPropagation()}><div className="modal-head"><h2>{title}</h2><button className="icon-plain" onClick={onClose} aria-label="Close"><X size={19}/></button></div>{children}</section></div>; }

export default function App() {
  const [authenticated,setAuthenticated]=useState(false); const [username,setUsername]=useState('Administrator'); const [active,setActive]=useState('Dashboard'); const [mobileOpen,setMobileOpen]=useState(false); const [collapsed,setCollapsed]=useState(false); const [globalSearch,setGlobalSearch]=useState('');
  const login=(name)=>{setUsername(name);setAuthenticated(true);};
  const logout=()=>{setAuthenticated(false);setActive('Dashboard');setGlobalSearch('');};
  const renderPage=()=>{
    switch(active){
      case 'Dashboard':return <Dashboard goTo={setActive}/>;
      case 'Alumni Records':return <AlumniRecords search={globalSearch}/>;
      case 'Event Management':return <EventManagement/>;
      case 'Visit Log':return <VisitLog/>;
      case 'Engagement Points':return <EngagementPoints/>;
      case 'Announcements':return <Announcements/>;
      case 'Yearbook Availability':return <YearbookAvailability/>;
      case 'Job Opportunities':return <JobOpportunities/>;
      case 'Reports & Analytics':return <ReportsAnalytics/>;
      case 'Messages':return <Messages/>;
      case 'Settings':return <Settings/>;
      default:return <Dashboard goTo={setActive}/>;
    }
  };
  if(!authenticated)return <Login onLogin={login}/>;
  return <div className="app-shell"><Sidebar active={active} onNavigate={setActive} onLogout={logout} mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} collapsed={collapsed} setCollapsed={setCollapsed}/><main className={cx('main-shell',collapsed&&'main-collapsed')}><Topbar title={active} onMenu={()=>setMobileOpen(true)} onLogout={logout} search={globalSearch} setSearch={setGlobalSearch}/><div className="page-content">{renderPage()}<footer className="app-footer"><span>© 2024 Columban College Inc. · AlumniConnect</span><span>Made for the Columban community <HeartHandshake size={13}/></span></footer></div></main></div>;
}
