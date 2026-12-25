let D={clientes:[],servicos:[],backup:null},db,tab='Painel';
const $=s=>document.querySelector(s),esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const R=c=>(c/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const hoje=()=>new Date().toLocaleDateString('sv'),br=d=>d.split('-').reverse().join('/'),id=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
function cents(t){t=String(t).replace(/R\$|\s/g,'');if(!t)return 0;if(/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(t)||t.includes(','))t=t.replace(/\./g,'').replace(',','.');return /^\d+(\.\d{1,2})?$/.test(t)?Math.round(t*100):NaN}
const pago=s=>s.pagamentos.reduce((a,p)=>a+p.valor,0),falta=s=>s.valor-pago(s),sit=s=>falta(s)<=0?'Pago':pago(s)?'Parcial':'Pendente';
const cli=i=>D.clientes.find(c=>c.id===i)||{nome:'?'};
function gravar(mudar){return new Promise((ok,no)=>{const n=structuredClone(D);mudar(n);n.rev=(D.rev||0)+1;
const falhou=m=>{alert(m||'Não foi possível salvar. Nada foi alterado. Verifique o espaço do celular.');no(Error('gravação'))};
let motivo;try{const t=db.transaction('d','readwrite'),st=t.objectStore('d'),g=st.get('d');
g.onsuccess=()=>{try{if((g.result?.rev||0)!==(D.rev||0)){motivo='Os dados mudaram em outra janela. Feche e abra o app. Nada foi alterado.';t.abort()}else st.put(n,'d')}catch{t.abort()}};
t.oncomplete=()=>{D=n;ok()};t.onabort=()=>falhou(motivo)}catch{falhou()}})}
function tela(titulo,html){$('#t').textContent=titulo;$('#m').innerHTML=html;scrollTo(0,0);$('#n').innerHTML=['Painel','Clientes','Serviços'].map(n=>`<button class="${n==tab?'on':''}">${n}</button>`).join('');[...$('#n').children].forEach(b=>b.onclick=()=>ir(b.textContent))}
function liga(sel,fn){document.querySelectorAll(sel).forEach(e=>e.onclick=()=>fn(e.dataset.id))}
const linhaS=s=>`<button class="c sv" data-id="${s.id}"><b>${esc(cli(s.cliente).nome)}</b>
${esc(s.tipo)}, ${br(s.data)}, ${s.status}
${R(s.valor)} <b class="${falta(s)?'r':'g'}">${sit(s)}${falta(s)?': falta '+R(falta(s)):''}</b></button>`;
function ir(t){tab=t;
if(t=='Painel'){const rec=D.servicos.reduce((a,s)=>a+pago(s),0),pen=D.servicos.reduce((a,s)=>a+falta(s),0);
tela('Moss Control',`<div class="c">Total recebido
<span class="big g">${R(rec)}</span></div><div class="c">Total pendente
<span class="big r">${R(pen)}</span></div><h2>Quem está devendo</h2>${D.servicos.filter(falta).map(linhaS).join('')||'<div class="c">Nenhum valor pendente.</div>'}
<h2>Backup</h2><div>${D.backup?'Último backup gerado em '+br(D.backup):'Nenhum backup gerado ainda.'}</div><button id="exp">Exportar backup</button><label>Importar backup<input type="file" id="imp" accept=".json,application/json"></label>`);
$('#exp').onclick=exportar;$('#imp').onchange=e=>importar(e.target.files[0])}
else if(t=='Clientes'){tela(t,`<button id="novo">Novo cliente</button><input id="q" placeholder="Buscar por nome ou telefone" aria-label="Buscar"><div id="l" style="display:grid;gap:12px"></div>`);
const lista=()=>{const q=$('#q').value.toLowerCase();$('#l').innerHTML=D.clientes.filter(c=>(c.nome+c.tel).toLowerCase().includes(q)).map(c=>`<button class="c cl" data-id="${c.id}"><b>${esc(c.nome)}</b>
${esc(c.tel)}
${esc(c.local)}</button>`).join('')||'<div class="c">Nenhum cliente encontrado.</div>';liga('.cl',fCliente)};$('#q').oninput=lista;$('#novo').onclick=()=>fCliente();lista();return}
else{tela(t,`<button id="novo">Novo serviço</button>`+(D.servicos.slice().sort((a,b)=>b.data.localeCompare(a.data)).map(linhaS).join('')||'<div class="c">Nenhum serviço cadastrado.</div>'));$('#novo').onclick=()=>fServico()}
liga('.sv',detalhe)}
const campo=(n,l,v='',ex='')=>`<label>${l}<input name="${n}" value="${esc(v)}" ${ex}></label>`;
const area=(n,l,v='')=>`<label>${l}<textarea name="${n}" rows="3">${esc(v)}</textarea></label>`;
const sel=(n,l,ops,v)=>`<label>${l}<select name="${n}">${ops.map(([k,x])=>`<option value="${esc(k)}" ${k==v?'selected':''}>${esc(x)}</option>`).join('')}</select></label>`;
const formas=['Pix','Dinheiro','Cartão','Transferência'].map(x=>[x,x]);
function form(titulo,html,salva,apaga){tela(titulo,`<form style="display:grid;gap:12px">${html}<button>Salvar</button><button type="button" class="s" id="volta">Voltar</button>${apaga?'<button type="button" class="d" id="del">Excluir</button>':''}</form>`);
$('form').onsubmit=async e=>{e.preventDefault();const v=Object.fromEntries(new FormData(e.target));for(const k in v)v[k]=v[k].trim();const b=e.submitter;b.disabled=true;try{if(await salva(v)===false)b.disabled=false}catch{b.disabled=false}};
$('#volta').onclick=()=>ir(tab);if(apaga)$('#del').onclick=apaga}
function fCliente(i){const c=D.clientes.find(x=>x.id===i)||{};
form(i?'Editar cliente':'Novo cliente',campo('nome','Nome',c.nome,'required')+campo('tel','Telefone / WhatsApp',c.tel,'type="tel" required')+campo('local','Endereço ou localização',c.local)+area('obs','Observações',c.obs),
async v=>{if(!v.nome||!v.tel){alert('Preencha nome e telefone.');return false}await gravar(n=>i?Object.assign(n.clientes.find(x=>x.id===i),v):n.clientes.push({id:id(),...v}));ir('Clientes')},
i&&(async()=>{if(D.servicos.some(s=>s.cliente===i))return alert('Este cliente tem serviços. Exclua os serviços primeiro.');if(confirm('Excluir cliente?')){await gravar(n=>n.clientes=n.clientes.filter(x=>x.id!==i));ir('Clientes')}}))}
function fServico(i){if(!D.clientes.length){alert('Cadastre um cliente primeiro.');return fCliente()}
const s=D.servicos.find(x=>x.id===i)||{data:hoje(),status:'Agendado',pagamentos:[]};
form(i?'Editar serviço':'Novo serviço',sel('cliente','Cliente',D.clientes.map(c=>[c.id,c.nome]),s.cliente)+campo('tipo','Tipo de serviço',s.tipo,'required placeholder="Instalação, manutenção..."')+campo('data','Data',s.data,'type="date" required')+sel('status','Status',['Agendado','Em andamento','Concluído'].map(x=>[x,x]),s.status)+campo('modelo','Modelo do equipamento Starlink',s.modelo)+campo('serie','Número de série do kit',s.serie)+area('tec','Observações técnicas',s.tec)+campo('valor','Valor cobrado (R$)',i?(s.valor/100).toFixed(2).replace('.',','):'','inputmode="decimal" required')+(i?'':campo('ent','Recebido agora (R$), deixe vazio se não houve','','inputmode="decimal"')+sel('forma','Forma do recebimento',formas)),
async v=>{const valor=cents(v.valor),ent=cents(v.ent||'');if(!v.tipo||!data(v.data)||!v.valor||!num(valor)||!num(ent)){alert('Confira tipo, data e valores. Exemplo de valor: 1.250,00');return false}
if(valor<pago(s)+ent){alert('O recebido não pode ser maior que o valor cobrado.');return false}
const{ent:_,forma,...r}=v;const novo=i||id();await gravar(n=>{if(i)Object.assign(n.servicos.find(x=>x.id===i),r,{valor});else n.servicos.push({...r,id:novo,valor,pagamentos:ent?[{valor:ent,data:hoje(),forma}]:[]})});detalhe(novo)},
i&&(async()=>{if(confirm('Excluir este serviço e seus pagamentos?')){await gravar(n=>n.servicos=n.servicos.filter(x=>x.id!==i));ir('Serviços')}}))}
function detalhe(i){const s=D.servicos.find(x=>x.id===i);tab='Serviços';
tela('Detalhe do serviço',`<div class="c"><b>${esc(cli(s.cliente).nome)}</b>
${esc(s.tipo)}, ${br(s.data)}
Status: ${s.status}
Modelo: ${esc(s.modelo)||'não informado'}
Série: ${esc(s.serie)||'não informada'}
Observações: ${esc(s.tec)||'nenhuma'}</div><div class="c">Valor: ${R(s.valor)}
Recebido: <b class="g">${R(pago(s))}</b>
Pendente: <b class="r">${R(falta(s))}</b></div><button id="ed">Editar serviço</button><h2>Histórico de pagamentos</h2>${s.pagamentos.map((p,k)=>`<div class="c">${br(p.data)}, ${p.forma}: <b>${R(p.valor)}</b>
<button class="d rm" data-id="${k}">Remover pagamento</button></div>`).join('')||'<div class="c">Nenhum pagamento registrado.</div>'}
${falta(s)>0?`<h2>Novo pagamento</h2><form style="display:grid;gap:12px">${campo('valor','Valor (R$)','','inputmode="decimal" required')}${campo('data','Data',hoje(),'type="date" required')}${sel('forma','Forma',formas)}<button>Registrar pagamento</button></form>`:''}`);
$('#ed').onclick=()=>fServico(i);liga('.rm',async k=>{if(confirm('Remover este pagamento?')){await gravar(n=>n.servicos.find(x=>x.id===i).pagamentos.splice(+k,1));detalhe(i)}});
if($('form'))$('form').onsubmit=async e=>{e.preventDefault();const v=Object.fromEntries(new FormData(e.target)),valor=cents(v.valor);if(!(valor>0&&valor<=falta(s)))return alert('Informe um valor até '+R(falta(s)));if(!data(v.data))return alert('Informe uma data válida.');const b=e.submitter;b.disabled=true;try{await gravar(n=>n.servicos.find(x=>x.id===i).pagamentos.push({valor,data:v.data,forma:v.forma}));detalhe(i)}catch{b.disabled=false}}}
async function exportar(){try{const dia=hoje(),a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({app:'moss-control',versao:1,dados:{...D,backup:dia}})],{type:'application/json'}));a.download=`moss-backup-${dia}.json`;a.click();await gravar(n=>n.backup=dia);ir('Painel')}catch{}}
const txt=v=>typeof v=='string',cheio=v=>txt(v)&&v.trim()!=='',opc=v=>v===undefined||txt(v),num=v=>Number.isSafeInteger(v)&&v>=0,obj=v=>v!==null&&typeof v=='object';
const data=v=>{if(!txt(v)||!/^\d{4}-\d\d-\d\d$/.test(v))return false;const d=new Date(v+'T00:00:00Z');return !isNaN(d)&&d.toISOString().startsWith(v)};
function problema(d){if(!obj(d)||!Array.isArray(d.clientes)||!Array.isArray(d.servicos))return 'estrutura incorreta';
if(d.backup!=null&&!data(d.backup))return 'data do backup inválida';
const ids=new Set(),novoId=v=>txt(v)&&/^[a-z0-9]+$/i.test(v)&&!ids.has(v)&&!!ids.add(v),clientes=new Set();
for(const[k,c]of d.clientes.entries()){if(!obj(c)||!novoId(c.id)||!cheio(c.nome)||!cheio(c.tel)||![c.local,c.obs].every(opc))return `cliente ${k+1} com campo obrigatório vazio, inválido ou repetido`;clientes.add(c.id)}
for(const[k,s]of d.servicos.entries()){const e=m=>`serviço ${k+1}: ${m}`;
if(!obj(s)||!novoId(s.id)||!cheio(s.tipo)||!num(s.valor)||!['Agendado','Em andamento','Concluído'].includes(s.status)||![s.modelo,s.serie,s.tec].every(opc))return e('campo obrigatório vazio ou inválido');
if(!clientes.has(s.cliente))return e('cliente não existe');if(!data(s.data))return e('data inválida');
if(!Array.isArray(s.pagamentos)||!s.pagamentos.every(p=>obj(p)&&num(p.valor)&&p.valor>0&&data(p.data)&&formas.some(f=>f[0]===p.forma)))return e('pagamento inválido');
if(pago(s)>s.valor)return e('pagamentos maiores que o valor cobrado')}
return ''}
async function importar(f){if(!f)return;let d,erro;try{const j=JSON.parse(await f.text());if(j?.app!=='moss-control'||j.versao!==1)erro='não é um backup do Moss Control';else erro=problema(d=j.dados)}catch{erro='não foi possível ler o arquivo'}
if(erro)alert(`Backup recusado: ${erro}. Nada foi alterado.`);else if(confirm(`Substituir TODOS os dados atuais pelo backup (${d.clientes.length} clientes, ${d.servicos.length} serviços)?`)){try{await gravar(n=>Object.assign(n,{clientes:d.clientes,servicos:d.servicos,backup:d.backup??null}));alert('Backup restaurado.')}catch{}}ir('Painel')}
const o=indexedDB.open('moss-control',1);o.onupgradeneeded=()=>o.result.createObjectStore('d');
o.onerror=()=>$('#m').textContent='Não foi possível abrir os dados. Não use o modo anônimo.';
o.onsuccess=()=>{db=o.result;const g=db.transaction('d').objectStore('d').get('d');g.onsuccess=()=>{if(g.result)D=g.result;ir('Painel')};g.onerror=()=>$('#m').textContent='Não foi possível ler os dados. Não apague nada; feche e abra o app.'};
navigator.storage?.persist?.();if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>r.update()).catch(()=>{});
addEventListener('unhandledrejection',e=>{if(e.reason?.message==='gravação')e.preventDefault()});
