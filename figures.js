"use strict";

const HOURS = 24, DAYS = 366, NO_DATA = 255;
const SVG = "http://www.w3.org/2000/svg";
const byId = (id) => document.getElementById(id);

// Carbon intensity from dirty (night) to clean (full sun), as grams and color.
const RAMP = [[480, [11, 27, 63]], [340, [31, 76, 143]], [235, [111, 168, 208]], [150, [255, 201, 51]], [60, [255, 233, 160]], [0, [255, 248, 222]]];

function colorOf(grams) {
  const value = Math.min(480, Math.max(0, grams));
  const to = RAMP.findIndex(([stop]) => stop <= value);
  if (to <= 0) return RAMP[0][1];
  const [high, a] = RAMP[to - 1], [low, b] = RAMP[to];
  const share = (high - value) / (high - low);
  return a.map((channel, i) => Math.round(channel + (b[i] - channel) * share));
}

function element(parent, name, attributes, text) {
  const node = document.createElementNS(SVG, name);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  if (text !== undefined) node.textContent = text;
  parent.append(node);
  return node;
}

// Draw again whenever the width changes, so that text keeps its real size.
function responsive(id, draw) {
  const box = byId(id);
  let last = 0;
  new ResizeObserver(([entry]) => {
    const width = Math.round(entry.contentRect.width);
    if (width && width !== last) draw(box, (last = width));
  }).observe(box);
}

function surface(box, width, height) {
  box.replaceChildren();
  return element(box, "svg", { viewBox: `0 0 ${width} ${height}`, height, "aria-hidden": "true" });
}

function drawYear(cells, regions) {
  const canvas = byId("hours"), label = byId("hour"), buttons = byId("regions");
  const context = canvas.getContext("2d");
  let current = 0;

  function show(index) {
    current = index;
    const image = context.createImageData(DAYS, HOURS);
    for (let day = 0; day < DAYS; day++) {
      for (let hour = 0; hour < HOURS; hour++) {
        const value = cells[(index * DAYS + day) * HOURS + hour];
        const color = value === NO_DATA ? [90, 98, 115] : colorOf(value * 2);
        image.data.set([...color, 255], (hour * DAYS + day) * 4);
      }
    }
    context.putImageData(image, 0, 0);
    [...buttons.children].forEach((b, i) => b.setAttribute("aria-pressed", String(i === index)));
  }

  regions.forEach((region, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = region.name;
    button.addEventListener("click", () => {
      show(index);
      const intro = `Every hour of 2024 on the power grid of ${region.name}, from my study of the `;
      const link = Object.assign(document.createElement("a"), { href: "#clean-hour", textContent: "cleanest hour to use electricity" });
      const end = index === 0 ? ". The bright band is the sun." : `. The average is ${region.mean} g of CO₂ per kWh.`;
      byId("year-caption").replaceChildren(intro, link, end);
      canvas.setAttribute("aria-label", `Every hour of 2024 on the power grid of ${region.name}, colored by carbon intensity. The average is ${region.mean} grams of CO₂ per kilowatt-hour.`);
    });
    buttons.append(button);
  });

  canvas.addEventListener("pointermove", (event) => {
    const box = canvas.getBoundingClientRect();
    const x = event.clientX - box.left, y = event.clientY - box.top;
    const day = Math.min(DAYS - 1, Math.max(0, Math.floor((x / box.width) * DAYS)));
    const hour = Math.min(HOURS - 1, Math.max(0, Math.floor((y / box.height) * HOURS)));
    const value = cells[(current * DAYS + day) * HOURS + hour];
    const date = new Date(Date.UTC(2024, 0, day + 1)).toLocaleDateString("en", { day: "numeric", month: "long", timeZone: "UTC" });
    const strong = document.createElement("b");
    strong.textContent = value === NO_DATA ? "No data" : `${value * 2} g of CO₂ per kWh`;
    label.replaceChildren(strong, `${date}, ${hour % 12 || 12} ${hour < 12 ? "am" : "pm"}`);
    label.hidden = false;
    label.style.left = `${Math.min(Math.max(x + 14, 0), box.width - label.offsetWidth - 4)}px`;
    label.style.top = `${y > box.height / 2 ? y - label.offsetHeight - 12 : y + 16}px`;
  });
  canvas.addEventListener("pointerleave", () => { label.hidden = true; });
  show(0);
  document.documentElement.classList.add("ready");
}

// One character per task, in the order of de_bench/out/scores.md. 0 is a failed task.
const BENCH = [["Haiku 4.5", "11111111111"], ["Sonnet 5", "11111111111"], ["Opus 5", "11011111111"],
  ["Qwen3 8B, thinking", "11111011111"], ["Qwen3 8B", "11001111111"], ["Llama 3.1 8B", "11011111101"]];

function drawBench() {
  const grid = document.createElement("div");
  grid.className = "bench";
  const add = (className, text = "") => grid.append(Object.assign(document.createElement("span"), { className, textContent: text }));
  for (const [model, tasks] of BENCH) {
    add("model", model);
    for (const passed of tasks) add(passed === "1" ? "cell" : "cell fail");
    add("total", [...tasks].filter((t) => t === "1").length);
  }
  byId("bench").append(grid);
}

const REVIEW = [["Haiku, by Sonnet", 11, 10], ["Haiku, by Llama", 11, 9], ["Qwen, by Sonnet", 9, 8], ["Qwen, by Llama", 9, 5]];

function drawReview(box, width) {
  const height = 270, left = 76, right = width - 150;
  const svg = surface(box, width, height);
  const y = (passed) => 40 + ((11 - passed) / 6) * (height - 60);
  element(svg, "text", { x: 0, y: 14 }, "Before review");
  element(svg, "text", { x: right + 12, y: 14 }, "After");
  for (const start of [11, 9]) element(svg, "text", { x: 0, y: y(start) + 5, class: "strong" }, `${start} of 11`);
  for (const [pair, before, after] of REVIEW) {
    const worst = after === 5;
    const color = worst ? "var(--mark)" : "var(--day)";
    element(svg, "line", { x1: left, y1: y(before), x2: right, y2: y(after), stroke: color, "stroke-width": worst ? 5 : 3 });
    element(svg, "circle", { cx: left, cy: y(before), r: 6, fill: "#fff" });
    element(svg, "circle", { cx: right, cy: y(after), r: worst ? 8 : 6, fill: color });
    const label = element(svg, "text", { x: right + 16, y: y(after) + 5 });
    element(label, "tspan", { class: "strong" }, `${after}  `);
    element(label, "tspan", {}, pair);
  }
}

function drawMidwest(curves) {
  return (box, width) => {
    const height = Math.max(300, Math.min(420, width * 0.62)), left = 8, right = width - 8;
    const svg = surface(box, width, height);
    const x = (hour) => left + (hour / 23) * (right - left);
    const y = (grams) => 34 + ((450 - grams) / 62) * (height - 100);
    for (const [hour, name] of [[0, "midnight"], [6, "6 am"], [12, "noon"], [18, "6 pm"]]) {
      element(svg, "line", { x1: x(hour), x2: x(hour), y1: 20, y2: height - 26, stroke: "var(--night)", "stroke-opacity": 0.18 });
      element(svg, "text", { x: x(hour) + (hour ? 0 : -left), y: height - 6, "text-anchor": hour ? "middle" : "start" }, name);
    }
    const styles = { 2023: { stroke: "var(--night)", "stroke-width": 2.5, "stroke-dasharray": "2 6", "stroke-linecap": "round" }, 2025: { stroke: "var(--night)", "stroke-width": 6, "stroke-linejoin": "round" } };
    for (const [year, values] of Object.entries(curves)) {
      const path = values.map((grams, hour) => `${hour ? "L" : "M"}${x(hour).toFixed(1)} ${y(grams).toFixed(1)}`).join("");
      element(svg, "path", { d: path, fill: "none", ...styles[year] });
      const low = values.indexOf(Math.min(...values));
      element(svg, "circle", { cx: x(low), cy: y(values[low]), r: 9, fill: "var(--paper-dot, #fff)", stroke: "var(--night)", "stroke-width": 3.5 });
      const text = element(svg, "text", { x: x(low), y: y(values[low]) + 28, "text-anchor": "middle" });
      element(text, "tspan", { class: "strong" }, `${year}: ${low % 12} ${low < 12 ? "am" : "pm"}`);
      element(text, "tspan", { x: x(low), dy: 17 }, `${Math.round(values[low])} g per kWh`);
    }
  };
}

function drawPrices() {
  const grid = document.createElement("div");
  grid.className = "prices";
  for (let i = 0; i < 288; i++) grid.append(Object.assign(document.createElement("i"), { className: i < 204 ? "one" : "" }));
  byId("prices").append(grid);
}

function drawTowns(packed, deciles) {
  const bytes = Uint8Array.from(atob(packed), (c) => c.charCodeAt(0));
  return (box, width) => {
    const height = 330, bottom = height - 44, ratio = window.devicePixelRatio || 1;
    const x = (coverage) => 4 + coverage * (width - 8);
    const y = (share) => bottom - share * (bottom - 10); // share is the square root of rate / 2000
    const canvas = Object.assign(document.createElement("canvas"), { width: width * ratio, height: height * ratio });
    canvas.style.height = `${height}px`;
    const context = canvas.getContext("2d");
    context.scale(ratio, ratio);
    context.fillStyle = "rgba(31, 76, 143, .3)";
    for (let i = 0; i < bytes.length; i += 2) {
      context.beginPath();
      context.arc(x(bytes[i] / 255), y(bytes[i + 1] / 255), 1.7, 0, 7);
      context.fill();
    }
    const layers = Object.assign(document.createElement("div"), { className: "layers" });
    const svg = surface(layers, width, height);
    layers.prepend(canvas);
    box.replaceChildren(layers);
    const points = deciles.map(([coverage, rate]) => [x(coverage), y(Math.sqrt(rate / 2000))]);
    element(svg, "polyline", { points: points.map((p) => p.join()).join(" "), fill: "none", stroke: "var(--sky)", "stroke-width": 9, "stroke-linejoin": "round" });
    element(svg, "polyline", { points: points.map((p) => p.join()).join(" "), fill: "none", stroke: "var(--night)", "stroke-width": 4, "stroke-linejoin": "round" });
    const halo = { stroke: "var(--sky)", "stroke-width": 6, "paint-order": "stroke" };
    element(svg, "text", { x: points[1][0] + 14, y: points[1][1] - 6, class: "strong", ...halo }, "308 per 100,000 people");
    element(svg, "text", { x: width - 4, y: points[9][1] - 14, class: "strong", "text-anchor": "end", ...halo }, "34");
    element(svg, "text", { x: 0, y: height - 22 }, "No coverage");
    element(svg, "text", { x: width, y: height - 22, "text-anchor": "end" }, "Full coverage");
    element(svg, "text", { x: 0, y: height - 3 }, "Admission rate, square root scale, capped at 2,000");
  };
}

async function main() {
  drawBench();
  drawPrices();
  responsive("review", drawReview);
  const read = async (path) => {
    const response = await fetch(path);
    if (!response.ok) throw new Error(`${path}: ${response.status}`);
    return response;
  };
  const [figures, hours] = await Promise.all([read("data/figures.json").then((r) => r.json()), read("data/hours-2024.bin").then((r) => r.arrayBuffer())]);
  drawYear(new Uint8Array(hours), figures.regions);
  responsive("midwest", drawMidwest(figures.midwest));
  responsive("towns", drawTowns(figures.towns, figures.deciles));
}

main();
