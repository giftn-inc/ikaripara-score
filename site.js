const $ = selector => document.querySelector(selector);
const number = ep => "#" + String(ep.id).padStart(3, "0");
const escapeText = text => String(text).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const judge = ep => ep.host === "としお" ? "たけし" : "としお";
const seconds = time => time.split(":").reduce((v, part) => v * 60 + Number(part), 0);
const score = value => `<b class="num">${value}</b><small>点</small>`;
const plot = $("#plot");
const dialog = $("dialog");
let current;
let mode = "episode";

function draw() {
  let total = 0;
  const values = episodes.map(ep => {
    total += ep.score;
    return mode === "total" ? total : ep.score;
  });
  const max = Math.max(100, Math.ceil(Math.max(...values) / 100) * 100);
  const x = i => values.length === 1 ? 50 : 100 * i / (values.length - 1);
  const y = i => 100 * (1 - values[i] / max);
  const coords = values.map((_, i) => x(i) + "," + y(i)).join(" ");
  const box = plot.parentElement;
  const firstDraw = !plot.hasChildNodes();
  plot.dataset.mode = mode;
  plot.ariaLabel = mode === "total" ? "怒りポイントの累計" : "各回の怒りポイント";
  plot.style.setProperty("--steps", values.length - 1);
  plot.innerHTML = Array.from({length: 5}, (_, i) =>
    `<div class="grid" style="bottom:${i*25}%"><span>${max*i/4}</span></div>`).join("") +
    `<svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
      <defs><linearGradient id="shade" x2="0" y2="1">
        <stop stop-color="#ff4224" stop-opacity=".27"/>
        <stop offset="1" stop-color="#ff5224" stop-opacity=".045"/>
      </linearGradient></defs>
      <polygon points="0,100 ${coords} 100,100" fill="url(#shade)"/>
      <polyline points="${coords}" fill="none" stroke="var(--hot)" stroke-width="5" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
    </svg>` +
    episodes.map((ep, i) =>
      `<button class="point" style="left:${x(i)}%;top:${y(i)}%" data-index="${i}" aria-label="${number(ep)} ${escapeText(ep.topic)} ${mode === 'total' ? '累計' : ''}${values[i]}点、採点の詳細を開く">
        <span class="value">${score(values[i])}</span><i></i>
      </button>
      <button class="axis" data-index="${i}" style="left:${x(i)}%" tabindex="-1" aria-hidden="true">${number(ep)}<span>${escapeText(ep.topic)}</span></button>`).join("");
  if (firstDraw) box.scrollLeft = box.scrollWidth;
}

function renderList() {
  const order = $("#order").value;
  const rows = episodes.map((ep,i) => ({ep,i})).sort((a,b) =>
    order === "score" ? b.ep.score - a.ep.score : order === "asc" ? a.i-b.i : b.i-a.i);
  $("#count").textContent = "全" + rows.length + "回";
  $("#list").innerHTML = rows.map(({ep,i}) =>
    `<button class="row" data-index="${i}">
      <span class="id">${number(ep)}</span>
      <span class="info"><span class="meta">${ep.date}${ep.host ? `<span class="tag">${ep.host}の怒り</span>` : ""}</span>
      <strong>${escapeText(ep.title)}</strong></span>
      <span class="result">${score(ep.score)}</span><span class="chevron"></span>
    </button>`).join("");
}

function showEpisode(index) {
  current = index;
  const ep = episodes[index];
  const url = ep.spotify ? 'https://open.spotify.com/episode/' + ep.spotify : '';
  const audioUrl = 'https://podcast.giftn.co.jp/ikaripara/' + number(ep).slice(1) + '.m4a';
  const start = seconds(ep.start);
  $("audio")?.pause();
  $("#detail").innerHTML = `
    <div class="meta"><span class="id">${number(ep)}</span> ${ep.date}</div>
    <h2 id="detail-title">${escapeText(ep.title)}</h2>
    <div class="judgment"><strong>${ep.host ? `${ep.host}の怒り<span>採点　${judge(ep)}</span>` : "怒りポイント"}</strong><span class="result">${score(ep.score)}</span></div>
    ${ep.story ? `<p>${escapeText(ep.story)}</p>` : ""}
    <h3>採点シーンを聴く</h3>
    <audio controls preload="metadata" aria-label="第${ep.id}回の配信音声" src="${audioUrl}#t=${start}"></audio>
    <div class="lines">${ep.lines.map(([time, line]) =>
      `<button data-time="${seconds(time)}" aria-label="${time}から再生　${escapeText(line)}"><b>▶ ${time}</b><span>${escapeText(line)}</span></button>`).join("")}</div>
    <small class="note">${ep.auto ? "配信音声から点数を自動で読み取りました。" : "配信音声の書き起こしから抜粋し、読みやすく整えています。"}時刻は目安です。</small>
    <a class="spotify" target="_blank" rel="noopener" href="${url ? url+'?t='+start : audioUrl+'#t='+start}">${url ? '<img src="assets/spotify.svg" alt="">Spotifyで聴く' : "配信音源を開く"}</a>`;
  $("#prev").disabled = index === 0;
  $("#next").disabled = index === episodes.length - 1;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  const audio = $("audio");
  audio.addEventListener("error", () => {
    $(".note").textContent = "音声を読み込めませんでした。下のリンクからお聴きください。";
  });
  $(".lines").onclick = event => {
    const line = event.target.closest("[data-time]");
    if (!line) return;
    audio.currentTime = +line.dataset.time - 1;
    audio.play().catch(() => {
      $(".note").textContent = "再生できない場合は、下のリンクからお聴きください。";
    });
  };
}
$(".switch").onclick = event => {
  if (!event.target.dataset.mode) return;
  mode = event.target.dataset.mode;
  document.querySelectorAll("[data-mode]").forEach(btn =>
    btn.setAttribute("aria-pressed", String(btn.dataset.mode === mode)));
  draw();
};
$("main").onclick = event => {
  const item = event.target.closest("[data-index]");
  if (item) showEpisode(+item.dataset.index);
};
$("#order").onchange = renderList;
$("#prev").onclick = () => showEpisode(current - 1);
$("#next").onclick = () => showEpisode(current + 1);
$("#close").onclick = () => dialog.close();
dialog.onclick = event => { if (event.target === dialog) dialog.close(); };
dialog.onclose = () => { $("audio").pause(); $("#detail").replaceChildren(); };
draw();
renderList();
