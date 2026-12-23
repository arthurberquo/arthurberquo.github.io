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

for (const demo of document.querySelectorAll('.demo')) {
  const buttons = demo.querySelectorAll('button');
  const output = demo.querySelector('output');
  function select(button) {
    for (const item of buttons) item.setAttribute('aria-pressed', String(item === button));
    output.textContent = button.dataset.value;
    chart(demo, button.dataset.value);
  }
  for (const button of buttons) button.addEventListener('click', () => select(button));
  select(buttons[0]);
}
