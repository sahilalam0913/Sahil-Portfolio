const nav=document.querySelector('nav');
function menu(open){nav.classList.toggle('open',open);document.querySelector('.menu').setAttribute('aria-expanded',open)}
document.addEventListener('click',e=>{if(!e.target.closest('.menu'))menu(false);if(e.target.closest('a[href="#local"]'))document.querySelector('#local').open=true});
document.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)});
const filters=document.querySelectorAll('.filters button');
filters.forEach((b,i)=>b.onclick=()=>{filters.forEach(f=>f.setAttribute('aria-pressed',f===b));document.querySelectorAll('[data-kind]').forEach(a=>a.hidden=i!==0&&a.dataset.kind!==b.textContent)});
const dlg=document.querySelector('dialog');
document.querySelectorAll('.poster').forEach(b=>b.onclick=()=>{const img=dlg.querySelector('img');img.src=b.firstChild.src;img.alt=b.firstChild.alt;dlg.showModal()});
dlg.onclick=()=>dlg.close();

document.querySelector('.menu').addEventListener('click',()=>menu(!nav.classList.contains('open')));
const form=document.querySelector('#brief'), steps=[...form.querySelectorAll('fieldset')];
const find=id=>document.getElementById(id);
let step=0;
const person=find('person'),goal=find('goal'),note=find('status'),recap=find('recap');

const choices=()=>[...form.querySelectorAll('input:checked')].map(box=>box.value);
function showStep(index){
 step=index;
 steps.forEach((field,i)=>field.hidden=i!==step);
 find('counter').textContent='Step '+(step+1)+' of 4';
 form.querySelector('progress').value=step+1;
 find('back').hidden=!step;
 find('copy').hidden=step!==3;
 find('next').textContent=['Next','Next','Review brief','Send brief'][step];
 note.textContent='';
 if(step===3)recap.textContent=['Hi Sahil,','I’m '+person.value.trim()+'.','Email: '+find('reply').value,'Services: '+choices().join(', '),'Goal: '+goal.value.trim(),'Timeline: '+find('timing').value].join('\n');
 const focus=steps[step].querySelector('input,textarea')||recap;
 focus.tabIndex=0;focus.focus({preventScroll:true});
 if(form.getBoundingClientRect().bottom>innerHeight||form.getBoundingClientRect().top<0)form.scrollIntoView({block:'center'});
}
find('back').onclick=()=>showStep(step-1);
find('copy').onclick=async()=>{
 try{await navigator.clipboard.writeText(recap.textContent);note.textContent='Copied. Paste the brief into your email.'}
 catch{const range=document.createRange();range.selectNodeContents(recap);getSelection().removeAllRanges();getSelection().addRange(range);note.textContent='Text selected. Use Copy on your device.'}
};
form.addEventListener('submit',async event=>{
 event.preventDefault();
 if(form.dataset.sending)return;
 if(step===4){showStep(0);return}
 if(step===0&&!person.value.trim()){note.textContent='Please enter a name.';person.focus();return}
 if(step===0&&(!find('reply').validity.valid||!/^\S+@\S+\.\S+$/.test(find('reply').value))){note.textContent='Enter a valid reply email.';find('reply').focus();return}
 if(step===1&&!choices().length){note.textContent='Choose at least one service.';return}
 if(step===2&&!goal.value.trim()){note.textContent='Add a short project goal.';goal.focus();return}
 if(step<3){showStep(step+1);return}
 if(find('fax').value){note.textContent='Please reload the page or email Sahil directly.';return}
 if(!person.value.trim() || !person.validity.valid || !find('reply').validity.valid || /[<>\r\n]/.test(person.value)){
   showStep(0);note.textContent='Check your name and email address.';return;
 }
 if(!goal.value.trim() || !goal.validity.valid){showStep(2);note.textContent='Check your project goal.';return}
 if(!choices().length){showStep(1);note.textContent='Select a service.';return}
 find('included').value=choices().join(', ');
 const body=JSON.stringify(Object.fromEntries(new FormData(form)));
 form.dataset.sending='yes';
 const buttons=[find('back'),find('next')];
 buttons.forEach(b=>b.disabled=true);
 find('next').textContent='Sending…';
 note.textContent='Sending your brief…';
 const controller=new AbortController();
 const timer=setTimeout(()=>controller.abort(),20000);
 try{
  const response=await fetch(form.action,{
   method:'POST',headers:{'Content-Type':'application/json'},body,
   credentials:'omit',redirect:'error',signal:controller.signal
  });
  if(response.status===429){note.textContent='Too many attempts. Try again in 15 minutes or email sahilwork122@gmail.com.';return}
  if(response.status===422){note.textContent='Please check your name, email and project details.';return}
  if(!response.ok || (await response.json()).state!=='queued')throw new Error('Unconfirmed');
  form.reset();
  step=4;
  steps.forEach(f=>f.hidden=true);
  find('counter').textContent='Complete';
  form.querySelector('progress').value=4;
  find('back').hidden=find('copy').hidden=true;
  recap.textContent='';
  note.textContent='Thank you! Your brief has been queued for email to Sahil.';
 }catch{
  note.textContent='We couldn’t confirm sending. Your brief is still here. Retry or copy it and email sahilwork122@gmail.com.';
 }finally{
  clearTimeout(timer);
  delete form.dataset.sending;
  buttons.forEach(b=>b.disabled=false);
  find('next').textContent=step===4?'New brief':'Retry';
 }
});
document.querySelectorAll('[data-service]').forEach(link=>link.onclick=()=>{
 if(form.dataset.sending)return;
 if(step===4)showStep(0);
 const box=[...form.querySelectorAll('input[type=checkbox]')].find(b=>b.value===link.dataset.service);
 if(box)box.checked=true;
 if(step===3)showStep(1);
});
