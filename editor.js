const splitList=value=>String(value||'').split(',').map(t=>t.trim()).filter(Boolean)
const studySchema={
 position:'Display position|number',status:'Project status',stack:'Technologies, separated by commas|wide',image:'Cover illustration|image',
 problem:'The challenge|area',design:'How it works|area',review:'Limits and next steps|area'
}
function editorField(key,spec,value=''){
 const [label,type]=spec.split('|')
 const field=document.createElement('div')
 field.className='edit-field '+(type||'')
 const caption=document.createElement('label')
 caption.append(label)
 const input=document.createElement(type==='area'?'textarea':type==='project'?'select':'input')
 if(type==='project'){
   input.add(new Option('No link',''))
   buildingChoices().forEach(p=>input.add(new Option(p.title,p.slug)))
 }
 input.dataset.field=key
 if(type==='area')input.rows=3
 if(type==='number'){input.type='number';input.min=key==="winnerCount"?0:1;input.required=true}
 if(type==='toggle'){input.type='checkbox';input.checked=!!value}
 else input.value=value??''
 if(type==='required')input.required=true
 caption.append(input)
 field.append(caption)
 if(['image','pdf'].includes(type)){
   input.placeholder='File path or HTTPS URL'
   const pick=document.createElement('input')
   pick.type='file'
   pick.accept=type==='pdf'?'application/pdf':'image/png,image/jpeg,image/webp,image/gif'
   pick.setAttribute('aria-label','Upload '+label)
   const preview=document.createElement('img')
   preview.alt=''
   function show(){
     preview.hidden=type!=='image'||!safeAsset(input.value)
     if(!preview.hidden)preview.src=input.value
     input.setCustomValidity(input.value&&!safeAsset(input.value)?'Choose a local file path or HTTPS URL.':'')
   }
   input.oninput=()=>{if(!input.dataset.uploading)show()}
   show()
   const status=document.createElement('small')
   status.setAttribute('role','status')
   pick.onchange=async()=>{
     const file=pick.files[0]
     if(!file)return
     input.setCustomValidity('Wait for the upload to finish.')
     pick.disabled=true
     input.dataset.uploading='true'
     const submit=pick.form?.querySelector('[type=submit]')
     if(submit)submit.disabled=true
     status.textContent='Uploading…'
     try{
       input.value=(await uploadFileToSupabase('portfolio',file)).url
       status.textContent='Uploaded. Save to use this file.'
       show()
       input.dispatchEvent(new Event('input',{bubbles:true}))
     }catch{
       status.textContent='Upload failed. Check storage access or enter a file URL.'
       show()
     }finally{
       delete input.dataset.uploading
       pick.disabled=false
       if(submit&&!submit.form?.querySelector('input[type=file]:disabled'))submit.disabled=false
     }
   }
   field.append(pick,status,preview)
 }
 return field
}
function fieldsInto(container,schema,data){
 for(const [key,spec] of Object.entries(schema))container.append(editorField(key,spec,data[key]))
}
function readFields(container){
 return Object.fromEntries(Array.from(container.querySelectorAll('[data-field]'),input=>[input.dataset.field,input.type==='checkbox'?input.checked:input.value.trim()]))
}
function populateStudy(p,index){
 const group=document.querySelector('#study-fields')
 group.replaceChildren()
 fieldsInto(group,studySchema,{...p,position:index+1,status:p.status||'Public repository',stack:(p.stack||[]).join(', ')})
 const position=group.querySelector('[data-field=position]')
 position.id='study-position'
 position.max=projectRecords().length+(p.title?0:1)
}
function studyFields(){
 const {position,...fields}=readFields(document.querySelector('#study-fields'))
 const title=document.querySelector('#form-proj-title').value.trim()
 return {...fields,catalogVersion:1,slug:title.toLowerCase().replace(/[^a-z0-9]+/g,'-'),stack:splitList(fields.stack)}
}
function projectSyncStatus(message){
 const output=document.querySelector('#project-save-state')
 if(!output)return
 output.textContent=message
 document.querySelector('#retry-projects').hidden=!localStorage.getItem('projects_pending')||message==='Saving…'
}
function buildingEditor(main,dirty,out){
 const projectForm=document.getElementById('project-form')
 const field=key=>main.querySelector('[data-field="'+key+'"]')
 const actions=document.createElement('div')
 actions.className='study-actions'
 actions.innerHTML='<button type="button" class="admin-btn-sm">Edit case study</button><button type="button" class="add-row">+ New project & case study</button><small>Project edits also appear in the project library. Save changes here to update the homepage feature.</small>'
 const [edit,create]=actions.querySelectorAll('button')
 function refresh(){
   const select=field('project')
   const value=select.value
   select.replaceChildren(new Option('No link',''))
   for(const p of buildingChoices())select.add(new Option(p.title,p.slug))
   select.value=value
   edit.disabled=!select.value
 }
 function selectProject(p){
   field('project').value=p.slug
   field('title').value=p.title
   field('description').value=p.description||p.summary||''
   field('link').value='Read the '+p.title+' case study →'
   edit.disabled=false
   dirty()
 }
 function open(index){
   if(index===-1){
     document.getElementById('btn-add-project').click()
     projectForm.querySelector('[data-field=status]').value='In development'
   }else window.editProject(index)
   projectForm.dataset.fromBuilding='yes'
   projectForm.closest('.admin-modal-body').scrollTop=0
 }
 edit.onclick=()=>{
   const index=projectRecords().findIndex(p=>p.slug===field('project').value)
   if(index>=0)return open(index)
   const draft=buildingChoices().find(p=>p.slug===field('project').value&&p.standalone)
   if(!draft)return
   open(-1)
   document.getElementById('form-proj-title').value=draft.title
   document.getElementById('form-proj-category').value=draft.domains.join(', ')
   document.getElementById('form-proj-desc').value=field('description').value||draft.summary
   document.getElementById('project-form-title').textContent='Add case study to project library'
   populateStudy(draft,projectRecords().length)
   document.getElementById('study-position').max=projectRecords().length+1
 }
 create.onclick=()=>open(-1)
 projectForm.addEventListener('study-saved',event=>{
   const p=event.detail
   refresh()
   selectProject(p)
   out.textContent='Project saved locally. Save changes to feature it.'
 })
 return ()=>{
   const select=field('project')
   main.prepend(select.closest('.edit-field'),actions)
   select.onchange=()=>{
     const p=buildingChoices().find(p=>p.slug===select.value)
     if(p)selectProject(p)
     else edit.disabled=true
   }
   select.onfocus=refresh
   edit.disabled=!select.value
 }
}
function setupEditor(awards,tools,apply){
 const $=s=>document.querySelector(s)
 const all=s=>Array.from(document.querySelectorAll(s))
 const text=s=>$(s)?.textContent.trim()||''
 const sidebar=$('.dashboard-content .admin-tabs')
 $('#btn-save-project').insertAdjacentHTML('beforebegin','<h4>Case study & placement</h4><div class="edit-grid" id="study-fields"></div>')
 $('#tab-projects .tab-header').insertAdjacentHTML('afterend','<div class="editor-banner"><b>Selected projects</b><p>Positions 1–3 appear on the homepage and in Recruiter View. Edit a project to change its position, artwork or case study.</p></div>')
 const banner=$('#tab-projects .editor-banner')
 banner.insertAdjacentHTML('beforeend','<output id="project-save-state" aria-live="polite"></output> <button type="button" hidden id="retry-projects" class="admin-btn-sm">Retry sync</button>')
 $('#retry-projects').onclick=()=>syncProjectsToGlobalDB(projectRecords())
 projectSyncStatus(localStorage.getItem('projects_pending')?'Saved locally':'')
 const sections={}
 function add(id,title,icon,fields,data,collection){
   sections[id]={title,icon,fields,data,collection}
 }
 add('intro','Home & About','M3 11l9-8 9 8v10H3zM9 21v-7h6v7',
 {brand:'Navbar name',status:'Availability',summary:'Homepage introduction|area',location:'Location',degree:'Degree',school:'College',dates:'Study period',author:'About subtitle|wide',headline:'About headline',highlight:'Highlighted phrase',build:'Build',learn:'Learn',collaborate:'Collaborate'},
 {brand:text('.wordmark strong'),status:text('.status'),summary:text('#home .summary'),location:text('.details strong'),degree:$('.details p').innerHTML.replace('<br>',' '),school:$('.details p+p').firstChild.textContent,dates:$('.details p+p').lastChild.textContent,author:text('.author small'),headline:$('.lead').firstChild.textContent,highlight:text('.lead em'),...Object.fromEntries(all('.focus a').map((a,i)=>[['build','learn','collaborate'][i],a.lastChild.textContent]))})
 add('leadership','Experience','M3 7h18v13H3zM8 7V4h8v3M3 12q9 5 18 0',
 {intro:'Introduction|wide'},{intro:text('#experience .intro'),items:all('#experience article').map(el=>Object.fromEntries(['date','title','org','description'].map((key,i)=>[key,el.children[i].textContent])))},
 ['role',{date:'Period',title:'Role and team|required',org:'Organization|wide',description:'Responsibilities|area'}])
 add('awards','Achievements','M7 3h10v6a5 5 0 0 1-10 0zM7 5H3q0 7 5 7m9-7h4q0 7-5 7M12 14v6m-5 1h10',
 {winnerCount:'Hackathon winner count|number',intro:'Introduction|wide'},{winnerCount:text('#winner-count'),intro:text('#achievements .intro'),items:awards.map(([year,title,org,file,result])=>({year,title,org,result:result||'Hackathon participation',pdf:file+'.pdf',image:file+'.jpg',photos:!!result}))},
 ['achievement',{title:'Event|required',year:'Year|required',org:'Organizer',result:'Result',pdf:'Certificate PDF|pdf',image:'Certificate preview|image',photos:'Link to event gallery|toggle'}])
 const skillDefaults={
   version:2,
   intro:'Select a linked skill to explore projects that use it.',
   label:'Developer tools',tools:'Git, GitHub, VS Code, Antigravity, Cursor, Hugging Face, Vite',
   items:Object.entries({
     Programming:'Python, Java, C, C++, JavaScript, TypeScript',
     Frontend:'React, Next.js, Tailwind CSS, shadcn/ui, Framer Motion, HTML5, CSS3',
     Backend:'FastAPI, Flask, Node.js, Spring Boot',
     'Machine learning':'Scikit-learn, TensorFlow, PyTorch, PCA, SVM, GNN simulations',
     'Computer vision':'OpenCV, YOLOv8, DenseNet121',
     'Generative AI':'LangChain, Retrieval-augmented generation, AI Agents, LLM Integration',
     'Explainable AI':'SHAP, Grad-CAM, Counterfactuals',
     Databases:'PostgreSQL, Neon, SQLite, ChromaDB, MySQL, SQL',
     Automation:'n8n, API Integrations',
     'Cloud and deployment':'Vercel, Render',
     'Mobile development':'Flutter, Dart',
     Hardware:'Arduino, Sensors, Robotics'
   }).map(([title,skills])=>({title,skills}))
 }
 function upgradeSkills(saved){
   const data=structuredClone(skillDefaults)
   if(saved.intro && saved.intro!==text('#skills .intro'))data.intro=saved.intro
   const known=new Set([...splitList(data.tools),...data.items.flatMap(g=>splitList(g.skills))])
   for(const group of [...(saved.items||[]),{title:saved.label,skills:saved.tools}]){
     const extra=splitList(group.skills).filter(name=>!known.has(name))
     if(!extra.length)continue
     extra.forEach(name=>known.add(name))
     const existing=data.items.find(g=>g.title===group.title)
     if(existing)existing.skills+=', '+extra.join(', ')
     else data.items.push({title:group.title,skills:extra.join(', ')})
   }
   return data
 }
 add('skills','Technical Skills','M8 6l-6 6 6 6m8-12 6 6-6 6M14 3l-4 18',
 {intro:'Introduction|wide',label:'Tools heading',tools:'Tools, separated by commas|wide'},
 skillDefaults,
 ['skill group',{title:'Group name|required',skills:'Skills, separated by commas|area'}])
 add('feed','GitHub Activity','M5 5a2 2 0 1 0 4 0 2 2 0 1 0-4 0M7 7v10m0 0a2 2 0 1 0 0 4 2 2 0 1 0 0-4m0-3q11 0 11-7m-2-2a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
 {username:'GitHub username|required',limit:'Rows per list (1–12)|number',exclude:'Hidden repositories, separated by commas|wide',unique:'One event per repository|toggle',show:'Show activity on portfolio|toggle',intro:'Introduction|wide'},
 {username:'Phaneendra1228',limit:4,exclude:'Portfolio, Quiz-App',unique:true,show:true,intro:text('#activity .intro')})
 add('moments','Beyond & Gallery','M3 4h18v16H3zM3 17l6-6 4 4 3-3 5 5M15 8h1',
 {heading:'Homepage heading',link:'Gallery link label'},{heading:text('#beyond h2'),link:text('.moment b'),items:[{title:text('.moment h3'),event:text('.moment small'),description:text('.moment p'),image:'blog1.jpg'}]},
 ['moment',{event:'Event',title:'Caption|required',description:'Story|area',image:'Event photo|image'}])
 add('building','Currently Building','M13 2L4 14h7l-1 8 10-13h-8z',
 {status:'Progress label',title:'Project name|required',description:'What you are exploring|area',project:'Link to case study|project',link:'Link label'},
 {status:text('.building small'),title:text('.building h3'),description:text('.building p'),project:'industrialsymbio',link:text('.building a')})
 add('hiring','Recruiter View','M4 4h16v16H4zM8 9h8m-8 4h8m-8 4h4',
 {intro:'Professional summary (blank uses profile subtitle)|area',skills:'Skills, separated by commas (blank uses featured projects)|wide',experience:'Include experience|toggle',awards:'Include top achievement|toggle',education:'Include education|toggle',resume:'Show résumé download|toggle'},
 {intro:'',skills:'',experience:true,awards:true,education:true,resume:true})
 add('contact','Contact & Footer','M3 5h18v14H3zM3 5l9 8 9-8',
 {heading:'Contact heading',call:'Invitation',message:'Contact introduction|area',footer:'Footer description|area',online:'Social heading',github:'GitHub caption',linkedin:'LinkedIn caption',email:'Email caption',instagram:'Instagram caption',blog:'Engineering Insights introduction|wide',assistant:'Assistant name',welcome:'Assistant introduction|area'},
 {heading:text('#contact h2'),call:text('#contact .right .text'),message:text('#contact .right p'),footer:text('.footer-col p'),online:text('#teams h2'),blog:text('#blog .intro'),assistant:text('#ai-title'),welcome:text('.assistant-intro p'),...Object.fromEntries(all('.check-bg small').map((e,i)=>[['github','linkedin','email','instagram'][i],e.textContent]))})

 const labels={},copy={}
 for(const section of all('#portfolio-home section[id]')){
   const id=section.id
   const heading=section.querySelector('h2.title')
   const nav=$('#site-menu a[href="#'+id+'"]')
   if(nav){
     labels['nav_'+id]=nav.textContent+' navigation label|required'
     copy['nav_'+id]=nav.textContent
   }
   if(heading&&!['teams','contact','beyond'].includes(id)){
     labels['title_'+id]=heading.textContent.trim()+' heading|required'
     copy['title_'+id]=heading.textContent.trim()
   }
 }
 add('navigation','Navigation & titles','M4 6h16M4 12h16M4 18h16',labels,copy)
 const key='portfolio_sections'
 const state=JSON.parse(localStorage.getItem(key)||'{}')
 const forms={}
 const model=()=>Object.fromEntries(Object.entries(sections).map(([id,s])=>{
   if(id==='skills'&&state.skills&&!state.skills.version)return [id,upgradeSkills(state.skills)]
   const data={...s.data,...state[id]}
   if(id==='intro' && data.summary==='I build web and desktop apps for online learning, interview practice and deepfake detection.')data.summary=s.data.summary
   return [id,data]
 }))
 const pending=JSON.parse(localStorage.getItem(key+'_pending')||'{}')
 const saveLocal=()=>{
   localStorage.setItem(key,JSON.stringify(state))
   localStorage.setItem(key+'_pending',JSON.stringify(pending))
 }
 let queue=Promise.resolve()
 for(const [id,section] of Object.entries(sections)){
   const tab=document.createElement('button')
   tab.className='tab-btn section-tab'
   tab.dataset.tab='tab-'+id
   tab.dataset.icon=section.icon
   tab.innerHTML='<span>'+section.title+'</span>'
   $('#tab-btn-education').before(tab)
   const panel=document.createElement('div')
   panel.className='tab-content section-editor'
   panel.id=tab.dataset.tab
   sidebar.parentNode.append(panel)
   panel.innerHTML=`<div class="tab-header"><h4>${section.title}</h4></div><form>
    <div class="edit-grid main-fields"></div><div class="edit-list"></div>
    <div class="editor-actions"><output aria-live="polite"></output><button type="button" class="undo">Discard</button><button type="submit" class="admin-btn-sm">Save changes</button></div></form>`
   const form=panel.querySelector('form'),list=form.querySelector('.edit-list'),out=form.querySelector('output')
   const main=form.querySelector('.main-fields')
   const dirty=()=>{form.dataset.dirty='yes';out.textContent='Unsaved changes'}
   form.addEventListener('input',dirty)
   const connectStudy=id==='building'?buildingEditor(main,dirty,out):null
   const appendRow=(row,open=false)=>{
     const [name,schema]=section.collection
     const card=document.createElement('details')
     card.open=open
     card.innerHTML='<summary></summary><div class="edit-grid"></div><div class="row-tools"><button type="button">↑ Move up</button><button type="button">↓ Move down</button><button type="button">Remove</button></div>'
     const label=()=>card.querySelector('summary').textContent=readFields(card).title||'New '+name
     fieldsInto(card.querySelector('.edit-grid'),schema,row)
     label()
     card.addEventListener('input',label)
     const [up,down,remove]=card.querySelectorAll('button')
     up.onclick=()=>{if(card.previousElementSibling){card.previousElementSibling.before(card);dirty()}}
     down.onclick=()=>{if(card.nextElementSibling){card.nextElementSibling.after(card);dirty()}}
     remove.onclick=()=>{card.remove();dirty()}
     list.append(card)
   }
   if(section.collection){
     const add=document.createElement('button')
     add.type='button'
     add.className='add-row'
     add.textContent='+ Add '+section.collection[0]
     add.onclick=()=>{appendRow({},true);dirty();list.lastChild.querySelector('input').focus()}
     list.after(add)
   }
   function reset(){
     const data=model()[id]
     main.replaceChildren()
     list.replaceChildren()
     fieldsInto(main,section.fields,data)
     connectStudy?.()
     if(id==='feed'){
       main.querySelector('[data-field=limit]').max=12
       main.querySelector('[data-field=username]').pattern='[A-Za-z0-9\\-]+'
     }
     if(section.collection)data.items.forEach(row=>appendRow(row))
     form.dataset.dirty=''
     out.textContent=pending[id]?'Saved locally · save again to sync':''
   }
   forms[id]={form,reset}
   reset()
   tab.addEventListener('click',()=>{if(!form.dataset.dirty)reset();tab.scrollIntoView({block:'nearest',behavior:'instant'})})
   form.querySelector('.undo').onclick=reset
   form.onsubmit=async event=>{
     event.preventDefault()
     const data=readFields(main)
     if(id==='skills')data.version=2
     if(id==='feed')data.limit=Number(data.limit)
     if(section.collection)data.items=Array.from(list.children,readFields)
     if(id==='building'&&data.project&&!buildingChoices().some(p=>p.slug===data.project))data.project=''
     const previous=state[id]
     state[id]=data
     pending[id]=true
     try{saveLocal()}catch{
       state[id]=previous
       out.textContent='Could not save. Check available browser storage.'
       return
     }
     form.dataset.dirty=''
     apply(model(),id)
     out.textContent='Saving…'
     const save=form.querySelector('[type=submit]')
     save.disabled=true
     queue=queue.then(async()=>{
       if(!getSupabaseClient())return
       const ok=await dbSet('portfolio_'+id,data)
       if(ok){delete pending[id];saveLocal()}
     }).catch(()=>{})
     await queue
     save.disabled=false
     if(!form.dataset.dirty)out.textContent=pending[id]?'Saved locally · save again to sync':'Saved & synced'
   }
 }
 apply(model())
 // Read the public settings together. Keep unsynced local edits on this device.
 const sb=getSupabaseClient()
 if(sb){
   const ids=Object.keys(sections)
   const keys=ids.map(id=>'portfolio_'+id)
   const table=window.SUPABASE_CONFIG.table||'portfolio_store'
   sb.from(table).select('key,value').in('key',keys).then(({data})=>{
     if(!data?.length)return
     for(const row of data){
       const id=ids[keys.indexOf(row.key)]
       if(!id||pending[id]||forms[id].form.dataset.dirty||!row.value)continue
       state[id]=row.value
       forms[id].reset()
     }
     apply(model())
     saveLocal()
   }).catch(()=>{})
 }
}
