#!/usr/bin/env node
// 시간표 단일 원본(data/schedule.json) → index.html의 시간표 영역·구조화 데이터(JSON-LD)를 생성합니다.
// 사용:  node tools/build-schedule.mjs          index.html 갱신
//        node tools/build-schedule.mjs --check  원본 검증 + index.html이 원본과 같은지 확인(다르면 실패)
// Cloudflare Pages에는 빌드 명령이 없으므로, 원본을 고친 뒤 이 스크립트를 실행하고 결과(index.html)를 함께 커밋합니다.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const S = JSON.parse(readFileSync(join(ROOT, "data/schedule.json"), "utf8"));
const INDEX = join(ROOT, "index.html");
const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// ───── 원본 검증 ─────
function validate() {
  const errs = [];
  const courseIds = new Set(S.courses.map((c) => c.id));
  if (!/^\d{4}-\d{2}-\d{2}$/.test(S.effectiveFrom)) errs.push("effectiveFrom 형식");
  for (const d of S.days) {
    const list = S.classes[d.id];
    if (!Array.isArray(list)) { errs.push(`${d.id}: 수업 목록 없음`); continue; }
    const seen = new Set();
    let prev = "";
    for (const [time, cid] of list) {
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) errs.push(`${d.id} ${time}: 시각 형식`);
      if (!courseIds.has(cid)) errs.push(`${d.id} ${time}: 없는 과정 ${cid}`);
      if (seen.has(time)) errs.push(`${d.id} ${time}: 같은 시각 중복`);
      if (time < prev) errs.push(`${d.id} ${time}: 시각 순서`);
      seen.add(time); prev = time;
    }
  }
  for (const k of Object.keys(S.classes)) if (!S.days.some((d) => d.id === k)) errs.push(`알 수 없는 요일 ${k}`);
  return errs;
}

const course = (id) => S.courses.find((c) => c.id === id);
const times = [...new Set(S.days.flatMap((d) => S.classes[d.id].map(([t]) => t)))].sort();
const at = (day, t) => S.classes[day].find(([x]) => x === t)?.[1] || null;
const total = S.days.reduce((n, d) => n + S.classes[d.id].length, 0);
const [y, m, dd] = S.effectiveFrom.split("-").map(Number);
const fromKo = `${y}년 ${m}월 ${dd}일`;

// ───── 화면 HTML ─────
function sectionHtml() {
  const filter = [`<button type="button" class="ns-chip" data-filter="all" aria-pressed="true">전체</button>`,
    ...S.courses.map((c) => `<button type="button" class="ns-chip c-${c.id}" data-filter="${c.id}" aria-pressed="false"><i aria-hidden="true"></i>${esc(c.ko)}</button>`)].join("\n          ");

  const head = S.days.map((d) => `<th scope="col" data-day="${d.id}"><abbr title="${esc(d.ko)}요일">${d.en}</abbr></th>`).join("");
  const rows = times.map((t) => {
    const cells = S.days.map((d) => {
      const cid = at(d.id, t);
      if (!cid) return `<td class="ns-empty"></td>`;
      const c = course(cid);
      return `<td class="ns-cell c-${cid}" data-course="${cid}"><span class="ns-en">${esc(c.name)}</span><span class="ns-ko">${esc(c.ko)}</span></td>`;
    }).join("");
    return `            <tr><th scope="row"><time>${t}</time></th>${cells}</tr>`;
  }).join("\n");

  const dayNav = S.days.map((d) => `<a href="#schedule-${d.id}" data-day="${d.id}">${esc(d.ko)}</a>`).join("");
  const dayLists = S.days.map((d) => {
    const items = S.classes[d.id].map(([t, cid]) => {
      const c = course(cid);
      return `<li class="c-${cid}" data-course="${cid}"><time>${t}</time><b>${esc(c.ko)}</b><span>${esc(c.name)}</span></li>`;
    }).join("\n              ");
    return `          <section class="ns-day" id="schedule-${d.id}" aria-labelledby="schedule-${d.id}-h" data-day="${d.id}">
            <h3 id="schedule-${d.id}-h">${esc(d.ko)}요일 <span>${d.en}</span> <small>${S.classes[d.id].length}개 수업</small></h3>
            <ul>
              ${items}
            </ul>
            <p class="ns-none" hidden>선택한 과정의 수업이 없는 요일입니다.</p>
          </section>`;
  }).join("\n");

  const legend = S.courses.map((c) => {
    const n = S.days.reduce((k, d) => k + S.classes[d.id].filter(([, x]) => x === c.id).length, 0);
    return `<li class="c-${c.id}"><i aria-hidden="true"></i><div><b>${esc(c.ko)}</b> <span>${esc(c.name)}</span><small>${c.detail !== c.ko ? esc(c.detail) + " · " : ""}주간 수업 ${n}개</small></div><a href="#trial" data-trial-class="${esc(c.formClass)}">체험 신청 ↗</a></li>`;
  }).join("\n          ");

  return `<section class="ns-schedule" id="schedule" data-effective-from="${S.effectiveFrom}">
      <div class="ns-head reveal">
        <p class="eyebrow dark">SCHEDULE</p>
        <h2>Weekly class<br>schedule.</h2>
        <p class="ns-badge"><span><time datetime="${S.effectiveFrom}">${fromKo}</time>부터 적용</span></p>
        ${S.notice.map((n) => `<p class="ns-notice">${esc(n)}</p>`).join("\n        ")}
      </div>

      <div class="ns-body">
        <div class="ns-filter" role="group" aria-label="과정별로 보기">
          ${filter}
        </div>
        <p class="ns-status" aria-live="polite">주간 수업 ${total}개를 모두 보고 있습니다.</p>

        <div class="ns-table-wrap">
          <table class="ns-table">
            <caption>누하브 발레 주간 시간표 (${fromKo}부터 적용, 수업 시작 시각 기준)</caption>
            <thead><tr><th scope="col">시간</th>${head}</tr></thead>
            <tbody>
${rows}
            </tbody>
          </table>
        </div>

        <div class="ns-days">
          <nav class="ns-daynav" aria-label="요일로 이동">${dayNav}</nav>
${dayLists}
        </div>

        <ul class="ns-legend" aria-label="과정 안내">
          ${legend}
        </ul>

        <figure class="ns-image">
          <a href="${S.image.src}" target="_blank" rel="noopener"><img src="${S.image.src}" width="${S.image.width}" height="${S.image.height}" loading="lazy" decoding="async" alt="누하브 발레 ${fromKo}부터 적용되는 주간 시간표 이미지. 내용은 위 시간표와 같습니다."></a>
          <figcaption>시간표 이미지 · 크게 보기 ↗</figcaption>
        </figure>

        <div class="ns-current" data-until="${S.effectiveFrom}">
          <details>
            <summary>${m}월 1일 전까지 운영 중인 현재 시간표 보기</summary>
            <div class="schedule-image-grid">
              <img src="schedule_adult.png" alt="현재 성인 발레 시간표" loading="lazy">
              <img src="schedule_kids.png" alt="현재 Kinder·Junior·Teen 시간표" loading="lazy">
              <img src="schedule_b_hall.png" alt="현재 B홀 Kinder 시간표" loading="lazy">
            </div>
          </details>
        </div>
      </div>
    </section>`;
}

// ───── 구조화 데이터 (schema.org Course · CourseInstance · Schedule) ─────
function jsonLd() {
  const org = { "@type": "EducationalOrganization", "@id": "https://www.nuhavballet.com/#org", name: "누하브 발레 NUHAV BALLET", url: "https://www.nuhavballet.com/",
    address: { "@type": "PostalAddress", streetAddress: "소향로 51, 202호", addressLocality: "부천시 원미구", addressRegion: "경기도", addressCountry: "KR" } };
  const courses = S.courses.map((c) => {
    const byTime = new Map();
    for (const d of S.days) for (const [t, cid] of S.classes[d.id]) if (cid === c.id) byTime.set(t, [...(byTime.get(t) || []), d.schema]);
    return { "@type": "Course", name: `${c.ko} ${c.name}`, description: `${c.ko}(${c.detail}) 발레 수업`, provider: { "@id": org["@id"] },
      hasCourseInstance: [...byTime.entries()].sort().map(([t, byDay]) => ({ "@type": "CourseInstance", courseMode: "onsite", location: { "@id": org["@id"] },
        courseSchedule: { "@type": "Schedule", repeatFrequency: "P1W", byDay, startTime: t, startDate: S.effectiveFrom, scheduleTimezone: S.timezone } })) };
  });
  return `<script type="application/ld+json">\n${JSON.stringify({ "@context": "https://schema.org", "@graph": [org, ...courses] }, null, 1)}\n</script>`;
}

function render(src) {
  const swap = (s, a, b, body) => { const i = s.indexOf(a), j = s.indexOf(b); if (i < 0 || j < i) throw new Error(`표식 없음: ${a}`); return s.slice(0, i + a.length) + "\n" + body + "\n" + s.slice(j); };
  let out = swap(src, "<!-- SCHEDULE:START generated by tools/build-schedule.mjs from data/schedule.json — 직접 수정하지 마세요 -->", "<!-- SCHEDULE:END -->", "    " + sectionHtml() + "\n    ");
  out = swap(out, "<!-- SCHEDULE-LD:START -->", "<!-- SCHEDULE-LD:END -->", "  " + jsonLd() + "\n  ");
  return out;
}

const errs = validate();
if (errs.length) { console.error("시간표 원본 오류:\n- " + errs.join("\n- ")); process.exit(1); }
const src = readFileSync(INDEX, "utf8");
const out = render(src);
const counts = S.days.map((d) => `${d.ko} ${S.classes[d.id].length}`).join(" · ");
if (process.argv.includes("--check")) {
  if (out !== src) { console.error("index.html이 data/schedule.json과 다릅니다. node tools/build-schedule.mjs 를 실행하세요."); process.exit(1); }
  console.log(`시간표 확인: ${counts} · 총 ${total}개 · index.html 일치`);
} else {
  writeFileSync(INDEX, out);
  console.log(`index.html 갱신: ${counts} · 총 ${total}개`);
}
