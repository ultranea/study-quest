// Turns uploaded book pages into a playable chapter, using Claude in three stages:
// 1) read the pages (with images) into a faithful study text, 2) plan missions, 3) build each mission's lesson + questions.
// Everything Claude returns is checked and cleaned by sanitizeMission() before the game uses it.
const INKS = ["#1f5fbf", "#0d7a5f", "#b3261e", "#7a3db8", "#b26a00", "#0f6b6e", "#c2185b"];
const SKILLS = [
  [/math|wisk|algebra|geomet|statist|reken|calcul/i, "This is maths: teach each method with a 'worked' step and 'steps' or 'formula' visuals. Most questions should be 'num' (allow a small range for rounding) or 'short'; add 'explain' questions about why a method works or how to tackle a new problem. Use 'predict' for estimates."],
  [/hist|gesch/i, "This is history: use 'timeline' visuals for chronology, 'flow' for cause → consequence, 'chain' and 'order' for sequences of events, 'sort' by period or cause/consequence, and 'explain' questions about causes, consequences and historical sources."],
  [/geo|aardrijk|topo/i, "This is geography: use 'map' visuals, a 'tour' step and 'map' questions for every place that matters, 'bars' for statistics, 'flow' or 'cycle' for processes, and 'explain' questions that apply concepts to new places."],
  [/bio|science|physic|chem|natuur|scheik|nask|earth/i, "This is science: use 'flow' or 'cycle' for processes, 'formula' for laws and equations, 'term' for definitions, 'sort' and 'match' for classification, 'num' for calculations and 'explain' for why things happen."],
  [/engl|french|frans|german|duits|dutch|neder|spanish|spaans|latin|greek|language|taal|grammar/i, "This is a language subject: use 'match' for vocabulary pairs, 'cloze' and 'chips' for grammar in sentences, 'term' cards for rules with examples, and 'short' questions for translations (accept common alternatives)."]
];
// Language name or code -> two-letter code, so the game can read a chapter in its own language.
const LANG_NAMES = { english: "en", engels: "en", dutch: "nl", nederlands: "nl", flemish: "nl", french: "fr", francais: "fr", "français": "fr", frans: "fr", german: "de", deutsch: "de", duits: "de", spanish: "es", "español": "es", espanol: "es", spaans: "es", italian: "it", italiano: "it", portuguese: "pt", "português": "pt", polish: "pl", turkish: "tr", swedish: "sv", danish: "da", norwegian: "no", finnish: "fi", greek: "el", arabic: "ar", chinese: "zh", japanese: "ja", korean: "ko", russian: "ru", ukrainian: "uk", hindi: "hi", latin: "la" };
function langCode(name) {
  const n = String(name || "").toLowerCase().trim();
  if (/^[a-z]{2}([-_][a-z]{2})?$/.test(n)) return n.slice(0, 2);
  for (const k in LANG_NAMES) if (n.includes(k)) return LANG_NAMES[k];
  return "";
}
const subjectSkill = name => (SKILLS.find(([re]) => re.test(name)) || [0, "Use the visual and question types that fit this subject best."])[1];
const usesMap = name => /geo|aardrijk|topo|hist|gesch/i.test(name);

function extractPrompt(subject, n, from) {
  return `You are helping a secondary-school student turn photographed textbook pages into a study game. Subject: ${subject}.
These ${n} images are consecutive book pages${from > 1 ? ` (pages ${from} to ${from + n - 1} of the upload)` : ""}. They may be skewed or shadowed, and may contain the student's own handwriting: ignore handwriting unless it is clearly part of the printed content.
Read every page carefully and reply with JSON only:
{"title": "the section or chapter title as printed, e.g. '2.4 Migration' (empty string if not visible)",
 "pages": "page numbers as printed, e.g. 'p. 82-85' (empty string if not visible)",
 "goals": ["the learning goals if the book lists them; otherwise an empty list"],
 "content": "a faithful, well-structured study text of EVERYTHING on these pages, in the book's own language and order: every definition and key term (mark terms like **term**), fact, number, date, name, example, rule, method and worked example. Describe every figure, map, chart, table, photo and numbered source with its number, caption and data. Complete but compact: at most about 1800 words."}`;
}
function planPrompt(subject, content, hint) {
  return `You are designing a study game for a secondary-school student. Subject: ${subject}.${hint ? ` The student calls this chapter: "${hint}".` : ""}
Below is a faithful study text of new textbook pages. Split it into 2 to 5 missions. Each mission covers one coherent part of the text, in the book's order; together they cover ALL of it. Each mission gives the student a short interactive lesson first, then a challenge.
Reply with JSON only:
{"title": "short chapter title (the book's section title if there is one)", "pages": "page range or empty string", "language": "the language of the book, e.g. English or Dutch",
 "goals": ["2 to 4 learning goals in the book's language (use the book's own goals if listed)"],
 "missions": [{"name": "the part of the text, e.g. 'Causes of migration'", "page": "page(s) or empty string", "theme": "a fun mission title, max 4 words", "artefact": "a museum exhibit the student wins, linked to the topic, max 4 words", "focus": "exactly which facts, terms, numbers, figures and methods this mission must teach and test"}]}
Study text:
"""${content}"""`;
}
function buildPrompt(subject, plan, m, content, countries) {
  const map = usesMap(subject) && countries.length;
  return `You are building one mission of a study game for a secondary-school student. Subject: ${subject}. Write ALL student-facing text in ${plan.language || "the language of the study text"}.
The guide is Mira, a cheerful museum curator; the student collects exhibits for the Museum of Everything. This mission is called "${m.theme}" and covers "${m.name}". The student wins the exhibit "${m.artefact}".
Teach and test ONLY this part: ${m.focus}
Use only facts from the study text below. Never invent facts, numbers or examples that are not in it, except new everyday examples inside 'explain' questions that ask the student to apply an idea.
Learning goals (refer to them by index in "g"): ${plan.goals.map((g, i) => i + ": " + g).join(" | ")}
${subjectSkill(subject)}

Reply with JSON only: {"steps": [...], "questions": [...]}

"steps" is the LESSON: 6 to 10 steps, shown before any question. Start with a "story" step in which Mira introduces the mission and end with a "story" step that sends the student to the challenge. In between, alternate explanation cards with small interactive checks (one after every one or two cards). Put a "predict" step BEFORE the card that reveals a surprising number. Step kinds:
{"k":"story","text":"Mira speaking, max 45 words"}
{"k":"card","title":"max 6 words","text":"the explanation, max 75 words, clear for a 12 to 15 year old, using the book's key terms","vis":VISUAL}
{"k":"predict","q":"Guess first: ...","min":0,"max":100,"step":1,"answer":42,"lo":40,"hi":45,"unit":"...","reveal":"one sentence with the real answer"}   (lo/hi only for a range)
{"k":"chips","q":"instruction","text":"a key sentence with 1 to 3 blanks written as {word}","options":["each blank word","plus 2 or 3 wrong words"]}
{"k":"tapall","q":"Tap every ...","items":[["item",true],["item",false]],"hint":"shown after a mistake"}   (5 to 9 items, at least 2 false)
{"k":"chain","q":"Put ... in order","items":["first","second","third"]}   (3 to 6 items, in the correct order)
{"k":"worked","title":"...","problem":"a worked example","steps":["step 1","step 2"],"answer":"the result"}   (for methods and calculations)
${map ? `{"k":"tour","stops":[{"names":["exact country names"],"label":"what to remember about this place"}]}   (map tour, 3 to 10 stops)\n` : ""}VISUAL is one of these (pick the one that best shows the idea; every card needs one):
{"type":"flow","items":["cause","step","result"]}   a chain or process
{"type":"cycle","items":["a","b","c"]}   a repeating cycle
{"type":"timeline","items":[{"label":"1648","text":"what happened"}]}   dates in order
{"type":"compare","left":{"title":"A","points":["..."]},"right":{"title":"B","points":["..."]}}   two things side by side
{"type":"bars","unit":"million","items":[{"label":"...","value":12}]}   numbers from the text
{"type":"bignumber","value":"6,000-7,000","label":"languages in the world"}
{"type":"tiles","items":["example","example"]}   examples or members of a group
{"type":"layers","top":{"title":"visible","items":["..."]},"bottom":{"title":"hidden","items":["..."]}}   surface versus underlying
{"type":"term","term":"key term","definition":"the book's definition"}
{"type":"formula","formula":"a² + b² = c²","legend":[{"symbol":"a","meaning":"..."}]}
{"type":"steps","items":["...","..."]}   a method in numbered steps
${map ? `{"type":"map","countries":["exact country names"],"caption":"..."}\n` : ""}
"questions" is the CHALLENGE: 8 to 12 questions that test everything the lesson taught. No multiple choice. At least 2 "explain" questions (why, how, compare, or apply to a new example). Mix the types. Each question has "g" (goal index) and "why" (one sentence that helps it stick: a reason, a link or a memory trick). Types:
{"t":"short","q":"...","ans":["accepted keyword","alternative"],"show":"the model answer","g":0,"why":"..."}   ("word1+word2" in ans means both words are required; keep keywords short)
{"t":"num","q":"...","min":10,"max":12,"show":"...","g":0,"why":"..."}   (min and max = accepted range)
{"t":"list","q":"Name three ...","need":3,"items":[["item","synonym"],["item2"]],"show":"...","g":0,"why":"..."}
{"t":"cloze","q":"Complete ...","text":"a sentence with {{answer|alternative}} gaps","g":0,"why":"..."}
{"t":"sort","q":"...","cats":["A","B"],"items":[["item",0],["item",1]],"g":0,"why":"..."}   (4 to 8 items)
{"t":"order","q":"Put in order ...","items":["first","second","third"],"g":0,"why":"..."}
{"t":"match","q":"Match ...","pairs":[["term","its partner"]],"g":0,"why":"..."}   (3 to 6 pairs)
{"t":"explain","q":"Explain ...","model":"model answer","rubric":[{"id":"a","pt":"a key point a teacher looks for","kw":["keyword","keyword"]}],"g":0,"why":"..."}   (2 to 4 rubric points)
${map ? `{"t":"map","q":"Click the country ...","accept":["exact country names"],"show":"...","g":0}\nExact country names you may use: ${countries.join(", ")}\n` : ""}
Study text:
"""${content}"""`;
}

// ---------- cleaning
const str = (v, n) => typeof v === "string" || typeof v === "number" ? String(v).trim().slice(0, n || 400) : "";
const arr = (v, n) => Array.isArray(v) ? v.slice(0, n || 20) : [];
const num = v => (typeof v === "number" || (typeof v === "string" && v.trim() !== "")) && isFinite(+v) ? +v : null;
const VIS_TYPES = ["flow", "cycle", "timeline", "compare", "bars", "bignumber", "tiles", "layers", "term", "formula", "steps", "map"];
function cleanVis(v, countries) {
  if (!v || typeof v !== "object" || !VIS_TYPES.includes(v.type)) return null;
  const o = { type: v.type }, S = a => arr(a, 12).map(x => str(x, 120)).filter(Boolean);
  if (["flow", "cycle", "tiles", "steps"].includes(v.type)) { o.items = S(v.items); if (o.items.length < 2) return null; }
  if (v.type === "timeline") { o.items = arr(v.items, 10).map(x => ({ label: str(x && x.label, 30), text: str(x && x.text, 140) })).filter(x => x.label || x.text); if (o.items.length < 2) return null; }
  if (v.type === "compare") { const side = s => ({ title: str(s && s.title, 60), points: S(s && s.points).slice(0, 6) }); o.left = side(v.left); o.right = side(v.right); }
  if (v.type === "bars") { o.unit = str(v.unit, 20); o.items = arr(v.items, 10).map(x => ({ label: str(x && x.label, 40), value: num(x && x.value) })).filter(x => x.label && x.value !== null); if (o.items.length < 2) return null; }
  if (v.type === "bignumber") { o.value = str(v.value, 30); o.label = str(v.label, 100); if (!o.value) return null; }
  if (v.type === "layers") { const l = s => ({ title: str(s && s.title, 40), items: S(s && s.items).slice(0, 8) }); o.top = l(v.top); o.bottom = l(v.bottom); }
  if (v.type === "term") { o.term = str(v.term, 60); o.definition = str(v.definition, 300); if (!o.term) return null; }
  if (v.type === "formula") { o.formula = str(v.formula, 80); o.legend = arr(v.legend, 6).map(l => ({ symbol: str(l && l.symbol, 12), meaning: str(l && l.meaning, 80) })).filter(l => l.symbol); if (!o.formula) return null; }
  if (v.type === "map") { o.countries = arr(v.countries, 30).map(c => str(c, 60)).filter(c => countries.includes(c)); o.caption = str(v.caption, 140); if (!o.countries.length) return null; }
  return o;
}
function cleanStep(s, countries) {
  if (!s || typeof s !== "object") return null;
  const k = s.k;
  if (k === "story") { const text = str(s.text, 400); return text ? { k, text } : null; }
  if (k === "card") { const o = { k, title: str(s.title, 80), text: str(s.text, 700), vis: cleanVis(s.vis, countries) }; return o.title && o.text ? o : null; }
  if (k === "predict") {
    let min = num(s.min), max = num(s.max), answer = num(s.answer), step = num(s.step);
    if (min === null || max === null || answer === null || max <= min) return null;
    if (answer < min || answer > max) return null;
    step = step && step > 0 ? step : Math.max(1, Math.round((max - min) / 100));
    const o = { k, q: str(s.q, 200), min, max, step, answer, unit: str(s.unit, 30), reveal: str(s.reveal, 300) };
    const lo = num(s.lo), hi = num(s.hi); if (lo !== null && hi !== null && lo <= answer && answer <= hi) { o.lo = lo; o.hi = hi; }
    return o.q ? o : null;
  }
  if (k === "chips") {
    const text = str(s.text, 300), blanks = [...text.matchAll(/\{(.+?)\}/g)].map(m => m[1]);
    if (!blanks.length || blanks.length > 4) return null;
    const options = [...new Set([...arr(s.options, 10).map(o => str(o, 40)).filter(Boolean), ...blanks])];
    return { k, q: str(s.q, 160) || "Fill in the gaps.", text, options: options.sort(() => Math.random() - .5) };
  }
  if (k === "tapall") { const items = arr(s.items, 10).map(x => Array.isArray(x) ? [str(x[0], 80), !!x[1]] : null).filter(x => x && x[0]); return items.length >= 3 && items.some(x => x[1]) ? { k, q: str(s.q, 200), items, hint: str(s.hint, 200) } : null; }
  if (k === "chain") { const items = arr(s.items, 7).map(x => str(x, 90)).filter(Boolean); return items.length >= 3 && new Set(items).size === items.length ? { k, q: str(s.q, 200), items } : null; }
  if (k === "worked") { const steps = arr(s.steps, 8).map(x => str(x, 200)).filter(Boolean); return steps.length ? { k, title: str(s.title, 80) || "Worked example", problem: str(s.problem, 400), steps, answer: str(s.answer, 200) } : null; }
  if (k === "tour") { const stops = arr(s.stops, 12).map(t => ({ names: arr(t && t.names, 20).map(c => str(c, 60)).filter(c => countries.includes(c)), label: str(t && t.label, 200) })).filter(t => t.names.length && t.label); return stops.length >= 2 ? { k, stops } : null; }
  return null;
}
function cleanQuestion(q, countries, nGoals) {
  if (!q || typeof q !== "object") return null;
  const t = q.t, o = { t, q: str(q.q, 400), why: str(q.why, 300), g: Math.min(Math.max(0, Math.floor(num(q.g) || 0)), Math.max(0, nGoals - 1)) };
  if (!o.q) return null;
  if (t === "short") { o.ans = arr(q.ans, 10).map(a => str(a, 60)).filter(Boolean); o.show = str(q.show, 300) || o.ans[0]; return o.ans.length ? o : null; }
  if (t === "num") { o.min = num(q.min); o.max = num(q.max); o.show = str(q.show, 200); if (o.min === null || o.max === null) return null; if (o.min > o.max) [o.min, o.max] = [o.max, o.min]; o.show = o.show || String(o.min); return o; }
  if (t === "list") { o.items = arr(q.items, 12).map(x => (Array.isArray(x) ? x : [x]).map(y => str(y, 50)).filter(Boolean)).filter(x => x.length); o.need = Math.min(Math.max(1, Math.floor(num(q.need) || 1)), o.items.length); o.show = str(q.show, 300) || o.items.map(x => x[0]).join(", "); return o.items.length ? o : null; }
  if (t === "cloze") { o.text = str(q.text, 400); return /\{\{.+?\}\}/.test(o.text) ? o : null; }
  if (t === "sort") { o.cats = arr(q.cats, 4).map(c => str(c, 40)).filter(Boolean); o.items = arr(q.items, 8).map(x => Array.isArray(x) ? [str(x[0], 90), Math.floor(num(x[1]) ?? -1)] : null).filter(x => x && x[0] && x[1] >= 0 && x[1] < o.cats.length); return o.cats.length >= 2 && o.items.length >= 3 ? o : null; }
  if (t === "order") { o.items = arr(q.items, 7).map(x => str(x, 90)).filter(Boolean); return o.items.length >= 3 && new Set(o.items).size === o.items.length ? o : null; }
  if (t === "match") { o.pairs = arr(q.pairs, 6).map(p => Array.isArray(p) ? [str(p[0], 80), str(p[1], 160)] : null).filter(p => p && p[0] && p[1]); return o.pairs.length >= 3 ? o : null; }
  if (t === "explain") { o.model = str(q.model, 800); o.rubric = arr(q.rubric, 5).map((r, i) => ({ id: "abcde"[i], pt: str(r && r.pt, 160), kw: arr(r && r.kw, 10).map(k => str(k, 40)).filter(Boolean) })).filter(r => r.pt); return o.model && o.rubric.length >= 2 ? o : null; }
  if (t === "map") { o.accept = arr(q.accept, 40).map(c => str(c, 60)).filter(c => countries.includes(c)); o.show = str(q.show, 160) || o.accept.slice(0, 3).join(", "); return o.accept.length ? o : null; }
  return null;
}

// ---------- the pipeline
// opts: {sample, images: Blob[], maxImages, subject, hint, countries, signal, progress(stage, text)}
async function buildChapter(opts) {
  const { sample, images, subject, hint, countries, signal, progress } = opts;
  const ask = (prompt, tier, extra) => sample.json(prompt, Object.assign({ modelTier: tier, signal, cache: false }, extra || {}));
  // 1. read pages in batches
  const per = Math.max(1, opts.maxImages || 5), parts = [];
  for (let i = 0; i < images.length; i += per) {
    const batch = images.slice(i, i + per);
    progress("read", `Reading page${batch.length > 1 ? "s" : ""} ${i + 1}${batch.length > 1 ? "–" + (i + batch.length) : ""} of ${images.length}…`);
    const r = await ask(extractPrompt(subject, batch.length, i + 1), "complex", { images: batch });
    parts.push({ title: str(r && r.title, 120), pages: str(r && r.pages, 60), goals: arr(r && r.goals, 6).map(g => str(g, 200)).filter(Boolean), content: str(r && r.content, 20000) });
  }
  const content = parts.map(p => p.content).filter(Boolean).join("\n\n");
  if (content.length < 80) throw { code: "no_content", message: "I couldn't read any lesson text on these pages. Try sharper, well-lit photos of the whole page." };
  // 2. plan
  progress("plan", "Planning the missions…");
  const bookGoals = parts.flatMap(p => p.goals);
  const pl = await ask(planPrompt(subject, content + (bookGoals.length ? "\n\nLearning goals printed in the book: " + bookGoals.join("; ") : ""), hint), "default");
  const plan = {
    title: str(hint, 120) || str(pl && pl.title, 120) || parts.find(p => p.title)?.title || "New chapter",
    pages: str(pl && pl.pages, 60) || parts.map(p => p.pages).filter(Boolean).join(", "),
    language: str(pl && pl.language, 30) || "English",
    goals: arr(pl && pl.goals, 4).map(g => str(g, 200)).filter(Boolean),
    missions: arr(pl && pl.missions, 5).map(m => ({ name: str(m && m.name, 80), page: str(m && m.page, 40), theme: str(m && m.theme, 60), artefact: str(m && m.artefact, 60), focus: str(m && m.focus, 1500) })).filter(m => m.name && m.focus)
  };
  if (!plan.goals.length) plan.goals = ["Understand and remember the main ideas of " + plan.title];
  if (!plan.missions.length) throw { code: "no_plan", message: "Planning the missions failed. Please try again." };
  // 3. build missions, two at a time
  const built = new Array(plan.missions.length); let done = 0, next = 0;
  progress("build", `Building mission 1 of ${plan.missions.length}…`);
  const worker = async () => {
    while (next < plan.missions.length) {
      const i = next++, m = plan.missions[i];
      let r = null;
      for (let attempt = 0; attempt < 2 && !r; attempt++) {
        try { r = await ask(buildPrompt(subject, plan, m, content, countries), "default"); }
        catch (e) { if (attempt || e.code !== "invalid_json") throw e; }
      }
      built[i] = r; done++;
      progress("build", `Built ${done} of ${plan.missions.length} missions…`);
    }
  };
  await Promise.all([worker(), worker()]);
  return { plan, built, content };
}

// Assemble a clean chapter object from the pipeline result.
function assembleChapter(res, cid, subjectId, countries) {
  const { plan, built, content } = res;
  const goals = plan.goals.map((g, i) => ({ id: "g" + i, text: g }));
  const missions = [], questions = [];
  plan.missions.forEach((m, i) => {
    const mid = "m" + (i + 1), raw = built[i] || {};
    let steps = arr(raw.steps, 14).map(s => cleanStep(s, countries)).filter(Boolean);
    if (!steps.length || steps[0].k !== "story") steps.unshift({ k: "story", text: `Next exhibit: ${m.artefact || m.theme}! Let's learn about ${m.name}.` });
    if (steps[steps.length - 1].k !== "story") steps.push({ k: "story", text: "Great work! Now show what you know in the challenge." });
    const qs = arr(raw.questions, 14).map(q => cleanQuestion(q, countries, goals.length)).filter(Boolean);
    if (qs.length < 3) return;
    qs.forEach((q, k) => { q.id = `${cid}-${mid}-${k + 1}`; q.st = mid; q.g = "g" + q.g; questions.push(q); });
    missions.push({ id: mid, name: m.name, page: m.page, theme: m.theme || m.name, artefact: m.artefact || "Exhibit " + (i + 1), ink: INKS[i % INKS.length], steps });
  });
  if (!missions.length) throw { code: "no_missions", message: "The missions could not be built from these pages. Please try again." };
  missions.push({ id: "exam", name: "Final test", page: "All missions", theme: "The Museum Board", artefact: "Golden curator badge", ink: "#e0a100",
    steps: [{ k: "story", text: `The Board wants proof that you've mastered ${plan.title}. Mixed questions from every mission: fill the approval meter to 70% to earn the golden badge!` }] });
  return { id: cid, subject: subjectId, title: plan.title, pages: plan.pages, lang: langCode(plan.language) || "", goals, missions, questions, content: content.slice(0, 30000), createdAt: Date.now() };
}
