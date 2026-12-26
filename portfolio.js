(() => {
const $ = s => document.querySelector(s)
const escape = value => String(value ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const read = key => JSON.parse(localStorage.getItem('custom_'+key) || '[]')
const github = 'https://github.com/Phaneendra1228/'
const slug = name => name.toLowerCase().replace(/[^a-z0-9]+/g,'-')
const external = (url,label) => /^https:\/\//i.test(url) ? `<a href="${escape(url)}" target="_blank" rel="noopener">${escape(label)} ↗</a>` : ''
const studies = [
['LearnFlow','LearnFlow','Full Stack|Education','Next.js|React|TypeScript|Tailwind CSS|Python|FastAPI|Render',
'LearnFlow helps JEE and NEET students plan revision across physics, chemistry, mathematics and biology.',
'Students need a way to choose what to revise next across several subjects. The study plan connects exam goals to subject-specific practice.',
'The Next.js interface presents the plan and practice screens. A separate Python service exposes coaching features through FastAPI.',
'The prototype simulates sign-in with browser storage. A production version would need server-side identity checks and a way to measure whether the plans improve recall.',defaultProjects[0].live],
['Interview Mentor','Interview-Mentor','Full Stack|Education','Java|SQLite|SQL|Spring Boot|REST|React|Vite',
'An interview practice app that adjusts question difficulty and schedules flashcard reviews.',
'A single practice score can hide persistent gaps. The app records performance over time so learners can revisit weak topics.',
'The Java desktop client stores sessions in SQLite. A Spring Boot REST service connects practice data to a React dashboard with accuracy heatmaps and streaks.',
'Learners can review their history and export a PDF report. A useful sync test would replay an offline session twice and check that the dashboard counts it once.','https://interview-mentor-rosy.vercel.app'],
['DeepGuard AI','AI-Based-Deepfake-Detection-System','Computer Vision|AI & ML|Cybersecurity','React|TypeScript|Vite|Tailwind CSS|ELA|DCT',
'A media forensics dashboard that highlights regions worth checking for possible manipulation.',
'A confidence score alone leaves a reviewer guessing where an image may have changed. DeepGuard pairs the score with visual evidence.',
'Error level analysis highlights differences after recompression. Frequency and quantization checks examine JPEG artifacts, while seam checks look for inconsistent facial boundaries. A heatmap places signals back on the image.',
'Compression can also change genuine images. Treat the highlighted regions as review cues. Testing originals alongside recompressed copies would help quantify false positives.',defaultProjects[2].live],
['EduVerse','EduVerse','Frontend|Education','HTML5|CSS3|JavaScript',
'A student dashboard for discovering courses, planning a career path and drafting a résumé.',
'Course lists, campus events and career guidance often live in separate places. EduVerse connects them through a shared dashboard.',
'Course search narrows the learning catalog. Event filters and a career roadmap help students plan next steps. The résumé builder updates its preview as the student types.',
'The browser interface demonstrates the journey from finding a course to preparing an application. A useful usability test would track where first-time visitors leave that flow.','https://edu-verse-pearl-alpha.vercel.app'],
['IndustrialSymbio','','Sustainability','Material matching|Resource recovery',
$('#building p').textContent,
'One facility may discard a material another facility regularly buys. The first question is whether the material meets the receiving facility’s requirements.',
'The proposed workflow pairs an offer with a request, checks material compatibility and available quantity, then ranks possible exchanges by transport distance. Each suggestion would explain why it appeared.',
'The next step is to test the ranking against documented exchanges and flag cases where quality, handling or transport constraints rule out a match.'],
['Code Review Agent','code-review-agent','Automation|Generative AI','Python|JavaScript|Hindsight|cascadeflow',
'A study of a forked review agent that routes changes by risk and retrieves lessons from earlier reviews.',
'Code review tools can repeat advice or overlook lessons from previous changes. This repository explores how review history can inform the next pass.',
'The upstream demo divides simulated diffs into smaller pieces. Hindsight retrieves context and cascadeflow routes review work according to risk. A dashboard displays results.',
'This is a fork of an existing project. The demo uses simulated input, so evaluating it on real pull requests remains a separate task.']
].map(([title,repo,domains,stack,summary,problem,design,review,live])=>({
 title,slug:slug(title),link:repo && github+repo,domains:domains.split('|'),stack:stack.split('|'),summary,problem,design,review,live,
 status:!repo?'Concept':repo==='code-review-agent'?'Fork · repository study':'Public repository'
}))
const home = $('#portfolio-home'), panel = $('#detail'), grid = $('#projectsGrid')
let settings,catalog=[], featured=[]
const chips = items => '<div class="chips">'+items.map(t=>`<span>${escape(t)}</span>`).join('')+'</div>'
const caseLink = p => `<a class="project-link" href="#case/${p.slug}">Case study →</a>`
// Older profiles stored only the selected projects. Expand them until the first catalog save.
window.expandProjects=rows=>{
 const legacy=rows.length && !rows.some(p=>p.catalogVersion)
 const entries=legacy?[...rows,...studies.slice(3).filter(s=>!rows.some(p=>slug(p.title)===s.slug))]:rows
 return entries.map(p=>{
   if(p.catalogVersion)return p
   const s=studies.find(item=>item.slug===slug(p.title))
   const useSummary=s && (!p.description||defaultProjects.some(d=>d.description===p.description)||p.description.startsWith('A learning platform where students'))
   return {catalogVersion:1,title:p.title,slug:slug(p.title),tag:s?.domains.join(', ')||p.tag,
     description:useSummary?s.summary:p.description,link:p.link?.endsWith('/personalized-entrance-exam-coach')?s?.link:p.link||s?.link||'',
     live:p.live||s?.live||'',stack:s?.stack||[],image:artworkForProject(p.title)||'',status:s?.status||'Project',
     problem:s?.problem||'',design:s?.design||'',review:s?.review||''}
 })
}
// The in-progress study can be featured independently of the public catalog.
const concept=studies.find(p=>p.slug==='industrialsymbio')
function resolveStudy(key){
 const saved=catalog.find(p=>p.slug===key)
 if(saved||key!==concept.slug)return saved
 const feature=settings?.building
 return {...concept,image:artworkForProject(concept.title),
   summary:feature?.project===key?feature.description:concept.summary}
}
window.buildingChoices=()=>{
 const rows=projectRecords()
 if(!rows.some(p=>p.slug===concept.slug))rows.push({...resolveStudy(concept.slug),standalone:true})
 return rows
}
function updateProjects(){
 catalog=projectRecords().map(p=>({...p,summary:p.description,domains:splitList(p.tag)}))
 featured=catalog.slice(0,3)
 if(settings){buildingLink();renderSkills(settings.skills);if(home.hidden)route(true)}
 $('#projectTotal').textContent=$('#nProjects').textContent=catalog.length
 grid.querySelectorAll('.box').forEach((el,i)=>{
   const p=featured[i]
   if(!p)return
   el.querySelector('p').textContent=p.summary
   el.querySelector('.project-kind').textContent=p.domains[0]
   el.querySelector('.work-links').previousElementSibling.insertAdjacentHTML('afterend',chips(p.stack.slice(0,3)))
   el.querySelector('.work-links').innerHTML=caseLink(p)+external(p.link,'GitHub')+external(p.live,'Live demo')
 })
}
const watch=(selector,fn)=>{
 new MutationObserver(fn).observe($(selector),{childList:true})
 fn()
}
loadProjects()
watch('#projectsGrid',updateProjects)
const art = p => safeAsset(p.image) ? `<img src="${escape(p.image)}" alt="">` : `<strong>${escape(p.title)}</strong>`
const meta = p => `<small>${escape(p.domains[0])} · ${escape(p.status)}</small>`
const links = p => external(p.link,'GitHub')+external(p.live,'Live demo')
const card = p => `<article class="study"><a class="cover" href="#case/${p.slug}" aria-label="Read about ${escape(p.title)}">${art(p)}</a>
<div>${meta(p)}<h2>${escape(p.title)}</h2><p>${escape(p.summary)}</p>${chips(p.stack)}
<div class="refs">${caseLink(p)}${links(p)}</div></div></article>`
function library(params){
 const filters=['All','Featured',...new Set(catalog.flatMap(p=>p.domains))]
 let filter=params.get('domain')||'All'
 panel.innerHTML+=`<h1>Projects</h1><p>Search case studies by domain, technology or project name.</p>
 <div class="toolbar"><div class="filters">${filters.map(f=>`<button>${escape(f)}</button>`).join('')}</div>
 <input id="query" type="search" placeholder="Search projects" aria-label="Search projects"></div>
 <p id="matches" aria-live="polite"></p><div class="duo" id="results"></div>`
 const input=$('#query')
 input.value=params.get('q')||''
 function show(){
   const q=input.value.trim().toLowerCase()
   const technology=catalog.some(s=>s.stack.some(t=>t.toLowerCase()===q))
   const results=catalog.filter(p=>(filter==='All'||(filter==='Featured'?featured.includes(p):p.domains.includes(filter))) &&
     (technology?p.stack.some(t=>t.toLowerCase()===q):[p.title,...p.domains,...p.stack].some(t=>String(t).toLowerCase().includes(q))))
   $('#matches').textContent=results.length?results.length+' of '+catalog.length+' projects':'No matches. Clear the search or choose another category.'
   $('#results').innerHTML=results.map(card).join('')
   panel.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.textContent===filter))
   const state=new URLSearchParams()
   if(input.value)state.set('q',input.value)
   if(filter!=='All')state.set('domain',filter)
   history.replaceState(null,'','#projects'+(state.size?'?'+state:''))
 }
 input.oninput=show
 panel.querySelectorAll('button').forEach(b=>b.onclick=()=>{filter=b.textContent;show()})
 show()
}
function study(p){
 if(!p){panel.innerHTML+='<h1>Project unavailable</h1><a href="#projects">Browse projects →</a>';return}
 const source='#readme'
 panel.innerHTML+=`<div class="reading">${meta(p)}<h1>${escape(p.title)}</h1><p>${escape(p.summary)}</p>${chips(p.stack)}
 <div class="refs">${links(p)}${p.link?external(p.link+source,'Read README'):''}</div>
 <div class="cover">${art(p)}</div>
 ${[p.problem,p.design,p.review].map((text,i)=>text?`<h2>${['The challenge','How it works','Limits and next steps'][i]}</h2><p>${escape(text)}</p>`:'').join('')}
 <a class="more" href="#projects">All projects →</a></div>`
}

const originalAwards=[
 ['2025','CODESTORM 2K25','Narsimha Reddy Engineering College','Hackathon Certificate','Second Prize'],
 ['2026','CodeSprint 2K26','Audisankara','Codesprint_2k26 Nallore'],
 ['2026','NYXORA 2K26','Malla Reddy Engineering College & Management Sciences','NYXORA MREM 2K26'],
 ['2025','Avinya 2K25','Anurag University','Certificate_Avinya'],
 ['2025','Techknow 2.0','Knowvation Learnings','Knowation Learning Hackathon']
]
let records=[]
const award=r=>r?`<article class="award"><small>${escape(r.year)} · ${escape(r.org)}</small><h3>${escape(r.title)}</h3><b>${escape(r.result)}</b><div class="refs">${safeAsset(r.pdf)?'<a href="'+escape(r.pdf)+'" target="_blank" rel="noopener">Preview certificate ↗</a>':''}${r.photos?'<a href="#gallery">Event photos →</a>':''}</div></article>`:''
const year=$('#awardYear')
year.onchange=()=>$('#awards').innerHTML=records.filter(r=>!year.value||year.value===r.year).map(award).join('')
const category=$('#category'), shelf=$('#cert-shelf'), search=$('#cert-search')
function filterCertificates(){
 const library=panel.contains(shelf)
 const certs=portfolioCertificates()
 const cards=Array.from(shelf.querySelectorAll('.cert-card'))
 $('#certTotal').textContent=cards.length
 $('#cert-controls').hidden=!library
 const featured=featuredCertificates(certs)
 let count=0
 const term=search.value.trim().toLowerCase()
 cards.forEach((card,i)=>{
   const c=certs[i], kind=c.category||'Hackathon'
   const matches=(category.value==='all'||category.value===kind)&&[c.title,c.org,c.date,kind].join(' ').toLowerCase().includes(term)
   card.hidden=library?!matches:!featured.includes(i)
   card.dataset.kind=kind
   card.style.order=library?'':featured.indexOf(i)
   if(!card.hidden){
     card.style.setProperty('--stagger',Math.min(library?count:featured.indexOf(i),5)*55+'ms')
     count++
   }
 })
 $('#cert-count').textContent=count+' of '+cards.length
 $('#no-cert').hidden=!library||!cards.length||count>0
}
category.onchange=search.oninput=filterCertificates
watch('#certificatesGrid',filterCertificates)

function skillLink(name){
 return '#projects?q='+encodeURIComponent(name)
}
document.querySelectorAll('.skills-bg').forEach(el=>{
 const name=el.dataset.tooltip
 if(!catalog.some(s=>s.stack.includes(name)))return
 const a=document.createElement('a')
 a.href=skillLink(name)
 a.className=el.className
 Object.assign(a.dataset,el.dataset)
 a.innerHTML=el.innerHTML
 a.setAttribute('aria-label',name+' projects')
 el.replaceWith(a)
})
const tools=['FastAPI','Spring Boot','SQLite','Vite','Render']
$('.skills-content').insertAdjacentHTML('afterend',`<div class="tools"><b>Backend, data & deployment</b>${tools.map(t=>`<a href="${skillLink(t)}">${t} ↗</a>`).join('')}</div>`)
let feedRequest=0
async function activity(config){
 const request=++feedRequest
 const feed=$('#activity-feed')
 const get=async path=>{
   const response=await fetch('https://api.github.com/users/'+encodeURIComponent(config.username)+'/'+path,{signal:AbortSignal.timeout(9000)})
   if(!response.ok)throw Error()
   return response.json()
 }
 try{
   const [repos,events]=await Promise.all([get('repos?sort=updated&per_page=100'),get('events/public?per_page=100')])
   const norm=name=>name.toLowerCase().replace(/[-_ ]/g,'')
   const hidden=splitList(config.exclude).map(norm)
   const visible=name=>!hidden.includes(norm(name))
   const seen=new Set()
   const recent=events.filter(({repo})=>{
     const key=repo.name.toLowerCase()
     if(!visible(key.split('/').pop())||(config.unique&&seen.has(key)))return false
     seen.add(key)
     return true
   })
   const list=(title,rows)=>`<article><h3>${title}</h3>${rows.slice(0,Number(config.limit)).join('')||'<p>No recent public activity.</p>'}</article>`
   if(request!==feedRequest)return
   feed.className='duo'
   feed.innerHTML=list('Recently updated',repos.filter(r=>visible(r.name)).map(r=>`<p>${external(r.html_url,r.name)} · ${escape(r.language||'Repository')}</p>`))+
    list('Recent activity',recent.map(e=>`<p>${new Date(e.created_at).toLocaleDateString('en-GB',{day:'numeric',month:'short'})} · ${escape(e.type.replace('Event',''))} · ${external('https://github.com/'+e.repo.name,e.repo.name.split('/')[1])}</p>`))
 }catch{if(request!==feedRequest)return;feed.className='';feed.textContent='Public GitHub activity is temporarily unavailable.'}
}
function recruiter(){
 const profile=read('profile')
 panel.innerHTML+=`<small>${escape(settings.intro.status)}</small>
 <h1>${escape(profile.fullName||defaultProfile.fullName)}</h1><p>${escape(settings.hiring.intro||profile.subtitle)}</p>
 <div class="refs"><button id="get-cv">Download résumé ↓</button><button type="button" id="print-recruiter">Print / Save PDF</button><a href="#contact">Contact →</a>${external(profile.github,'GitHub')}${external(profile.linkedin,'LinkedIn')}</div>
 <h2>Core skills</h2>${chips(settings.hiring.skills?splitList(settings.hiring.skills):[...new Set(featured.flatMap(p=>p.stack))])}
 <h2>Selected Projects</h2>${featured.map(p=>`<article class="brief"><h3>${escape(p.title)}</h3><p>${escape(p.summary)}</p><div class="refs">${caseLink(p)}${links(p)}</div></article>`).join('')}
 <a class="more" href="#projects">All ${catalog.length} projects →</a>
 <div id="hire-exp"><h2>Experience & Leadership</h2>${$('#experience .duo').outerHTML}
 </div><div id="hire-award"><h2>Recognition</h2><div class="duo">${award(records[0])}</div>
 </div><div id="hire-edu"><h2>Education</h2>${read('education').map(e=>`<p><b>${escape(e.degree)}</b> · ${escape(e.institution)} · ${escape(e.duration)}</p>`).join('')}`
 $('#hire-exp').hidden=!settings.hiring.experience
 $('#hire-award').hidden=!settings.hiring.awards||!records.length
 $('#hire-edu').hidden=!settings.hiring.education
 $('#get-cv').hidden=!settings.hiring.resume
 const name=panel.querySelector('h1')
 if(name.textContent===defaultProfile.fullName)name.innerHTML='JUJJAVARAPU NAGA VENKATA <span style="color:var(--accent-color)">PHANEENDRA</span>'
 $('#print-recruiter').onclick=()=>window.print()
 $('#get-cv').onclick=()=>$('#resume-download-link').click()
}
document.addEventListener('click',event=>{
 const anchor=event.target.closest('a[href^="#"]')
 if(home.hidden||!anchor?.hash||event.defaultPrevented||event.ctrlKey||event.shiftKey||event.metaKey||event.altKey)return
 const section=document.getElementById(anchor.hash.slice(1))
 if(!section||!home.contains(section)||!section.matches('section'))return
 event.preventDefault()

 if(location.hash!==anchor.hash)history.pushState(null,'',anchor.hash)
 pageJump(section.id==='home'?0:Math.max(0,section.getBoundingClientRect().top+scrollY - (document.querySelector('nav.navbar')?.getBoundingClientRect().height || 70) - 12))
})
const originalTitle=document.title
function route(refresh=false){
 const updating=refresh===true
 const focused=updating&&panel.contains(document.activeElement)?document.activeElement:null
 const cursor=focused?.selectionStart
 const previousY=scrollY
 const [path,query]=location.hash.slice(1).split('?')
 const detail=['all-certificates','projects','writing','gallery','recruiter'].includes(path)||path.startsWith('case/')
 const returning=home.hidden
 document.body.classList.toggle('detail-view',detail)
 home.hidden=detail
 panel.hidden=!detail
 const shortcut=$('.recruit')
 shortcut.href=path==='recruiter'?'#home':'#recruiter'
 shortcut.textContent=path==='recruiter'?'Full portfolio':'Recruiter View'
 if(panel.contains(shelf)){$('#certificates .max-width').append(shelf);filterCertificates()}
 if(panel.contains($('#blogGrid')))$('#writing-store').append($('#blogGrid'))
 if(!detail){
   document.title=originalTitle
   if(returning){
     const target=document.getElementById(path)||$('#home')
     pageJump(target.id==='home'?0:target.getBoundingClientRect().top+scrollY - (document.querySelector('nav.navbar')?.getBoundingClientRect().height || 70) - 12,true)
   }
   return
 }
 panel.innerHTML='<a class="back" href="#home">← Portfolio</a>'
 if(path==='all-certificates'){
   panel.innerHTML='<a class="back" href="#certificates">← Back to portfolio</a><h1>'+escape($('#certificates h2').textContent)+'</h1>'
   panel.append(shelf)
   filterCertificates()
 }
 if(path==='projects')library(new URLSearchParams(query))
 if(path.startsWith('case/')){
   panel.innerHTML+='<a class="back" href="#projects">All projects</a>'
   study(resolveStudy(path.slice(5)))
 }
 if(path==='recruiter')recruiter()
 if(path==='gallery')panel.innerHTML+=gallery()
 if(path==='writing'){
   panel.innerHTML+='<h1>Engineering Insights</h1>'
   panel.append($('#blogGrid'))
 }
 document.title=panel.querySelector('h1').textContent+' · Phaneendra'
 if(updating){
   const replacement=focused?.id&&document.getElementById(focused.id)
   if(replacement){
     replacement.focus({preventScroll:true})
     if(cursor!=null)replacement.setSelectionRange(cursor,cursor)
   }
   if(scrollY!==previousY)pageJump(previousY,true)
   return
 }
 panel.focus({preventScroll:true})
 requestAnimationFrame(()=>{if(home.hidden)pageJump(0,true)})
}
const skillIcons={
 'Programming':'M7 6l-6 6 6 6m10-12 6 6-6 6M14 3l-4 18',
 'Frontend':'M2 4h20v16H2zM2 9h20M9 9v11M5 6.5h1',
 'Backend':'M3 3h18v7H3zM3 14h18v7H3zM6 6h2m-2 11h2',
 'Machine learning':'M5 5l14 7-14 7V5Zm14 0L5 12l14 7V5ZM5 2v3m14 14v3',
 'Computer vision':'M2 12Q12-4 22 12Q12 28 2 12ZM16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 'Generative AI':'M10 3Q10 12 2 12Q10 12 10 21Q10 12 18 12Q10 12 10 3ZM19 2v6m-3-3h6',
 'Explainable AI':'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 7 7M7 11v2m3-5v5m3-7v7',
 'Databases':'M3 6a9 4 0 1 1 18 0 9 4 0 1 1-18 0v12a9 4 0 0 0 18 0V6M3 12a9 4 0 0 0 18 0',
 'Automation':'M4 8a9 9 0 0 1 16 0l1 2m0-6v6h-6M20 16a9 9 0 0 1-16 0l-1-2m0 6v-6h6',
 'Cloud and deployment':'M7 18H6a5 5 0 0 1 0-10 7 7 0 0 1 13 2 4 4 0 0 1-1 8h-1M12 21V11m-4 4 4-4 4 4',
 'Mobile development':'M7 2h10q2 0 2 2v16q0 2-2 2H7q-2 0-2-2V4q0-2 2-2ZM10 18h4',
 'Hardware':'M5 5h14v14H5zM9 9h6v6H9zM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3'
}
const skillTemplates=Array.from(document.querySelectorAll('.skill-group'),e=>e.cloneNode(true))
function logoForSkill(name){
 const key=Object.hasOwn(skillLogos,name)?skillLogos[name]:null
 if(!key)return null
 const image=document.createElement('img')
 image.className='skills1'
 image.alt=''
 image.src='vendor/skills/'+key+'.svg'
 image.onerror=()=>{image.parentElement?.classList.add('text-only');image.remove()}
 return image
}
function renderSkills(data){
 $('#skills .intro').textContent=data.intro
 $('.skills-content').replaceChildren(...data.items.map((group,i)=>{
   const el=skillTemplates[i%skillTemplates.length].cloneNode(true)
   const title=el.querySelector('h3')
   const svg=title.querySelector('svg')
   if(svg && Object.hasOwn(skillIcons,group.title)){
     svg.setAttribute('viewBox','0 0 24 24')
     svg.setAttribute('stroke-width','1.5')
     svg.innerHTML='<path d="'+skillIcons[group.title]+'"/>'
   }
   title.replaceChildren(...(svg?[svg]:[]),group.title)
   el.replaceChildren(title)
   splitList(group.skills).forEach(name=>{
     const match=catalog.some(p=>p.stack.includes(name))
     const badge=document.createElement(match?'a':'div')
     const icon=logoForSkill(name)
     badge.className='skills-bg'
     badge.dataset.tooltip=name
     badge.dataset.mark=name.slice(0,2)
     if(icon)badge.append(icon)
     else badge.classList.add('text-only')
     if(match){badge.href=skillLink(name);badge.setAttribute('aria-label',name+' projects')}
     el.append(badge)
   })
   return el
 }))
 const heading=document.createElement('b')
 heading.textContent=data.label
 $('.tools').replaceChildren(heading,...splitList(data.tools).map(name=>{
   const match=catalog.some(p=>p.stack.includes(name))
   const entry=document.createElement(match?'a':'span')
   if(match)entry.href=skillLink(name)
   const icon=logoForSkill(name)
   if(icon)entry.append(icon)
   entry.append(name+(match?' ↗':''))
   return entry
 }))
}
function buildingLink(){
 const p=resolveStudy(settings.building.project)
 const a=$('.building a')
 a.hidden=!p
 if(p)a.href='#case/'+p.slug
}
function applySettings(data,changed){
 settings=data
 const {intro,leadership,awards,moments,building,feed,contact}=data
 const put=(selector,value)=>{const node=$(selector);if(node)node.textContent=value}
 for(const section of document.querySelectorAll('#portfolio-home section[id]')){
   const id=section.id
   if(data.navigation['title_'+id])put('#'+id+' h2.title',data.navigation['title_'+id])
   if(data.navigation['nav_'+id])put('#site-menu a[href="#'+id+'"]',data.navigation['nav_'+id])
 }
 put('.wordmark strong',intro.brand)
 put('.status',intro.status)
 put('.availability',intro.status)
 put('#home .summary',intro.summary)
 put('.details strong',intro.location)
 if($('.details p').innerHTML.replace('<br>',' ')!==intro.degree)put('.details p',intro.degree)
 $('.details p+p').replaceChildren(intro.school,document.createElement('br'),intro.dates)
 const loc=$('#hyderabad-time').parentElement
 loc.firstChild.textContent=intro.location+' · '
 put('.author small',intro.author)
 const em=document.createElement('em')
 em.textContent=intro.highlight
 $('.lead').replaceChildren(intro.headline+' ',em)
 document.querySelectorAll('.focus a').forEach((a,i)=>a.lastChild.textContent=intro[['build','learn','collaborate'][i]])
 put('#experience .intro',leadership.intro)
 $('#experience .duo').innerHTML=leadership.items.map(r=>`<article><small>${escape(r.date)}</small><h3>${escape(r.title)}</h3><b>${escape(r.org)}</b><p>${escape(r.description)}</p></article>`).join('')
 put('#winner-count',awards.winnerCount)
 put('#achievements .intro',awards.intro)
 records=awards.items
 year.replaceChildren(new Option('All years',''))
 for(const y of [...new Set(records.map(r=>r.year))].sort().reverse())year.add(new Option(y,y))
 year.onchange()
 if(!changed||changed==='skills')renderSkills(data.skills)
 put('#beyond h2',moments.heading)
 const first=moments.items[0]
 $('#beyond').hidden=!first
 if(first){
   put('.moment small',first.event)
   put('.moment h3',first.title)
   put('.moment p',first.description)
   put('.moment b',moments.link)
   const img=$('.moment img')
   img.hidden=!safeAsset(first.image)
   if(!img.hidden)img.src=first.image
   img.alt=first.title
 }
 put('.building small',building.status)
 put('.building h3',building.title)
 put('.building p',building.description)
 put('.building a',building.link)
 buildingLink()
 put('#contact h2',contact.heading)
 put('#contact .right .text',contact.call)
 put('#contact .right p',contact.message)
 put('.footer-col p',contact.footer)
 put('#teams h2',contact.online)
 put('#blog .intro',contact.blog)
 put('#ai-title',contact.assistant)
 put('#ai-chat-bubble span','Ask '+contact.assistant)
 $('#ai-chat-bubble').setAttribute('aria-label','Ask '+contact.assistant)
 put('.assistant-intro p',contact.welcome)
 document.querySelectorAll('.check-bg small').forEach((e,i)=>e.textContent=contact[['github','linkedin','email','instagram'][i]])
 put('#activity .intro',feed.intro)
 $('#activity').hidden=!feed.show
 $('#activity .more').href='https://github.com/'+encodeURIComponent(feed.username)
 if((!changed||changed==='feed')&&feed.show)activity(feed)
 if(home.hidden)route(true)
}
function gallery(){
 return `<h1>Achievement Gallery</h1><div class="duo"><div>${settings.moments.items.map(m=>`<article><small>${escape(m.event)}</small><h2>${escape(m.title)}</h2><p>${escape(m.description)}</p>${safeAsset(m.image)?`<a href="${escape(m.image)}" target="_blank" rel="noopener"><img src="${escape(m.image)}" alt="${escape(m.title)}"></a>`:''}</article>`).join('')}</div><article><h2>Certificates</h2>${records.filter(r=>safeAsset(r.pdf)).map(r=>`<a class="proof" target="_blank" rel="noopener" href="${escape(r.pdf)}">${safeAsset(r.image)?`<img loading="lazy" src="${escape(r.image)}" alt="">`:''}${escape(r.title)} ↗</a>`).join('')}</article></div>`
}
setupEditor(originalAwards,tools,applySettings)
new MutationObserver(()=>{if(location.hash==='#recruiter')route(true)})
 .observe($('#educationGrid'),{childList:true})
new MutationObserver(()=>{if(location.hash==='#recruiter')route(true)})
 .observe($('#home h1'),{childList:true})
addEventListener('hashchange',route)
route()
})()
