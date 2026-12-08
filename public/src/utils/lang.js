/** Описание трёх языков для интерфейса. */
export const LANG = {
  python: { name: 'Python', cls: 'lang-py', icon: '<i class="fa-brands fa-python"></i>', file: 'solution.py', mode: 'python',
            sample: 'name = input()\nprint(f"Привет, {name}!")', note: 'Простой синтаксис — лучший первый язык. Есть пошаговый дебаггер.' },
  cpp:    { name: 'C++', cls: 'lang-cpp', icon: '<span class="cpp-logo">C++</span>', file: 'main.cpp', mode: 'cpp',
            sample: 'string name;\ncin >> name;\ncout << "Привет, " << name << "!";', note: 'Скорость и контроль над памятью. Язык олимпиад.' },
  java:   { name: 'Java', cls: 'lang-java', icon: '<i class="fa-brands fa-java"></i>', file: 'Main.java', mode: 'java',
            sample: 'String name = in.next();\nSystem.out.println("Привет, " + name + "!");', note: 'Строгая типизация и ООП. Android и энтерпрайз.' },
};
export const LANG_KEYS = Object.keys(LANG);

/** Иконка + название (у C++ логотип и есть название — не дублируем). */
export const langLabel = (l) => (l === 'cpp' ? LANG[l].icon : `${LANG[l].icon} ${LANG[l].name}`);
export const langBadge = (l) => `<span class="lang-badge ${LANG[l].cls}">${langLabel(l)}</span>`;
export const fileIcon = (l) => `<span class="${LANG[l].cls}">${l === 'cpp' ? '<i class="fa-solid fa-file-code"></i>' : LANG[l].icon}</span>`;

export const ROLE = {
  student: { name: 'Студент', cls: 'role-student', icon: 'fa-user-graduate' },
  teacher: { name: 'Преподаватель', cls: 'role-teacher', icon: 'fa-chalkboard-user' },
  admin:   { name: 'Администратор', cls: 'role-admin', icon: 'fa-user-shield' },
};
export const roleBadge = (r) => `<span class="role-badge ${ROLE[r].cls}"><i class="fa-solid ${ROLE[r].icon}"></i> ${ROLE[r].name}</span>`;

export const TYPE_LABEL = { quiz: 'Quiz', debug: 'Debug', race: 'Code Race', boss: 'Boss', practice: 'Практика' };
