const params = new URLSearchParams(location.search);
const pt = params.get('lang') !== 'en';
const t = (en, br) => pt ? br : en;
const root = 'https://arthurberquo.github.io/';
const home = document.querySelector('#home-' + t('en','pt')).content.cloneNode(true);
const mount = document.querySelector('#portfolio');
const modes = ['ac','a','b','c'];
const selector = document.querySelector('#directions');
document.documentElement.lang = t('en','pt-BR');

const flow = [...home.querySelectorAll('.flow button')];
const link = (path) => root + t('', 'pt/') + path;
home.querySelectorAll('a').forEach(a => {
  const href = a.getAttribute('href');
  if (!href.startsWith('#') && !href.startsWith('https:') && !href.startsWith('mailto:')) {
    a.href = new URL(href,link('')).href;
  }
});
home.querySelectorAll('img').forEach(img => img.src = new URL(img.getAttribute('src'),link('')).href);
home.querySelector('.brand').href = '#portfolio';
const language = home.querySelector('.language');
language.href = '?lang=' + t('pt','en');
const hero = home.querySelector('.hero');
const intro = hero.firstElementChild;
const bio = intro.querySelector('p');
const role = intro.querySelector('small');
const title = intro.querySelector('h1');
const panel = hero.lastElementChild;
const originalRole = role.textContent;
const originalBio = bio.textContent;

const work = home.querySelector('.work');
const decisions = home.querySelector('#decisions');
const actions = intro.querySelector('.links');
const linkedin = home.querySelector('footer a[href*="linkedin"]').cloneNode(true);
actions.append(linkedin);
mount.append(home);

function deck() {
  const planes = flow.map((step,i) => {
    const paths = [
      '<path d="M-98 0h54l40 -24h85M-85 24h59l39-24h81M-38 46l36-21h58" fill="none" stroke-width="4"/>' +
      [[-98,0],[81,-24],[-85,24],[94,0],[-38,46],[56,25]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="6"/>`).join(''),
      Array.from({length:5},(_,j)=>`<path d="M${-90+j*21} ${j*10}l94 -46" stroke-width="10"/>`).join(''),
      [26,47,68].map((h,j)=>`<path d="M${-60+j*40} ${30-j*19}l24 12v-${h}l-24 -12z" />`).join('')
    ];
    return `<g transform="translate(217 ${132+i*94})" data-plane="${i}">
      <path class="rim" d="M-174 0v14L0 99l174-85V0L0 85Z"/>
      <path class="tile" d="M-174 0L0-85 174 0 0 85Z"/>
      <path d="M114-29h97" fill="none" stroke-dasharray="4 4"/>
      <text x="218" y="-23" stroke="none" font-size="17">0${i+1}</text>
      <g class="mark">${paths[i]}</g>
    </g>`;
  }).reverse().join('');
  return `<svg class="layers" viewBox="0 0 488 430" aria-hidden="true">
    <defs><pattern id="dots" width="17" height="17" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="currentColor" opacity=".18"/></pattern></defs>
    <rect width="100%" height="100%" fill="url(#dots)"/>
    <path d="M43 132v188M391 132v188M217 47v355" stroke="currentColor" opacity=".45" stroke-dasharray="4 6"/>
    ${planes}</svg>`;
}

function showArchitecture() {
  panel.className = 'blueprint';
  panel.innerHTML = '<small>'+t('Medicine prices · Data pipeline','Medicamentos · Fluxo de dados')+'</small>' + deck() + `<div class="stages"></div><output aria-live="polite"></output><a href="${link('precos-medicamentos-brasil.html')}">${t('Explore the study','Ver estudo')} ↗</a>`;
  const buttons = panel.querySelector('.stages');
  const steps = flow.map((step,i) => {
    const btn = document.createElement('button');
    btn.textContent = step.querySelector('span').textContent;
    btn.onclick = () => {
      steps.forEach((el,j) => el.setAttribute('aria-pressed',String(i===j)));
      panel.querySelectorAll('[data-plane]').forEach(g=>g.classList.toggle('selected',Number(g.dataset.plane)===i));
      panel.querySelector('output').textContent = step.querySelector('strong').textContent + ' · ' + step.dataset.value;
    };
    buttons.append(btn);
    return btn;
  });
  steps[0].click();
}

const tests = [
  ['retrieval', 'grounded-docs-rag', 'Recall@5', [['BM25','79%'],['Vector','69%'],['Hybrid','83%']], t('52 questions. Hybrid search had the highest recall.','52 perguntas. A busca híbrida teve o maior recall.')],
  ['recovery','incident-agent',t('Correct recoveries','Recuperações corretas'),[['Checkpoint','25 / 29'],['Checkpoint + ledger','29 / 29']],t('The action ledger prevented four duplicate tickets.','O registro de ações evitou quatro chamados duplicados.')],
  ['cache','semantic-cache',t('Error rate','Taxa de erro'),[['Threshold 0.90','4.1%'],['Threshold 0.94','1.0%']],t('Fewer errors, but fewer calls avoided (32.7% vs 56.8%).','Menos erros, com menos chamadas evitadas (32,7% contra 56,8%).')]
];
function terminal() {
  panel.className='terminal';
  panel.innerHTML=`<div class="term-title">● ● ● &nbsp; /arthur/evals</div><div class="stages"></div><output aria-live="polite"></output>`;
  const tabs = tests.map(([name,slug,metric,rows,detail],i)=>{
    const btn=document.createElement('button');
    btn.textContent=name;
    btn.onclick=()=>{
      tabs.forEach((tab,j)=>tab.setAttribute('aria-pressed',String(i===j)));
      panel.querySelector('output').innerHTML=`<code>$ ${name} --report</code><small>${metric}</small>${rows.map(([k,v])=>`<div>${k}<b>${v}</b></div>`).join('')}<p>${detail}</p><a href="${link(slug+'.html')}">${t('Inspect results','Ver resultados')} ↗</a>`;
    };
    panel.querySelector('.stages').append(btn);
    return btn;
  });
  tabs[0].click();
}

function display(mode) {
  document.body.dataset.mode=mode;
  for(const btn of selector.querySelectorAll('button')) btn.setAttribute('aria-pressed',String(btn.value===mode));
  language.href='?lang='+t('pt','en')+'&mode='+mode;
  const editorial = mode==='c'||mode==='ac';
  const dev = mode==='b';
  title.innerHTML=dev?'Arthur<span>_</span><br>Berquó': 'Arthur <br>Berquó<span>.</span>';
  role.textContent=dev?'~/arthur-berquo':originalRole;
  bio.textContent=editorial?t('I build data platforms at Aule Data and test when AI is worth the extra complexity.','Construo plataformas de dados na Aule Data e testo quando vale a pena usar IA.'):originalBio;
  actions.querySelector('.primary').href = dev?'#projects':'#data';
  decisions.hidden=mode==='c';
  if(dev) terminal();
  else if(mode==='c'){
    panel.className='editorial';
    panel.innerHTML=decisions.innerHTML;
    panel.querySelector('small').textContent=t('Engineering decision','Decisão de engenharia');
  } else showArchitecture();
  const data = mount.querySelector('#data');
  const ai = mount.querySelector('#projects');
  if(dev) data.before(ai);
  else ai.before(data);
  [dev?ai:data,dev?data:ai].forEach((section,i)=>{
    const label=section.querySelector('small');
    label.textContent=label.textContent.replace(/^0[12]/,'0'+(i+1));
  });
  work.querySelector('small').textContent=work.querySelector('small').textContent.replace(/^0[34]/,mode==='c'?'03':'04');
  const href=new URL(location.href);
  href.searchParams.set('mode',mode);
  history.replaceState(null,'',href);
}
selector.querySelectorAll('button').forEach(btn=>btn.onclick=()=>{
  display(btn.value);
  window.scrollTo({top:0,behavior:'instant'});
});
display(modes.includes(params.get('mode'))?params.get('mode'):'ac');
