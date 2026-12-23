const portuguese = document.documentElement.lang === 'pt-BR';

function chart(demo, value) {
  const bars = demo.querySelector('.bars');
  if (!bars) return;
  const energy = demo.dataset.chart === 'energy';
  const thirds = portuguese ? ['Menor', 'Intermediária', 'Maior'] : ['Low', 'Middle', 'High'];
  const scale = energy ? 420 : 400;
  bars.replaceChildren();
  value.split(' · ').forEach((entry, i) => {
    const [label, number] = energy ? entry.split(' ') : [thirds[i], entry];
    const row = document.createElement('div');
    const bar = document.createElement('i');
    bar.style.width = Number(number) / scale * 100 + '%';
    row.append(label + ' · ' + Number(number).toLocaleString(document.documentElement.lang), bar);
    bars.append(row);
  });
}

function pipelineDiagram() {
  const paths = [
      '<path d="M-98 0h54l40 -24h85M-85 24h59l39-24h81M-38 46l36-21h58" fill="none" stroke-width="4"/>' +
      [[-98,0],[81,-24],[-85,24],[94,0],[-38,46],[56,25]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="6"/>`).join(''),
      Array.from({length:5},(_,j)=>`<path d="M${-90+j*21} ${j*10}l94 -46" stroke-width="10"/>`).join(''),
      [26,47,68].map((h,j)=>`<path d="M${-60+j*40} ${30-j*19}l24 12v-${h}l-24 -12z" />`).join('')
  ];
  const planes = paths.map((path, i) => {
    return `<g transform="translate(217 ${132+i*94})" data-plane="${i}">
      <path class="rim" d="M-174 0v14L0 99l174-85V0L0 85Z"/>
      <path class="tile" d="M-174 0L0-85 174 0 0 85Z"/>
      <path d="M114-29h97" fill="none" stroke-dasharray="4 4"/>
      <text x="218" y="-23" stroke="none" font-size="17">0${i+1}</text>
      <g class="mark">${path}</g>
    </g>`;
  }).reverse().join('');
  return `<svg class="layers" viewBox="0 0 488 430" aria-hidden="true">
    <defs><pattern id="dots" width="17" height="17" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="currentColor" opacity=".18"/></pattern></defs>
    <rect width="100%" height="100%" fill="url(#dots)"/>
    <path d="M43 132v188M391 132v188M217 47v355" stroke="currentColor" opacity=".45" stroke-dasharray="4 6"/>
    ${planes}</svg>`;
}

for (const demo of document.querySelectorAll('.demo')) {
  const buttons = demo.querySelectorAll('button');
  const output = demo.querySelector('output');
  const flow = demo.querySelector('.flow');
  if (flow) flow.insertAdjacentHTML('beforebegin', pipelineDiagram());
  const planes = demo.querySelectorAll('[data-plane]');
  function select(button) {
    for (const item of buttons) item.setAttribute('aria-pressed', String(item === button));
    for (const plane of planes) {
      plane.classList.toggle('selected', buttons[plane.dataset.plane] === button);
    }
    output.textContent = button.dataset.value;
    chart(demo, button.dataset.value);
  }
  for (const button of buttons) button.addEventListener('click', () => select(button));
  select(buttons[0]);
}
