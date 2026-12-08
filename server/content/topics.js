/**
 * 14 базовых тем курса. Одинаковы для Python, C++ и Java, поэтому студент
 * может сравнить, как одна и та же идея выглядит в разных языках.
 */
module.exports = [
  { id: 'intro',     n: 1,  icon: 'fa-terminal',          title: 'Первая программа и вывод',     goal: 'Как устроена программа и как напечатать текст на экран' },
  { id: 'vars',      n: 2,  icon: 'fa-box',               title: 'Переменные и типы данных',     goal: 'Целые и дробные числа, строки, логический тип' },
  { id: 'input',     n: 3,  icon: 'fa-keyboard',          title: 'Ввод данных',                  goal: 'Читаем числа и строки, которые вводит пользователь' },
  { id: 'math',      n: 4,  icon: 'fa-calculator',        title: 'Арифметика и операторы',       goal: 'Деление, остаток, приоритет операций, библиотека math' },
  { id: 'if',        n: 5,  icon: 'fa-code-branch',       title: 'Условия if / else',            goal: 'Программа принимает решения' },
  { id: 'logic',     n: 6,  icon: 'fa-circle-half-stroke', title: 'Логические операторы',        goal: 'И, ИЛИ, НЕ и сложные условия' },
  { id: 'while',     n: 7,  icon: 'fa-rotate',            title: 'Цикл while',                   goal: 'Повторяем действия, пока выполняется условие' },
  { id: 'for',       n: 8,  icon: 'fa-repeat',            title: 'Цикл for',                     goal: 'Перебор чисел и счётчики' },
  { id: 'strings',   n: 9,  icon: 'fa-font',              title: 'Строки',                       goal: 'Символы, длина, срезы, поиск и замена' },
  { id: 'arrays',    n: 10, icon: 'fa-table-cells',       title: 'Массивы и списки',             goal: 'Храним много значений в одной переменной' },
  { id: 'funcs',     n: 11, icon: 'fa-cube',              title: 'Функции',                      goal: 'Разбиваем программу на понятные части' },
  { id: 'maps',      n: 12, icon: 'fa-book',              title: 'Словари (ключ → значение)',    goal: 'dict / map / HashMap: быстрый поиск по ключу' },
  { id: 'recursion', n: 13, icon: 'fa-infinity',          title: 'Рекурсия',                     goal: 'Функция, которая вызывает сама себя' },
  { id: 'oop',       n: 14, icon: 'fa-shapes',            title: 'Классы и объекты (ООП)',       goal: 'Свои типы данных: поля и методы' },
];
