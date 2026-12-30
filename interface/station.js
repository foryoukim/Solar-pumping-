/* UI du jardin. La page reçoit les résultats de calculs.py via Streamlit. */
const $ = (s) => document.querySelector(s);
const mois =
  "Janvier Février Mars Avril Mai Juin Juillet Août Septembre Octobre Novembre Décembre".split(
    " ",
  );
const pages = ["Vue générale", "Solaire", "Hydraulique", "Paramètres"];
const titres = [
  "Tableau de pompage",
  "Ressource solaire",
  "Bilan hydraulique",
  "Paramètres du projet",
];
const fmt = (x, n = 2) =>
  Number(x).toLocaleString("fr-FR", {
    minimumFractionDigits: n,
    maximumFractionDigits: n,
  });
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const send = (type, payload = {}) =>
  window.parent.postMessage(
    { isStreamlitMessage: true, type: "streamlit:" + type, ...payload },
    "*",
  );
let data,
  page = 0,
  cleanup = () => {},
  lastHeight = 0,
  dailyEnergy = false;
function stored(k, v) {
  try {
    if (v === undefined) return localStorage.getItem("pompage." + k);
    localStorage.setItem("pompage." + k, v);
  } catch {}
}
function theme(light) {
  document.body.classList.toggle("light", light);
  $("#theme").setAttribute("aria-pressed", String(light));
  $("#theme").title = light
    ? "Activer le thème sombre"
    : "Activer le thème clair";
}
theme(stored("theme") === "clair");
$("#theme").onclick = () => {
  let light = !document.body.classList.contains("light");
  theme(light);
  stored("theme", light ? "clair" : "sombre");
};
$("#full").onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    send("setFrameHeight", { height: Math.ceil(document.body.scrollHeight) });
  }
};
function resize() {
  const h = Math.ceil(document.body.getBoundingClientRect().height) + 4;
  if (h !== lastHeight) {
    lastHeight = h;
    send("setFrameHeight", { height: h });
  }
}
new ResizeObserver(resize).observe(document.body);
function change(params) {
  send("setComponentValue", { value: params, dataType: "json" });
}
$("#month").onchange = (e) => change({ ...data.params, mois: +e.target.value });
$("#source").onchange = (e) =>
  change({ ...data.params, source: e.target.value });
pages.forEach((name, i) => {
  const b = document.createElement("button");
  b.textContent = name;
  b.onclick = () => {
    page = i;
    render();
  };
  $("nav").append(b);
});
const card = (title, sub, body, cls = "") =>
  `<article class="card ${cls}"><h2>${title}</h2>${sub ? `<p class="subtitle">${sub}</p>` : ""}${body}</article>`;
const metrics = (items) =>
  '<div class="grid-4">' +
  items
    .map(
      ([name, v, unit, sub]) =>
        `<article class="card metric"><h3>${name}</h3><div class="value">${v} <span class="unit">${unit}</span></div><p class="subtitle">${sub}</p></article>`,
    )
    .join("") +
  "</div>";
const table = (headers, rows) =>
  `<table><thead><tr>${headers.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map((row) => "<tr>" + row.map((v) => `<td>${v}</td>`).join("") + "</tr>").join("")}</tbody></table>`;
function monthlyBars() {
  const { months, params: p } = data,
    max = Math.max(...months.filter(Number.isFinite), 1) * 1.08;
  return card(
    "Ensoleillement mensuel",
    `NASA POWER · ${p.annee} · plan horizontal`,
    `<div class="bars">${months.map((v, i) => `<button class="bar-col ${p.mois === i + 1 ? "chosen" : ""}" data-month="${i + 1}" title="${mois[i]} : ${v == null ? "indisponible" : fmt(v, 4) + " h/j"}" aria-label="Sélectionner ${mois[i]}"><span class="bar" style="height:${v == null ? 0 : (100 * v) / max}%"></span></button>`).join("")}</div><div class="months">${mois.map((m) => `<span>${m.slice(0, 1)}</span>`).join("")}</div><p class="tip"></p><details><summary>Consulter les valeurs mensuelles</summary>${table(
      ["Mois", "Soleil équivalent (h/j)"],
      months.map((v, i) => [mois[i], v == null ? "Indisponible" : fmt(v, 4)]),
    )}</details>`,
  );
}
function gauge() {
  const { results: r, params: p } = data,
    ratio =
      p.puissance_panneaux_wc > 0
        ? r.puissance_pv_min_wc / p.puissance_panneaux_wc
        : Infinity;
  return card(
    "Minimum photovoltaïque",
    "Puissance crête requise au bilan énergétique",
    `<div class="ringbox"><svg viewBox="0 0 124 124" aria-hidden="true"><circle cx="62" cy="62" r="53" fill="none" stroke="var(--soft)" stroke-width="9"/><circle class="arc" cx="62" cy="62" r="53" fill="none" stroke="var(--accent)" stroke-width="9" stroke-linecap="round" pathLength="100" stroke-dasharray="${100 * Math.min(1, ratio)} 100"/></svg><div class="ringtext"><strong data-count="${r.puissance_pv_min_wc}" data-dec="4">${fmt(r.puissance_pv_min_wc, 4)}</strong><small>Wc minimum</small></div></div><p class="status">${fmt(p.puissance_panneaux_wc, 0)} Wc prévus · écart ${fmt(p.puissance_panneaux_wc - r.puissance_pv_min_wc)} Wc</p>`,
  );
}
function flow() {
  const p = data.params;
  const nodes = [
    ["Panneaux", fmt(p.puissance_panneaux_wc, 0) + " Wc"],
    ["Pompe", fmt(data.results.puissance_electrique_pompe_w, 1) + " W"],
    ["Réservoir", fmt(p.volume_reservoir_m3, 1) + " m³"],
    ["Jardin", fmt(p.volume_journalier_l, 0) + " L/j"],
  ];
  return card(
    "Circuit au fil du soleil",
    "Électricité en courant continu, puis stockage et distribution de l’eau",
    `<svg class="flow" viewBox="0 0 650 90" role="img" aria-label="Panneaux, pompe, réservoir et jardin">${nodes
      .map(([n, v], i) => {
        let x = 68 + i * 172;
        return `<text x="${x}" y="18" text-anchor="middle">${n}</text>${i < 3 ? `<path d="M${x + 6} 41h160" stroke-width="4" opacity=".45"/><circle class="droplet" cx="${x + 6}" cy="41" r="3"/>` : ""}<circle cx="${x}" cy="41" r="6"/><text x="${x}" y="68" text-anchor="middle">${v}</text>`;
      })
      .join("")}</svg>`,
  );
}
function overview() {
  const r = data.results;
  return (
    `<div class="row-a">${gauge()}${monthlyBars()}</div>` +
    metrics([
      ["Hauteur totale", fmt(r.hauteur_totale_m), "m", "Hauteur manométrique"],
      [
        "Durée de pompage",
        fmt(r.temps_pompage_h_j),
        "h/j",
        "Au besoin de pointe",
      ],
      [
        "Énergie quotidienne",
        fmt(r.energie_journaliere_wh),
        "Wh/j",
        "Consommation de la pompe",
      ],
      [
        "Rendement pompe",
        fmt(r.rendement_pompe_pct),
        "%",
        "Hydraulique / électrique",
      ],
    ]) +
    flow()
  );
}
function solar() {
  const p = data.params,
    r = data.results;
  return (
    `<div class="row-a">${card("Site de calcul", `Latitude ${fmt(p.latitude)}° · longitude ${fmt(p.longitude)}°`, '<svg class="globe" role="img" aria-label="Globe terrestre rotatif"></svg><button id="recenter">Recentrer sur le site</button>')}${monthlyBars()}</div>` +
    metrics([
      [
        "Soleil utilisé",
        fmt(data.sun, 4),
        "h/j",
        mois[p.mois - 1] + " " + p.annee,
      ],
      [
        "Rendement solaire",
        fmt(p.rendement_systeme_solaire * 100, 0),
        "%",
        "Facteur global",
      ],
      ["Minimum PV", fmt(r.puissance_pv_min_wc, 4), "Wc", "Bilan énergétique"],
      [
        "Champ prévu",
        fmt(p.puissance_panneaux_wc, 0),
        "Wc",
        "Puissance installée prévue",
      ],
    ]) +
    card(
      "Évolution mensuelle",
      "Soleil équivalent journalier (h/j). Les interruptions indiquent une donnée manquante.",
      '<svg class="curve" viewBox="0 0 800 160" role="img" aria-label="Courbe mensuelle de la ressource solaire"></svg><a id="nasa-link" target="_blank" rel="noopener">Consulter la série NASA POWER ↗</a>',
    )
  );
}
function energyFlow() {
  const r = data.results,
    factor = dailyEnergy ? r.temps_pompage_h_j : 1,
    unit = dailyEnergy ? "Wh/j" : "W";
  const electric = r.puissance_electrique_pompe_w,
    useful = r.puissance_hydraulique_w,
    loss = electric - useful;
  const fraction = Math.min(1, useful / electric);
  const branches = [
    [useful, 41, fraction, "var(--water)", "Hydraulique"],
    [loss, 106, 1 - fraction, "var(--accent)", "Pertes"],
  ];
  const paths = branches
    .map(([value, y, share, color, name], i) => {
      const start = 70 + (i === 0 ? -(1 - fraction) : fraction) * 22;
      return `<path class="energy-path" d="M152 ${start} C260 ${start},320 ${y},412 ${y}" fill="none" stroke="${color}" stroke-width="${Math.max(1, share * 44)}" opacity=".8"/><text x="432" y="${y - 4}">${name}</text><text x="432" y="${y + 17}">${fmt(value * factor)} ${unit}</text>`;
    })
    .join("");
  const chart =
    loss < 0
      ? '<p class="bad">Les entrées donnent une puissance hydraulique supérieure à la puissance électrique. Vérifier le débit, la hauteur et la puissance.</p>'
      : `<svg class="energy" viewBox="0 0 600 140" role="img" aria-label="Répartition de la puissance ou de l’énergie entre eau et pertes"><text x="4" y="63">Électrique</text><text x="4" y="86">${fmt(electric * factor)} ${unit}</text>${paths}</svg>`;
  return card(
    "Bilan de la pompe",
    "Énergie transmise à l’eau et pertes de conversion.",
    `<label>Afficher <select id="energy-unit"><option value="w">Puissance (W)</option><option value="wh" ${dailyEnergy ? "selected" : ""}>Énergie par jour (Wh/j)</option></select></label>${chart}`,
  );
}
function hydraulic() {
  const p = data.params,
    r = data.results,
    need = (2 * p.volume_journalier_l) / 1000;
  return (
    metrics([
      [
        "Débit pompe",
        fmt(p.debit_pompe_m3_h, 3),
        "m³/h",
        "Débit en fonctionnement",
      ],
      [
        "Débit forage",
        fmt(p.debit_forage_m3_h, 3),
        "m³/h",
        "Débit soutenable saisi",
      ],
      ["HMT", fmt(r.hauteur_totale_m), "m", "Relevage + pertes"],
      [
        "Puissance hydraulique",
        fmt(r.puissance_hydraulique_w),
        "W",
        "Puissance transmise à l’eau",
      ],
    ]) +
    `<div class="grid-2 even">${card("Stockage pour deux jours", "Comparaison au besoin journalier de pointe", `<div class="big">${fmt(p.volume_reservoir_m3, 1)} <span class="unit">m³ prévus</span></div><div class="waterline"><i style="width:${need ? Math.min(100, (100 * p.volume_reservoir_m3) / need) : 100}%"></i></div><p>${fmt(need, 3)} m³ utiles requis · écart ${fmt(p.volume_reservoir_m3 - need, 3)} m³</p>`)}${card(
      "Hauteur manométrique",
      "Composantes du refoulement",
      table(
        ["Composante", "Hauteur"],
        [
          ["Niveau dynamique", fmt(p.niveau_dynamique_m) + " m"],
          ["Arrivée du réservoir", fmt(p.hauteur_arrivee_m) + " m"],
          ["Pertes de charge", fmt(p.pertes_tuyau_m) + " m"],
        ],
      ),
    )}</div>` +
    energyFlow() +
    flow()
  );
}
const groups = [
  [
    "Site",
    [
      ["latitude", "Latitude (°)", -90, 90],
      ["longitude", "Longitude (°)", -180, 180],
      ["annee", "Année NASA", 1984, 2100, 1],
    ],
  ],
  [
    "Eau et forage",
    [
      ["volume_journalier_l", "Besoin de pointe (L/j)", 0],
      ["debit_forage_m3_h", "Débit soutenable (m³/h)", 0.000001],
      ["debit_pompe_m3_h", "Débit de pompe (m³/h)", 0.000001],
      ["volume_reservoir_m3", "Réservoir (m³)", 0],
    ],
  ],
  [
    "Conduite et relevage",
    [
      ["niveau_dynamique_m", "Niveau dynamique (m)", 0],
      ["hauteur_arrivee_m", "Hauteur d’arrivée (m)", 0],
      ["pertes_tuyau_m", "Pertes de charge (m)", 0],
      ["longueur_tuyau_m", "Longueur de conduite (m)", 0.000001],
      ["diametre_interieur_mm", "Diamètre intérieur (mm)", 0.000001],
    ],
  ],
  [
    "Pompe et photovoltaïque",
    [
      ["tension", "Tension (V)", 0.000001],
      ["courant", "Courant (A)", 0.000001],
      ["puissance_panneaux_wc", "Champ prévu (Wc)", 0],
      ["rendement_systeme_solaire", "Rendement global solaire", 0.0001, 1],
      ["ensoleillement_h_j", "Soleil de référence / secours (h/j)", 0.000001],
    ],
  ],
];
function settings() {
  return card(
    "Données de dimensionnement",
    "Les changements sont appliqués aux quatre vues.",
    `<form>${groups.map(([group, fields]) => `<fieldset><legend>${group}</legend><div class="form-grid">${fields.map(([k, label, min, max, step]) => `<label class="field">${label}<input required name="${k}" type="number" min="${min}" ${max != null ? `max="${max}"` : ""} step="${step || "any"}" value="${data.params[k]}"></label>`).join("")}</div></fieldset>`).join("")}<p class="subtitle">La HMT utilise les pertes de charge saisies. Réviser cette valeur si le diamètre ou la longueur change.</p><div class="form-actions"><button class="apply">Appliquer les paramètres</button><button type="button" id="restore">Valeurs du projet</button></div></form>`,
  );
}
let world;
function globe() {
  const svg = d3.select(".globe").attr("viewBox", "0 0 300 255"),
    p = data.params;
  const projection = d3
    .geoOrthographic()
    .translate([150, 128])
    .scale(115)
    .rotate([-p.longitude, -p.latitude]);
  const path = d3.geoPath(projection),
    marker = { type: "Point", coordinates: [p.longitude, p.latitude] };
  svg
    .append("circle")
    .attr("cx", 150)
    .attr("cy", 128)
    .attr("r", 115)
    .attr("fill", "var(--soft)");
  const land = svg
    .append("path")
    .attr("fill", "var(--water)")
    .attr("opacity", 0.72);
  const grid = svg
    .append("path")
    .datum(d3.geoGraticule10())
    .attr("fill", "none")
    .attr("stroke", "var(--muted)")
    .attr("stroke-width", 0.5)
    .attr("opacity", 0.55);
  const dot = svg
    .append("path")
    .datum(marker)
    .attr("fill", "var(--accent)")
    .attr("stroke", "var(--bg)")
    .attr("stroke-width", 2);
  function draw() {
    land.attr("d", path);
    grid.attr("d", path);
    dot.attr("d", path.pointRadius(5));
  }
  draw();
  world ||= fetch("vendor/land.json")
    .then((r) => r.json())
    .then((w) => topojson.feature(w, w.objects.land))
    .catch(() => {
      world = null;
      return null;
    });
  world.then((w) => {
    if (w) {
      land.datum(w);
      draw();
    }
  });
  svg.call(
    d3.drag().on("drag", (e) => {
      const [x, y] = projection.rotate();
      projection.rotate([
        x + e.dx * 0.6,
        Math.max(-90, Math.min(90, y - e.dy * 0.6)),
      ]);
      draw();
    }),
  );
  $("#recenter").onclick = () => {
    projection.rotate([-p.longitude, -p.latitude]);
    draw();
  };
}
function lineChart() {
  const svg = d3.select(".curve"),
    values = data.months;
  const x = d3.scaleLinear().domain([0, 11]).range([40, 776]),
    y = d3
      .scaleLinear()
      .domain([0, Math.max(1, ...values.filter(Number.isFinite))])
      .nice()
      .range([132, 15]);
  svg
    .append("g")
    .attr("transform", "translate(40,0)")
    .call(d3.axisLeft(y).ticks(3));
  svg
    .append("g")
    .attr("transform", "translate(0,132)")
    .call(
      d3
        .axisBottom(x)
        .tickValues([0, 3, 6, 9, 11])
        .tickFormat((i) => mois[i].slice(0, 3)),
    );
  const line = d3
    .line()
    .defined((v) => v !== null)
    .x((v, i) => x(i))
    .y(y)
    .curve(d3.curveMonotoneX);
  const path = svg
    .append("path")
    .attr("d", line(values))
    .attr("fill", "none")
    .attr("stroke", "var(--water)")
    .attr("stroke-width", 3)
    .node();
  const len = path.getTotalLength();
  if (!reduced.matches && len)
    gsap.fromTo(
      path,
      { strokeDasharray: len, strokeDashoffset: len },
      { strokeDashoffset: 0, duration: 0.8 },
    );
  values.forEach((v, i) => {
    if (v !== null)
      svg
        .append("circle")
        .attr("cx", x(i))
        .attr("cy", y(v))
        .attr("r", 4)
        .attr("fill", "var(--accent)")
        .append("title")
        .text(mois[i] + " · " + fmt(v, 4) + " h/j");
  });
  $("#nasa-link").href = data.url;
}
function render() {
  if (!data) return;
  cleanup();
  const p = data.params,
    r = data.results,
    host = $("#content");
  $("h1").textContent = titres[page];
  $("#site").textContent =
    `${p.latitude === 12.65 && p.longitude === -8 ? "Bamako · Mali" : "Site du projet"} / ${mois[p.mois - 1]} ${p.annee}`;
  document.querySelectorAll("nav button").forEach((b, i) => {
    b.classList.toggle("active", i === page);
    b.setAttribute("aria-current", i === page ? "page" : "false");
  });
  $("#month").innerHTML = mois
    .map((m, i) => `<option value="${i + 1}">${m} ${p.annee}</option>`)
    .join("");
  $("#month").value = p.mois;
  $("#source").value = p.source;
  const alert = $("#alert");
  alert.replaceChildren();
  function notice(text, cls) {
    const el = document.createElement("p");
    el.className = cls;
    el.textContent = text;
    alert.append(el);
  }
  if (!r.debit_compatible_forage)
    notice(
      `Débit de la pompe supérieur au débit soutenable : ${fmt(p.debit_pompe_m3_h, 3)} > ${fmt(p.debit_forage_m3_h, 3)} m³/h.`,
      "bad",
    );
  if (data.months[p.mois - 1] == null)
    notice(
      `NASA POWER indisponible pour ce mois. Valeur de référence utilisée : ${fmt(data.sun, 4)} h/j.`,
      "notice",
    );
  host.innerHTML =
    '<div class="toolbar"><div class="controls"></div></div><div class="stack">' +
    [overview, solar, hydraulic, settings][page]() +
    "</div>";
  const detach =
    page === 3
      ? () => {}
      : mountGlassCardLayout(host, String(page), "pompage.cartes.v1");
  function defaultTip() {
    return (
      mois[p.mois - 1] +
      " · " +
      (data.months[p.mois - 1] == null
        ? "Indisponible"
        : fmt(data.months[p.mois - 1], 4) + " h/j")
    );
  }
  if ($(".tip")) $(".tip").textContent = defaultTip();
  document.querySelectorAll(".bar-col").forEach((b) => {
    b.onclick = () => change({ ...p, mois: +b.dataset.month });
    b.onfocus = b.onmouseenter = () => ($(".tip").textContent = b.title);
    b.onblur = b.onmouseleave = () => ($(".tip").textContent = defaultTip());
  });
  const ctx = gsap.context(() => {
    if (page === 1) {
      globe();
      lineChart();
    }
    if (page === 2)
      $("#energy-unit").onchange = (e) => {
        dailyEnergy = e.target.value === "wh";
        render();
      };
    if (!reduced.matches && matchMedia("(pointer:fine)").matches) {
      host.querySelectorAll(".metric").forEach((el) => {
        el.onpointermove = (e) => {
          if (e.buttons) return;
          const b = el.getBoundingClientRect();
          gsap.to(el, {
            rotationY: 4 * ((e.clientX - b.left) / b.width - 0.5),
            rotationX: -4 * ((e.clientY - b.top) / b.height - 0.5),
            transformPerspective: 650,
            duration: 0.22,
            overwrite: "auto",
          });
        };
        el.onpointerleave = () =>
          gsap.to(el, { rotationY: 0, rotationX: 0, duration: 0.3 });
      });
    }
    if (!reduced.matches) {
      gsap.from(".card", {
        y: 9,
        duration: 0.32,
        stagger: 0.035,
        clearProps: "transform",
      });
      gsap.from(".bar", {
        scaleY: 0,
        duration: 0.65,
        stagger: 0.025,
        ease: "power3.out",
      });
      gsap.from(".arc", { strokeDasharray: "0 100", duration: 0.8 });
      gsap.to(".droplet", { x: 152, repeat: -1, duration: 2.7, ease: "none" });
      document.querySelectorAll("[data-count]").forEach((el) => {
        const v = { n: 0 };
        gsap.to(v, {
          n: +el.dataset.count,
          duration: 0.65,
          onUpdate: () => (el.textContent = fmt(v.n, +el.dataset.dec)),
        });
      });
    }
  }, host);
  cleanup = () => {
    ctx.revert();
    detach();
  };
  if (page === 3) {
    const form = $("form");
    form.onsubmit = (e) => {
      e.preventDefault();
      const n = { ...p };
      for (const [k, v] of new FormData(form)) n[k] = Number(v);
      change(n);
    };
    $("#restore").onclick = () => {
      for (const input of form.elements)
        if (input.name) input.value = data.defaults[input.name];
    };
  }
  requestAnimationFrame(resize);
}
window.addEventListener("message", (e) => {
  if (e.source !== parent || e.data?.type !== "streamlit:render") return;
  data = e.data.args;
  render();
});
send("componentReady", { apiVersion: 1 });
