const $=id=>document.getElementById(id), today=()=>new Date().toISOString().slice(0,10);
let db=JSON.parse(localStorage.getItem('phoenix_db')||'{"entries":[],"taxi":[],"savings":[],"calendar":{}}');
const save=()=>localStorage.setItem('phoenix_db',JSON.stringify(db));
const money=n=>Math.round(n||0).toLocaleString('fr-FR')+' FCFA';
function addEntry(type,date,cat,amount,note=''){if(!date||!(amount>0))return alert('Indique une date et un montant positif.');db.entries.push({id:crypto.randomUUID(),type,date,cat,amount:+amount,note});save();render();}
function del(arr,id){if(confirm('Supprimer cette donnée ?')){db[arr]=db[arr].filter(x=>x.id!==id);save();render();}}
function monthNow(){return today().slice(0,7)}
function totals(){let m=monthNow(),es=db.entries.filter(e=>e.date.startsWith(m)),ts=db.taxi.filter(e=>e.date.startsWith(m)),inc=es.filter(e=>e.type==='income').reduce((a,e)=>a+e.amount,0)+ts.reduce((a,e)=>a+e.revenue,0),exp=es.filter(e=>e.type==='expense').reduce((a,e)=>a+e.amount,0)+ts.reduce((a,e)=>a+e.fuel+e.maint,0),sav=db.savings.reduce((a,e)=>a+(e.type==='deposit'?e.amount:-e.amount),0);return{inc,exp,sav,balance:inc-exp};}
function listEntries(target,items,arr){$(target).innerHTML=items.map(e=>`<div class="entry"><div><b>${e.cat||e.category||'Taxi'}</b><small>${e.date} · ${e.note||''}</small></div><strong>${money(e.amount??e.revenue)}</strong><button class="del" onclick="del('${arr}','${e.id}')">🗑</button></div>`).join('')||'<p class="muted">Aucune donnée enregistrée.</p>';}
function filterEntries(type,from,to,cat){return db.entries.filter(e=>e.type===type&&(!$(from).value||e.date>=$(from).value)&&(!$(to).value||e.date<=$(to).value)&&(!$(cat).value||e.cat===$(cat).value)).sort((a,b)=>b.date.localeCompare(a.date));}
function render(){
 let t=totals();$('kpis').innerHTML=[['Revenus du mois',money(t.inc)],['Dépenses du mois',money(t.exp)],['Épargne réelle',money(t.sav)],['Solde disponible',money(t.balance)]].map(x=>`<div class="kpi"><small>${x[0]}</small><b>${x[1]}</b></div>`).join('');
 let paid=db.entries.filter(e=>e.cat==='Remboursement moto').reduce((a,e)=>a+e.amount,0);let taxiPaid=db.taxi.reduce((a,e)=>a+(e.repayment||0),0);let count=Math.min(29,Math.floor((paid+taxiPaid)/45000));$('repaybar').style.width=(count/29*100)+'%';$('repaytext').textContent=`${count}/29 mensualités estimées · ${money(Math.min(1305000,paid+taxiPaid))} versés`; $('remaining').textContent=money(Math.max(0,1305000-paid-taxiPaid));
 $('incomelist').innerHTML='';listEntries('incomelist',filterEntries('income','ifrom','ito','icat'),'entries');
 listEntries('expenselist',filterEntries('expense','efrom','eto','ecat'),'entries');
 let mt=db.taxi.filter(e=>e.date.startsWith(monthNow())),rev=mt.reduce((a,e)=>a+e.revenue,0),fuel=mt.reduce((a,e)=>a+e.fuel,0),maint=mt.reduce((a,e)=>a+e.maint,0);$('taxisummary').textContent=`Recettes ${money(rev)} − carburant ${money(fuel)} − entretien ${money(maint)} = bénéfice d’exploitation ${money(rev-fuel-maint)}.`;
 let taxif=db.taxi.filter(e=>(!$('tfrom').value||e.date>=$('tfrom').value)&&(!$('tto').value||e.date<=$('tto').value)&&(!$('tcat').value||( $('tcat').value==='revenue'?e.revenue>0:$('tcat').value==='fuel'?e.fuel>0:e.maint>0))).sort((a,b)=>b.date.localeCompare(a.date));
 listEntries('taxilist',taxif.map(e=>({...e,cat:'Taxi · recettes '+money(e.revenue)+' · carburant '+money(e.fuel)+' · entretien '+money(e.maint),amount:e.revenue+e.fuel+e.maint})),'taxi');
 let sv=db.savings.filter(e=>(!$('sfrom').value||e.date>=$('sfrom').value)&&(!$('sto').value||e.date<=$('sto').value)&&(!$('scat').value||e.category===$('scat').value)).sort((a,b)=>b.date.localeCompare(a.date));$('vault').textContent='Solde du coffre : '+money(t.sav);listEntries('savinglist',sv.map(e=>({...e,cat:e.category,amount:e.type==='deposit'?e.amount:-e.amount})),'savings');
 $('compare').textContent=`Prévisions taxi : 91 000 FCFA/mois ; recettes taxi réellement saisies ce mois : ${money(rev)}. Dépenses taxi réelles : ${money(fuel+maint)}.`;
 let months=['Fév 27','Mar 27','Avr 27','Mai 27','Juin 27','Juil 27','Août 27','Sept 27','Oct 27','Nov 27','Déc 27','Jan 28','Fév 28','Mar 28','Avr 28','Mai 28','Juin 28','Juil 28','Août 28','Sept 28','Oct 28','Nov 28','Déc 28','Jan 29','Fév 29','Mar 29','Avr 29','Mai 29','Juin 29'];
 let vals=forecast();$('forecast').innerHTML=vals.map((v,i)=>`<div class="chartrow"><span>${months[i]}</span><div class="bar"><i style="width:${Math.max(1,Math.abs(v))/150*100}%"></i></div><b>${v.toFixed(1)}k</b></div>`).join('');
 let alertText=[];if(t.exp>95000)alertText.push('Dépenses du mois au-dessus du plafond indicatif de 95 000 FCFA.');if(rev<91000)alertText.push('Recettes taxi sous la prévision de 91 000 FCFA.');$('alerts').textContent=alertText.join(' ')||'Aucune alerte détectée selon les seuils simples.';
}
function forecast(){let a=[];let y=2027,m=2;for(let i=0;i<29;i++){let active=![7,8,9].includes(m),base=active?155:0,personal=(y>2028||(y===2028&&m>=8))?65:95;let net=base+91-personal-65-4.5-45;a.push(net);m++;if(m===13){m=1;y++;}}return a;}
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>{document.querySelectorAll('nav button').forEach(x=>x.classList.remove('active'));document.querySelectorAll('.page').forEach(x=>x.classList.remove('active'));b.classList.add('active');$(b.dataset.tab).classList.add('active');});
$('theme').onclick=()=>document.body.classList.toggle('light');
$('quickadd').onclick=()=>{addEntry($('quicktype').value,today(),$('quickcat').value||'Autre',$('quickamount').value,'Saisie express');$('quickamount').value='';};
$('addincome').onclick=()=>addEntry('income',$('incdate').value,$('inctype').value,$('incamount').value,$('incnote').value);
$('addexpense').onclick=()=>addEntry('expense',$('expdate').value,$('exptype').value,$('expamount').value,$('expnote').value);
$('addtaxi').onclick=()=>{let date=$('taxidate').value;if(!date)return alert('Choisis une date.');db.taxi.push({id:crypto.randomUUID(),date,revenue:+$('taxirevenue').value||0,fuel:+$('taxifuel').value||0,maint:+$('taximaint').value||0});save();render();};
$('addsaving').onclick=()=>{let amount=+$('savamount').value;if(!amount||!$('savdate').value)return alert('Date et montant requis.');db.savings.push({id:crypto.randomUUID(),date:$('savdate').value,type:$('savtype').value,category:$('savcat').value,amount});save();render();};
$('exportjson').onclick=()=>download('phoenix-sauvegarde.json',JSON.stringify(db,null,2),'application/json');
$('restore').onchange=async e=>{try{db=JSON.parse(await e.target.files[0].text());save();render();alert('Sauvegarde restaurée.')}catch{alert('Fichier invalide.')}};
$('exportcsv').onclick=()=>{let rows=[['type','date','categorie','montant','note'],...db.entries.map(e=>[e.type,e.date,e.cat,e.amount,e.note]),...db.taxi.map(e=>['taxi',e.date,'Taxi',e.revenue,'carburant='+e.fuel+' entretien='+e.maint])];download('phoenix-export.csv',rows.map(r=>r.map(x=>'"'+String(x??'').replaceAll('"','""')+'"').join(';')).join('\n'),'text/csv');};
$('print').onclick=()=>window.print();
function download(name,content,type){let a=document.createElement('a'),u=URL.createObjectURL(new Blob([content],{type}));a.href=u;a.download=name;a.click();URL.revokeObjectURL(u);}
['ifrom','ito','icat','efrom','eto','ecat','tfrom','tto','tcat','sfrom','sto','scat'].forEach(id=>$(id).onchange=render);
$('calmonth').onchange=drawCal;
function drawCal(){let [y,m]=$('calmonth').value.split('-').map(Number),n=new Date(y,m,0).getDate();$('calendar').innerHTML=Array.from({length:n},(_,i)=>{let d=`${y}-${String(m).padStart(2,'0')}-${String(i+1).padStart(2,'0')}`,v=db.calendar[d]||'';return `<div class="day ${v}" onclick="toggleDay('${d}')">${i+1}</div>`}).join('');}
window.toggleDay=d=>{let v=db.calendar[d];db.calendar[d]=v==='work'?'passive':v==='passive'?'':'work';save();drawCal();};
['incdate','expdate','taxidate','savdate'].forEach(id=>$(id).value=today());
$('calmonth').value=today().slice(0,7);drawCal();render();
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js');
