/**
 * LLM-«мозг» (Claude API). Включается флагом --brain llm и переменной ANTHROPIC_API_KEY.
 *
 * Здесь у агента НЕТ доступа к ответам и эталонам: он видит только то, что платформа
 * показывает студенту (текст урока, вопрос, условие, открытые тесты, вердикт судьи),
 * и сам пишет код. Память ученика — его собственные конспекты уроков.
 *
 * Переменные окружения:
 *   ANTHROPIC_API_KEY   ключ API (обязательно)
 *   CB_MODEL            модель, по умолчанию claude-haiku-5-5 (дёшево для класса из 10–20 агентов)
 *   ANTHROPIC_BASE_URL_CB  другой адрес API, например для прокси (необязательно)
 */
const MODEL = process.env.CB_MODEL || 'claude-haiku-5-5';
const BASE = (process.env.ANTHROPIC_BASE_URL_CB || 'https://api.anthropic.com').replace(/\/$/, '');

async function ask(system, user, maxTokens = 700) {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) throw new Error('Для --brain llm нужен ANTHROPIC_API_KEY');
  for (let attempt = 0; attempt < 4; attempt++) {
    const res = await fetch(`${BASE}/v1/messages`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: MODEL, max_tokens: maxTokens, system, messages: [{ role: 'user', content: user }] }),
    });
    if (res.status === 429 || res.status >= 500) { await new Promise((r) => setTimeout(r, 1500 * (attempt + 1))); continue; }
    const j = await res.json();
    if (!res.ok) throw new Error(`Claude API: ${j.error ? j.error.message : res.status}`);
    return j.content.filter((c) => c.type === 'text').map((c) => c.text).join('\n');
  }
  throw new Error('Claude API недоступен (повторы исчерпаны)');
}

const LN = { python: 'Python', cpp: 'C++', java: 'Java' };
const FENCE = { python: 'python', cpp: 'cpp', java: 'java' };
const codeOf = (text) => {
  const m = text.match(/```(?:python|py|cpp|c\+\+|java)?\s*\n([\s\S]*?)```/);
  return (m ? m[1] : text).replace(/\s+$/, '') + '\n';
};

const strip = (s) => String(s || '').replace(/\*\*/g, '').replace(/`/g, '');

class LlmBrain {
  constructor(profile) {
    this.p = profile;
    this.kind = 'llm';
    this.lang = profile.lang || 'python';
    const L = LN[this.lang];
    const F = FENCE[this.lang];
    this.fence = F;
    this.notes = {};        // topic -> конспект, написанный самим агентом
    this.hints = {};        // topic -> подсказки преподавателя
    this.last = {};         // taskId -> последний код и вердикт
    this.learned = new Set();
    const level = profile.pInit < 0.1 ? 'никогда не программировал(а)' : `видел(а) пару видео про ${L}, но сам(а) почти ничего не писал(а)`;
    this.system = `Ты играешь роль студента-новичка по имени ${profile.name}. Ты ${level}. ` +
      `Ты учишься на платформе CodeBattle языку ${L}. Ты знаешь о ${L} ТОЛЬКО то, что записано в твоих конспектах ниже. ` +
      (this.lang === 'java' ? 'Программа всегда в классе Main. ' : '') +
      'Не используй конструкции, которых нет в конспектах. Пиши так, как написал бы настоящий новичок; ошибаться нормально. ' +
      'Отвечай коротко и по-русски.';
  }

  knows(topic) { return this.learned.has(topic); }
  mastery() { return this.learned.size; }
  memory() {
    const all = Object.entries(this.notes).map(([t, n]) => `[${t}] ${n}`).join('\n');
    return all ? `Мои конспекты:\n${all}` : 'Конспектов пока нет.';
  }

  /** Урок: агент читает теорию и пишет себе короткий конспект. */
  async study(topic, sections) {
    const text = sections.map((s) => `## ${s.h}\n${strip(s.text)}\n${s.code}`).join('\n\n');
    this.notes[topic] = (await ask(this.system, `Прочитай урок и запиши конспект из 3–5 пунктов своими словами.\n\n${text}`, 400)).slice(0, 900);
  }
  readExample() { return false; }
  reread() { return false; }

  async answerQuiz(q, topic) {
    const opts = q.options.map((o, i) => `${i + 1}) ${o.text}`).join('\n');
    const out = await ask(this.system, `${this.memory()}\n\nВопрос квиза: ${q.question}\n${q.code ? `Код:\n${q.code}\n` : ''}Варианты:\n${opts}\n\nОтветь ТОЛЬКО номером варианта.`, 20);
    const n = Number((out.match(/\d+/) || ['1'])[0]) - 1;
    return (q.options[Math.max(0, Math.min(q.options.length - 1, n))] || q.options[0]).id;
  }
  afterQuiz() { return false; }

  async writeCode(task, topic) {
    const prev = this.last[task.id];
    const hints = (this.hints[topic] || []).map((h) => `- ${h}`).join('\n');
    const prompt = `${this.memory()}\n\nЗадача «${task.title}»:\n${task.description}\n\n` +
      `Пример теста: ввод ${JSON.stringify(task.tests[0] ? task.tests[0].input : '')}, ожидаемый вывод ${JSON.stringify(task.tests[0] ? task.tests[0].expected : '')}\n` +
      (prev ? `\nМоя прошлая попытка:\n\`\`\`${this.fence}\n${prev.code}\`\`\`\nВердикт судьи: ${prev.verdict}. ${prev.error || ''}\n` : '') +
      (hints ? `\nПодсказки преподавателя:\n${hints}\n` : '') +
      '\nСначала одной строкой напиши, что собираешься сделать, затем код в блоке ```' + this.fence + '```.';
    const out = await ask(this.system, prompt, 900);
    return { code: codeOf(out), plan: out.split('\n')[0].slice(0, 120) };
  }

  afterSubmit(topic, accepted, info) {
    if (info) this.last[info.id] = info;
    if (accepted) this.learned.add(topic);
    return accepted;
  }

  receiveHint(topic, text) { (this.hints[topic] = this.hints[topic] || []).push(text); return false; }
  arenaPractice() { return false; }

  async duelQuiz(q) {
    const opts = q.options.map((o, i) => `${i + 1}) ${o}`).join('\n');
    const out = await ask(this.system, `${this.memory()}\n\n${q.question}\n${q.code || ''}\n${opts}\nОтветь только номером.`, 20);
    return Math.max(0, Math.min(q.options.length - 1, Number((out.match(/\d+/) || ['1'])[0]) - 1));
  }

  async duelCode(task) {
    if (task.type === 'debug') {
      const out = await ask(this.system, `${this.memory()}\n\nВ коде есть баг. ${task.description}\n\`\`\`${this.fence}\n${task.code}\`\`\`\n` +
        'Первой строкой напиши «Строка N» — номер строки с багом, затем исправленный код в блоке ```' + this.fence + '```.', 700);
      return { line: Number((out.match(/Строка\s*(\d+)/i) || [0, 1])[1]), code: codeOf(out) };
    }
    const r = await this.writeCode(task, null);
    return { code: r.code };
  }
}

/** Подсказка преподавателя-ИИ: объяснить ошибку, НЕ выдавая решения (принцип CodeHelp / CodeAid). */
async function teacherHint({ student, lang = 'python', task, code, verdict, error, platformHints }) {
  const system = `Ты — преподаватель ${LN[lang]} на платформе CodeBattle.` + ' Помогаешь новичкам, но НИКОГДА не даёшь готового решения ' +
    'и не пишешь исправленный код целиком. Объясни, в чём ошибка, и задай наводящий вопрос. 2–3 предложения, по-русски.';
  const user = `Студент ${student} решает задачу «${task.title}»: ${task.description}\n` +
    `Его код:\n\`\`\`${FENCE[lang]}\n${code || '(нет)'}\`\`\`\nВердикт: ${verdict || '—'}. ${error || ''}\n` +
    `Подсказки к задаче из курса: ${(platformHints || []).join(' | ')}`;
  return (await ask(system, user, 250)).trim();
}

module.exports = { LlmBrain, teacherHint, ask, MODEL };
