/* =============================================
   F1 ARCHIVE — SCRIPT.JS
   API: Jolpica (clon de Ergast)
   ============================================= */

const API = "https://api.jolpi.ca/ergast/f1";
let temporadaActual = "2025";
let calendarioCache = {}; // cache de carreras por temporada

// =============================================
// INIT
// =============================================
document.addEventListener("DOMContentLoaded", () => {
  const selector = document.getElementById("temporadaSelector");
  selector.value = temporadaActual;
  selector.addEventListener("change", () => {
    temporadaActual = selector.value;
    recargarSeccionActiva();
  });

  document.querySelectorAll(".nav-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".nav-btn").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      mostrarSeccion(btn.getAttribute("data-seccion"));
    });
  });

  document.getElementById("modo-toggle").addEventListener("click", () => {
    document.body.classList.toggle("light-mode");
    document.body.classList.toggle("dark-mode");
  });

  // Cargar sección inicial
  cargarCalendario();
});

// =============================================
// NAVEGACIÓN
// =============================================
function mostrarSeccion(id) {
  document.querySelectorAll(".seccion").forEach(s => s.classList.remove("activa"));
  const sec = document.getElementById(id);
  sec.classList.add("activa");

  // Cargar sección si está vacía
  const loaders = {
    calendario: cargarCalendario,
    resultados: cargarResultados,
    posiciones: cargarPosiciones,
    constructores: cargarConstructores,
    clasificacion: cargarClasificacion,
    pilotos: cargarPilotos,
    campeones: cargarCampeones,
    vueltas: cargarVueltasRapidas,
  };
  if (loaders[id]) loaders[id]();
}

function recargarSeccionActiva() {
  const activeBtn = document.querySelector(".nav-btn.active");
  if (activeBtn) mostrarSeccion(activeBtn.getAttribute("data-seccion"));
}

// =============================================
// HELPERS
// =============================================
function setLoading(divId, msg = "Cargando datos...") {
  document.getElementById(divId).innerHTML = `
    <div class="loading-state">
      <div class="loading-spinner"></div>
      <span class="loading-text">${msg}</span>
    </div>`;
}

function setError(divId, msg = "Error al cargar los datos. Intentá de nuevo.") {
  document.getElementById(divId).innerHTML = `
    <div class="error-state">
      <span style="font-size:2rem">⚠️</span>
      <span style="font-family:var(--mono);font-size:0.75rem;color:var(--text-muted)">${msg}</span>
    </div>`;
}

function sectionHeader(titulo, sub = "") {
  return `<div class="seccion-header">
    <h2 class="seccion-titulo">${titulo}</h2>
    ${sub ? `<span class="seccion-sub">${sub}</span>` : ""}
  </div>`;
}

function getFlag(nationality) {
  const flags = {
    British: "gb", Spanish: "es", German: "de", Dutch: "nl",
    Mexican: "mx", Monegasque: "mc", French: "fr", Australian: "au",
    Canadian: "ca", Finnish: "fi", Japanese: "jp", Chinese: "cn",
    Thai: "th", Brazilian: "br", Argentine: "ar", Italian: "it",
    American: "us", Danish: "dk", Swedish: "se", Russian: "ru",
    Polish: "pl", Hungarian: "hu", Czech: "cz", Azerbaijani: "az",
    "New Zealander": "nz", Belgian: "be", Austrian: "at",
  };
  const code = flags[nationality] || "xx";
  return `<img class="flag-img" src="https://flagcdn.com/h20/${code}.png" alt="${nationality}" title="${nationality}">`;
}

function fetchJSON(url) {
  return fetch(url).then(res => {
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  });
}

function formatDate(dateStr) {
  return new Date(dateStr + "T12:00:00").toLocaleDateString("es-AR", {
    weekday: "long", year: "numeric", month: "long", day: "numeric"
  });
}

function formatDateShort(dateStr) {
  const d = new Date(dateStr + "T12:00:00");
  return {
    day: d.getDate(),
    month: d.toLocaleDateString("es-AR", { month: "short" }).toUpperCase()
  };
}

// =============================================
// CALENDARIO
// =============================================
async function cargarCalendario() {
  const div = document.getElementById("calendario");
  setLoading("calendario", "Cargando calendario...");

  try {
    const data = await fetchJSON(`${API}/${temporadaActual}.json`);
    const races = data.MRData.RaceTable.Races;

    // Cachear para selectores
    calendarioCache[temporadaActual] = races;

    let html = sectionHeader("Calendario", `TEMPORADA ${temporadaActual} — ${races.length} GRANDES PREMIOS`);
    html += `<div class="calendar-grid">`;

    const hoy = new Date();

    races.forEach((race, i) => {
      const { day, month } = formatDateShort(race.date);
      const fechaRace = new Date(race.date + "T12:00:00");
      const pasado = fechaRace < hoy;
      const estado = pasado ? "✓" : "◦";

      html += `
        <div class="race-card" style="${pasado ? 'opacity:0.75' : ''}">
          <div class="race-date-badge">
            <div class="race-date-day">${day}</div>
            <div class="race-date-month">${month}</div>
          </div>
          <div class="race-round">RONDA ${i + 1} ${estado}</div>
          <div class="race-name">
            <a href="https://www.youtube.com/results?search_query=F1+${encodeURIComponent(race.raceName)}+${temporadaActual}" target="_blank">${race.raceName}</a>
          </div>
          <div class="race-meta">
            <span><span class="meta-label">CIRCUITO</span>${race.Circuit.circuitName}</span>
            <span><span class="meta-label">LUGAR</span>${race.Circuit.Location.locality}, ${race.Circuit.Location.country}</span>
            <span><span class="meta-label">FECHA</span>${formatDate(race.date)}</span>
          </div>
        </div>`;
    });

    html += `</div>`;
    div.innerHTML = html;
  } catch (e) {
    setError("calendario");
  }
}

// =============================================
// RESULTADOS — con selector de carrera
// =============================================
async function cargarResultados() {
  const div = document.getElementById("resultados");
  setLoading("resultados", "Cargando carreras...");

  try {
    // Asegurar calendarioCache
    if (!calendarioCache[temporadaActual]) {
      const data = await fetchJSON(`${API}/${temporadaActual}.json`);
      calendarioCache[temporadaActual] = data.MRData.RaceTable.Races;
    }

    const races = calendarioCache[temporadaActual];
    const hoy = new Date();
    const pasadas = races.filter(r => new Date(r.date + "T12:00:00") < hoy);

    let html = sectionHeader("Resultados", `TEMPORADA ${temporadaActual}`);

    if (pasadas.length === 0) {
      html += `<div class="empty-state"><span>No hay carreras finalizadas aún.</span></div>`;
      div.innerHTML = html;
      return;
    }

    // Selector de carrera
    html += `<div class="race-selector-wrap">
      <label>GRAN PREMIO</label>
      <select id="raceSelector">
        ${pasadas.map((r, i) => `<option value="${i + 1}">Ronda ${i + 1} — ${r.raceName}</option>`).join("")}
      </select>
    </div>`;
    html += `<div id="resultados-tabla"></div>`;

    div.innerHTML = html;

    const selector = document.getElementById("raceSelector");
    // Seleccionar última carrera por defecto
    selector.selectedIndex = pasadas.length - 1;
    selector.addEventListener("change", () => {
      cargarResultadosCarrera(parseInt(selector.value));
    });
    cargarResultadosCarrera(pasadas.length);

  } catch (e) {
    setError("resultados");
  }
}

async function cargarResultadosCarrera(round) {
  const tablDiv = document.getElementById("resultados-tabla");
  if (!tablDiv) return;
  tablDiv.innerHTML = `<div class="loading-state"><div class="loading-spinner"></div></div>`;

  try {
    const data = await fetchJSON(`${API}/${temporadaActual}/${round}/results.json`);
    const race = data.MRData.RaceTable.Races[0];

    if (!race || !race.Results) {
      tablDiv.innerHTML = `<div class="empty-state"><span>No hay resultados disponibles.</span></div>`;
      return;
    }

    let html = `
      <div class="race-result-header">
        <div class="race-result-title">${race.raceName}</div>
        <div class="race-result-meta">${race.Circuit.circuitName} · ${formatDate(race.date)}</div>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>POS</th>
              <th>PILOTO</th>
              <th>EQUIPO</th>
              <th>VUELTAS</th>
              <th>TIEMPO / ESTADO</th>
              <th>PTS</th>
            </tr>
          </thead>
          <tbody>
            ${race.Results.map(p => `
              <tr>
                <td class="pos-num">${p.position}</td>
                <td>
                  <div class="pilot-cell">
                    ${getFlag(p.Driver.nationality)}
                    <div class="pilot-name">
                      <span class="first-name">${p.Driver.givenName}</span>
                      <span class="last-name">${p.Driver.familyName}</span>
                    </div>
                  </div>
                </td>
                <td><span class="team-badge">${p.Constructor.name}</span></td>
                <td class="time-cell">${p.laps}</td>
                <td class="time-cell">${p.Time?.time || p.status}</td>
                <td class="points-cell">${p.points}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>`;

    tablDiv.innerHTML = html;
  } catch (e) {
    tablDiv.innerHTML = `<div class="error-state"><span>Error al cargar resultados.</span></div>`;
  }
}

// =============================================
// POSICIONES — PILOTOS
// =============================================
async function cargarPosiciones() {
  const div = document.getElementById("posiciones");
  setLoading("posiciones", "Cargando campeonato de pilotos...");

  try {
    const data = await fetchJSON(`${API}/${temporadaActual}/driverStandings.json`);
    const standings = data.MRData.StandingsTable.StandingsLists[0]?.DriverStandings;

    if (!standings || standings.length === 0) {
      div.innerHTML = sectionHeader("Pilotos", `CAMPEONATO ${temporadaActual}`) +
        `<div class="empty-state"><span>No hay posiciones disponibles aún.</span></div>`;
      return;
    }

    const maxPts = parseFloat(standings[0].points);

    let html = sectionHeader("Pilotos", `CAMPEONATO ${temporadaActual}`);
    html += `<div class="constructor-bar-wrap">
      ${standings.map(p => {
        const pct = maxPts > 0 ? (parseFloat(p.points) / maxPts * 100).toFixed(1) : 0;
        return `
        <div class="constructor-bar-item">
          <div class="constructor-pos">${p.position}</div>
          <div class="constructor-info">
            <div class="constructor-name">
              ${getFlag(p.Driver.nationality)}
              ${p.Driver.givenName} <strong>${p.Driver.familyName}</strong>
              <span style="font-family:var(--mono);font-size:0.7rem;color:var(--text-dim);margin-left:8px">${p.Constructors[0].name}</span>
            </div>
            <div class="constructor-bar-track">
              <div class="constructor-bar-fill" style="width:${pct}%"></div>
            </div>
          </div>
          <div class="constructor-pts">${p.points}</div>
        </div>`;
      }).join("")}
    </div>`;

    div.innerHTML = html;
  } catch (e) {
    setError("posiciones");
  }
}

// =============================================
// CONSTRUCTORES
// =============================================
async function cargarConstructores() {
  const div = document.getElementById("constructores");
  setLoading("constructores", "Cargando campeonato de constructores...");

  try {
    const data = await fetchJSON(`${API}/${temporadaActual}/constructorStandings.json`);
    const standings = data.MRData.StandingsTable.StandingsLists[0]?.ConstructorStandings;

    if (!standings || standings.length === 0) {
      div.innerHTML = sectionHeader("Constructores", `CAMPEONATO ${temporadaActual}`) +
        `<div class="empty-state"><span>No hay posiciones disponibles aún.</span></div>`;
      return;
    }

    const maxPts = parseFloat(standings[0].points);

    // Colores típicos por equipo
    const teamColors = {
      "Red Bull": "#3671C6",
      "Ferrari": "#E8002D",
      "Mercedes": "#27F4D2",
      "McLaren": "#FF8000",
      "Aston Martin": "#229971",
      "Alpine F1 Team": "#0093CC",
      "Williams": "#64C4FF",
      "AlphaTauri": "#5E8FAA",
      "Alfa Romeo": "#C92D4B",
      "Haas F1 Team": "#B6BABD",
      "RB F1 Team": "#6692FF",
      "Sauber": "#00E48B",
    };

    let html = sectionHeader("Constructores", `CAMPEONATO ${temporadaActual}`);
    html += `<div class="constructor-bar-wrap">
      ${standings.map(p => {
        const pct = maxPts > 0 ? (parseFloat(p.points) / maxPts * 100).toFixed(1) : 0;
        const color = teamColors[p.Constructor.name] || "var(--red)";
        return `
        <div class="constructor-bar-item">
          <div class="constructor-pos">${p.position}</div>
          <div class="constructor-info">
            <div class="constructor-name" style="color:${color}">${p.Constructor.name}</div>
            <div class="constructor-bar-track">
              <div class="constructor-bar-fill" style="width:${pct}%;background:${color}"></div>
            </div>
          </div>
          <div class="constructor-pts">${p.points}</div>
        </div>`;
      }).join("")}
    </div>`;

    div.innerHTML = html;
  } catch (e) {
    setError("constructores");
  }
}

// =============================================
// CLASIFICACIÓN — con selector de carrera
// =============================================
async function cargarClasificacion() {
  const div = document.getElementById("clasificacion");
  setLoading("clasificacion", "Cargando clasificación...");

  try {
    if (!calendarioCache[temporadaActual]) {
      const data = await fetchJSON(`${API}/${temporadaActual}.json`);
      calendarioCache[temporadaActual] = data.MRData.RaceTable.Races;
    }

    const races = calendarioCache[temporadaActual];
    const hoy = new Date();
    const pasadas = races.filter(r => new Date(r.date + "T12:00:00") < hoy);

    let html = sectionHeader("Clasificación", `TEMPORADA ${temporadaActual}`);

    if (pasadas.length === 0) {
      html += `<div class="empty-state"><span>No hay clasificaciones disponibles aún.</span></div>`;
      div.innerHTML = html;
      return;
    }

    html += `<div class="race-selector-wrap">
      <label>GRAN PREMIO</label>
      <select id="raceQualySelector">
        ${pasadas.map((r, i) => `<option value="${i + 1}">Ronda ${i + 1} — ${r.raceName}</option>`).join("")}
      </select>
    </div>`;
    html += `<div id="clasificacion-tabla"></div>`;

    div.innerHTML = html;

    const selector = document.getElementById("raceQualySelector");
    selector.selectedIndex = pasadas.length - 1;
    selector.addEventListener("change", () => {
      cargarClasificacionCarrera(parseInt(selector.value));
    });
    cargarClasificacionCarrera(pasadas.length);

  } catch (e) {
    setError("clasificacion");
  }
}

async function cargarClasificacionCarrera(round) {
  const tablDiv = document.getElementById("clasificacion-tabla");
  if (!tablDiv) return;
  tablDiv.innerHTML = `<div class="loading-state"><div class="loading-spinner"></div></div>`;

  try {
    const data = await fetchJSON(`${API}/${temporadaActual}/${round}/qualifying.json`);
    const qualy = data.MRData.RaceTable.Races[0];

    if (!qualy || !qualy.QualifyingResults) {
      tablDiv.innerHTML = `<div class="empty-state"><span>No hay clasificación disponible para esta carrera.</span></div>`;
      return;
    }

    let html = `
      <div class="race-result-header">
        <div class="race-result-title">${qualy.raceName} — Clasificación</div>
        <div class="race-result-meta">${qualy.Circuit.circuitName} · ${formatDate(qualy.date)}</div>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>POS</th>
              <th>PILOTO</th>
              <th>EQUIPO</th>
              <th>Q1</th>
              <th>Q2</th>
              <th>Q3</th>
            </tr>
          </thead>
          <tbody>
            ${qualy.QualifyingResults.map(p => `
              <tr>
                <td class="pos-num">${p.position}</td>
                <td>
                  <div class="pilot-cell">
                    ${getFlag(p.Driver.nationality)}
                    <div class="pilot-name">
                      <span class="first-name">${p.Driver.givenName}</span>
                      <span class="last-name">${p.Driver.familyName}</span>
                    </div>
                  </div>
                </td>
                <td><span class="team-badge">${p.Constructor.name}</span></td>
                <td class="time-cell">${p.Q1 || "—"}</td>
                <td class="time-cell">${p.Q2 || "—"}</td>
                <td class="time-cell">${p.Q3 || "—"}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>`;

    tablDiv.innerHTML = html;
  } catch (e) {
    tablDiv.innerHTML = `<div class="empty-state"><span>No hay clasificación disponible.</span></div>`;
  }
}

// =============================================
// PERFIL DE PILOTOS
// =============================================
async function cargarPilotos() {
  const div = document.getElementById("pilotos");
  setLoading("pilotos", "Cargando pilotos...");

  try {
    const [driversData, standingsData] = await Promise.all([
      fetchJSON(`${API}/${temporadaActual}/drivers.json`),
      fetchJSON(`${API}/${temporadaActual}/driverStandings.json`)
    ]);

    const drivers = driversData.MRData.DriverTable.Drivers;
    const standings = standingsData.MRData.StandingsTable.StandingsLists[0]?.DriverStandings || [];

    // Map standings por driverId
    const standMap = {};
    standings.forEach(s => {
      standMap[s.Driver.driverId] = s;
    });

    let html = sectionHeader("Pilotos", `PARRILLA ${temporadaActual}`);
    html += `<div class="drivers-grid">`;

    drivers.forEach(d => {
      const s = standMap[d.driverId];
      const pos = s?.position || "—";
      const pts = s?.points || "0";
      const team = s?.Constructors[0]?.name || "—";

      html += `
        <div class="driver-card">
          <div class="driver-flag-wrap">${getFlag(d.nationality)}</div>
          <div class="driver-number-big">${d.permanentNumber || "—"}</div>
          <div class="driver-full-name">${d.givenName} ${d.familyName}</div>
          <div class="driver-team-name">${team}</div>
          <div class="driver-stats">
            <div class="driver-stat">
              <span class="driver-stat-val">${pos}</span>
              <span class="driver-stat-label">POS</span>
            </div>
            <div class="driver-stat">
              <span class="driver-stat-val">${pts}</span>
              <span class="driver-stat-label">PTS</span>
            </div>
          </div>
        </div>`;
    });

    html += `</div>`;
    div.innerHTML = html;
  } catch (e) {
    setError("pilotos");
  }
}

// =============================================
// HISTORIAL DE CAMPEONES 2015–HOY
// =============================================
async function cargarCampeones() {
  const div = document.getElementById("campeones");
  setLoading("campeones", "Cargando historial de campeones...");

  const years = [];
  for (let y = 2015; y <= 2025; y++) years.push(y);

  try {
    const resultados = await Promise.all(
      years.map(y =>
        fetchJSON(`${API}/${y}/driverStandings/1.json`)
          .then(d => {
            const s = d.MRData.StandingsTable.StandingsLists[0];
            if (!s) return null;
            const p = s.DriverStandings[0];
            return {
              year: y,
              name: `${p.Driver.givenName} ${p.Driver.familyName}`,
              team: p.Constructors[0].name,
              points: p.points,
              wins: p.wins,
            };
          })
          .catch(() => null)
      )
    );

    let html = sectionHeader("Campeones", "2015 — 2025");
    html += `<div class="champions-grid">`;

    resultados.reverse().forEach(r => {
      if (!r) return;
      html += `
        <div class="champion-card">
          <span class="champion-crown">👑</span>
          <div class="champion-year">${r.year}</div>
          <div class="champion-name">${r.name}</div>
          <div class="champion-team">${r.team}</div>
          <div class="champion-points">${r.points} PTS · ${r.wins} victorias</div>
        </div>`;
    });

    html += `</div>`;
    div.innerHTML = html;
  } catch (e) {
    setError("campeones");
  }
}

// =============================================
// VUELTAS RÁPIDAS
// =============================================
async function cargarVueltasRapidas() {
  const div = document.getElementById("vueltas");
  setLoading("vueltas", "Cargando vueltas rápidas...");

  try {
    if (!calendarioCache[temporadaActual]) {
      const data = await fetchJSON(`${API}/${temporadaActual}.json`);
      calendarioCache[temporadaActual] = data.MRData.RaceTable.Races;
    }

    const races = calendarioCache[temporadaActual];
    const hoy = new Date();
    const pasadas = races.filter(r => new Date(r.date + "T12:00:00") < hoy);

    let html = sectionHeader("Vueltas Rápidas", `TEMPORADA ${temporadaActual}`);

    if (pasadas.length === 0) {
      html += `<div class="empty-state"><span>No hay datos disponibles aún.</span></div>`;
      div.innerHTML = html;
      return;
    }

    html += `<div class="laps-filter">
      <label>GRAN PREMIO</label>
      <select id="fastLapRace">
        ${pasadas.map((r, i) => `<option value="${i + 1}">Ronda ${i + 1} — ${r.raceName}</option>`).join("")}
      </select>
    </div>`;
    html += `<div id="vueltas-tabla"></div>`;

    div.innerHTML = html;

    const sel = document.getElementById("fastLapRace");
    sel.selectedIndex = pasadas.length - 1;
    sel.addEventListener("change", () => cargarVueltasCarrera(parseInt(sel.value)));
    cargarVueltasCarrera(pasadas.length);

  } catch (e) {
    setError("vueltas");
  }
}

async function cargarVueltasCarrera(round) {
  const tablDiv = document.getElementById("vueltas-tabla");
  if (!tablDiv) return;
  tablDiv.innerHTML = `<div class="loading-state"><div class="loading-spinner"></div></div>`;

  try {
    const data = await fetchJSON(`${API}/${temporadaActual}/${round}/fastest/1/results.json`);
    const race = data.MRData.RaceTable.Races[0];

    if (!race || !race.Results || race.Results.length === 0) {
      tablDiv.innerHTML = `<div class="empty-state"><span>No hay datos de vuelta rápida disponibles.</span></div>`;
      return;
    }

    let html = `
      <div class="race-result-header">
        <div class="race-result-title">${race.raceName} — Vuelta Más Rápida</div>
        <div class="race-result-meta">${race.Circuit.circuitName} · ${formatDate(race.date)}</div>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>POS CARRERA</th>
              <th>PILOTO</th>
              <th>EQUIPO</th>
              <th>VUELTA</th>
              <th>TIEMPO</th>
              <th>VEL. MEDIA</th>
            </tr>
          </thead>
          <tbody>
            ${race.Results.map(p => `
              <tr>
                <td class="pos-num">${p.position}</td>
                <td>
                  <div class="pilot-cell">
                    ${getFlag(p.Driver.nationality)}
                    <div class="pilot-name">
                      <span class="first-name">${p.Driver.givenName}</span>
                      <span class="last-name">${p.Driver.familyName}</span>
                    </div>
                  </div>
                </td>
                <td><span class="team-badge">${p.Constructor.name}</span></td>
                <td class="time-cell">${p.FastestLap?.lap || "—"}</td>
                <td class="time-cell" style="color:var(--red);font-weight:bold">${p.FastestLap?.Time?.time || "—"}</td>
                <td class="time-cell">${p.FastestLap?.AverageSpeed?.speed ? p.FastestLap.AverageSpeed.speed + " km/h" : "—"}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>`;

    tablDiv.innerHTML = html;
  } catch (e) {
    tablDiv.innerHTML = `<div class="empty-state"><span>No hay datos disponibles.</span></div>`;
  }
}
