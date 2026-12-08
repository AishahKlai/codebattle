/**
 * Уроки Python: теория (каждый пример можно запустить прямо в уроке) + мини-квиз.
 * Разметка текста: `код`, **жирный**, абзацы через пустую строку, пункты списка начинаются с «• ».
 */
const code = (s) => s.raw[0].replace(/^\n/, '');

module.exports = {
  intro: {
    sections: [
      { h: 'Что такое программа',
        text: 'Программа — это список команд, которые компьютер выполняет **по порядку, сверху вниз**. Python читает файл построчно: одна строка — одна команда.\n\nСамая первая команда, которую учат все программисты, — вывод текста на экран. В Python это функция `print()`.',
        code: code`
print("Hello, World!")
print("Я учу Python на CodeBattle")
` },
      { h: 'print() умеет больше',
        text: 'В `print` можно передать несколько значений через запятую — они выведутся через пробел. Параметр `sep` меняет разделитель, а `end` — то, что печатается в конце (по умолчанию это перевод строки).',
        code: code`
print("Счёт:", 2, ":", 1)
print("a", "b", "c", sep="-")
print("без перевода строки", end=" ")
print("<- продолжение")
` },
      { h: 'Комментарии',
        text: 'Всё, что идёт после `#`, Python игнорирует. Комментарии пишут для людей: объясняют, **зачем** нужен код.\n\n• Строки текста пишутся в кавычках: "так" или \'так\'.\n• Числа пишутся без кавычек: `print(2 + 2)` выведет 4, а `print("2 + 2")` — текст 2 + 2.',
        code: code`
# это комментарий — он не выполняется
print(2 + 2)      # 4
print("2 + 2")    # текст
` },
    ],
    quiz: [
      { q: 'Что выведет код?', code: code`
print("A", "B", sep="")
`, options: ['A B', 'AB', 'A,B', 'Ошибка'], correct: 1, explain: 'sep="" — пустой разделитель, поэтому значения выводятся слитно.' },
      { q: 'Что выведет код?', code: code`
print("3 + 4")
`, options: ['7', '3 + 4', '"3 + 4"', 'Ошибка'], correct: 1, explain: 'В кавычках — это строка, Python печатает её как есть, без вычислений.' },
      { q: 'Какой символ начинает комментарий в Python?', options: ['//', '#', '--', '/*'], correct: 1, explain: 'В Python комментарий начинается с #. // — это комментарий в C++ и Java.' },
    ],
  },

  vars: {
    sections: [
      { h: 'Переменная — это коробка с именем',
        text: 'Переменная хранит значение под понятным именем. Знак `=` — это **присваивание**: «положи значение справа в коробку слева».\n\nВ Python не нужно заранее объявлять тип — он определяется автоматически по значению.',
        code: code`
name = "Аружан"
age = 19
height = 1.68
is_student = True
print(name, age, height, is_student)
` },
      { h: 'Основные типы',
        text: '• `int` — целые числа: 5, -12, 1000000\n• `float` — дробные: 3.14, -0.5\n• `str` — строки: "текст"\n• `bool` — логический: True или False\n\nФункция `type()` показывает тип значения.',
        code: code`
print(type(42))
print(type(3.14))
print(type("42"))
print(type(True))
` },
      { h: 'Преобразование типов',
        text: '`int("42")` превращает строку в число, `str(42)` — число в строку, `float("2.5")` — строку в дробное число. Это пригодится, когда будем читать ввод: `input()` всегда возвращает строку.',
        code: code`
a = "10"
b = "5"
print(a + b)            # склейка строк: 105
print(int(a) + int(b))  # сложение чисел: 15
x = 7
print("x = " + str(x))
` },
    ],
    quiz: [
      { q: 'Что выведет код?', code: code`
x = 5
x = x + 2
print(x)
`, options: ['5', '7', 'x + 2', 'Ошибка'], correct: 1, explain: 'Сначала вычисляется правая часть (5 + 2 = 7), потом результат кладётся в x.' },
      { q: 'Какой тип у значения "3.14"?', options: ['float', 'int', 'str', 'bool'], correct: 2, explain: 'Значение в кавычках — это строка (str), даже если внутри цифры.' },
      { q: 'Что выведет код?', code: code`
print("2" * 3)
`, options: ['6', '222', 'Ошибка', '2 2 2'], correct: 1, explain: 'Строка, умноженная на число, повторяется: "2" * 3 = "222".' },
    ],
  },

  input: {
    sections: [
      { h: 'Функция input()',
        text: '`input()` ждёт, пока пользователь введёт строку, и возвращает её. **Важно:** результат — всегда строка (str). Чтобы получить число, оберни в `int()`.\n\nВ задачах на платформе входные данные подаются автоматически — нажми ▶ и посмотри, что программа прочитала из поля «Ввод».',
        code: code`
name = input()
age = int(input())
print("Привет,", name)
print("Через год тебе будет", age + 1)
`, input: 'Данияр\n18' },
      { h: 'Несколько чисел в одной строке',
        text: 'Если числа введены через пробел, строку разбивают методом `split()`, а каждое значение превращают в число через `map(int, ...)`.',
        code: code`
a, b = map(int, input().split())
print("Сумма:", a + b)
print("Произведение:", a * b)
`, input: '6 7' },
      { h: 'Список чисел',
        text: 'Частый формат задач: в первой строке количество n, во второй — сами числа. `list(map(int, input().split()))` превращает строку в список чисел.\n\n**Совет:** в задачах не пиши подсказки вида `input("Введите число: ")` — проверяется только ответ. (На этой платформе подсказку мы просто игнорируем.)',
        code: code`
n = int(input())
nums = list(map(int, input().split()))
print("Прочитали", n, "чисел:", nums)
print("Сумма:", sum(nums))
`, input: '4\n10 20 30 40' },
    ],
    quiz: [
      { q: 'Пользователь ввёл 5. Что выведет код?', code: code`
x = input()
print(x * 2)
`, options: ['10', '55', 'Ошибка', '5 5'], correct: 1, explain: 'input() вернул строку "5", а строка * 2 = "55". Нужен int(input()).' },
      { q: 'Как прочитать два целых числа из одной строки?', options: ['a, b = input()', 'a, b = int(input())', 'a, b = map(int, input().split())', 'a, b = input().int()'], correct: 2, explain: 'split() делит строку по пробелам, map(int, ...) превращает каждую часть в число.' },
      { q: 'Какого типа значение возвращает input()?', options: ['int', 'Зависит от того, что ввели', 'str', 'list'], correct: 2, explain: 'input() всегда возвращает строку.' },
    ],
  },

  math: {
    sections: [
      { h: 'Арифметические операторы',
        text: '• `+ - *` — как в математике\n• `/` — обычное деление, результат всегда float: 7 / 2 = 3.5\n• `//` — целочисленное деление: 7 // 2 = 3\n• `%` — остаток от деления: 7 % 2 = 1\n• `**` — степень: 2 ** 10 = 1024',
        code: code`
print(7 / 2)
print(7 // 2)
print(7 % 2)
print(2 ** 10)
` },
      { h: 'Остаток от деления — суперсила',
        text: 'С помощью `%` и `//` удобно работать с цифрами числа: `n % 10` — последняя цифра, `n // 10` — число без последней цифры. Ещё `%` проверяет делимость: если `n % k == 0`, то n делится на k.',
        code: code`
n = 2026
print("последняя цифра:", n % 10)
print("без последней:", n // 10)
print("делится на 2?", n % 2 == 0)
` },
      { h: 'Приоритет и модуль math',
        text: 'Сначала выполняется `**`, потом `* / // %`, потом `+ -`. Скобки меняют порядок. Для корня и других функций подключи модуль `math`.',
        code: code`
import math
print(2 + 3 * 4)
print((2 + 3) * 4)
print(math.sqrt(16))
print(round(3.14159, 2))
print(abs(-5), max(3, 9), min(3, 9))
` },
    ],
    quiz: [
      { q: 'Что выведет код?', code: code`
print(17 // 5, 17 % 5)
`, options: ['3 2', '3.4 2', '3 3', '2 3'], correct: 0, explain: '17 = 5 · 3 + 2: целая часть 3, остаток 2.' },
      { q: 'Что выведет код?', code: code`
print(2 ** 3 ** 2)
`, options: ['64', '512', '36', '12'], correct: 1, explain: 'Степень вычисляется справа налево: 2 ** (3 ** 2) = 2 ** 9 = 512.' },
      { q: 'Что выведет print(10 / 2)?', options: ['5', '5.0', '5,0', 'Ошибка'], correct: 1, explain: 'Оператор / в Python всегда даёт float, даже если делится нацело.' },
    ],
  },

  if: {
    sections: [
      { h: 'if / else',
        text: 'Условие позволяет выполнить код, только если оно истинно. После условия ставится **двоеточие**, а код внутри — с **отступом в 4 пробела**. Отступ в Python — это часть синтаксиса!',
        code: code`
age = int(input())
if age >= 18:
    print("Доступ разрешён")
else:
    print("Доступ запрещён")
`, input: '20' },
      { h: 'elif — несколько вариантов',
        text: 'Когда вариантов больше двух, используй `elif` (сокращение от else if). Python проверяет условия сверху вниз и выполняет **первое** истинное.',
        code: code`
score = int(input())
if score >= 90:
    print("Отлично")
elif score >= 70:
    print("Хорошо")
elif score >= 50:
    print("Удовлетворительно")
else:
    print("Нужно подтянуть")
`, input: '75' },
      { h: 'Операторы сравнения',
        text: '`==` равно, `!=` не равно, `<`, `>`, `<=`, `>=`. **Не путай** `=` (присваивание) и `==` (сравнение)! Результат сравнения — True или False.',
        code: code`
x = 10
print(x == 10)
print(x != 10)
print(5 < x <= 10)   # в Python можно писать цепочкой
` },
    ],
    quiz: [
      { q: 'Что выведет код?', code: code`
x = 7
if x > 5:
    print("A")
elif x > 3:
    print("B")
else:
    print("C")
`, options: ['A', 'B', 'A B', 'C'], correct: 0, explain: 'Выполняется только первая истинная ветка. x > 5 — истина, остальные не проверяются.' },
      { q: 'Чем отличаются = и ==?', options: ['Ничем', '= сравнивает, == присваивает', '= присваивает, == сравнивает', '== работает только со строками'], correct: 2, explain: '= кладёт значение в переменную, == проверяет равенство.' },
      { q: 'Что выведет код?', code: code`
n = 0
if n:
    print("да")
else:
    print("нет")
`, options: ['да', 'нет', 'Ошибка', '0'], correct: 1, explain: 'Число 0 считается ложным (False), любое другое число — истинным.' },
    ],
  },

  logic: {
    sections: [
      { h: 'and, or, not',
        text: '• `a and b` — истинно, если **оба** истинны\n• `a or b` — истинно, если **хотя бы одно** истинно\n• `not a` — меняет True на False и наоборот',
        code: code`
age = 20
has_ticket = True
print(age >= 18 and has_ticket)
print(age < 12 or age > 60)
print(not has_ticket)
` },
      { h: 'Сложные условия',
        text: 'Условия можно комбинировать. Чтобы не запутаться, ставь **скобки**. Пример: проверка, что число в диапазоне и при этом чётное.',
        code: code`
n = int(input())
if (1 <= n <= 100) and n % 2 == 0:
    print("чётное от 1 до 100")
elif n < 1 or n > 100:
    print("вне диапазона")
else:
    print("нечётное от 1 до 100")
`, input: '42' },
      { h: 'Тернарный оператор',
        text: 'Короткая запись if/else в одну строку: `значение1 if условие else значение2`. Удобно для ответов YES/NO.',
        code: code`
x = int(input())
print("YES" if x % 3 == 0 else "NO")
`, input: '9' },
    ],
    quiz: [
      { q: 'Что выведет код?', code: code`
print(True and not False)
`, options: ['True', 'False', 'Ошибка', 'None'], correct: 0, explain: 'not False = True, а True and True = True.' },
      { q: 'Когда (a or b) ложно?', options: ['Когда a ложно', 'Когда b ложно', 'Когда оба ложны', 'Никогда'], correct: 2, explain: 'or истинно, если истинно хотя бы одно. Ложно — только если ложны оба.' },
      { q: 'Что выведет код?', code: code`
x = 15
print(x > 10 and x % 2 == 0)
`, options: ['True', 'False', '15', 'Ошибка'], correct: 1, explain: 'x > 10 — истина, но 15 нечётное, поэтому and даёт False.' },
    ],
  },

  while: {
    sections: [
      { h: 'Цикл while',
        text: '`while условие:` повторяет тело цикла, **пока** условие истинно. Внутри цикла что-то обязательно должно меняться, иначе цикл никогда не закончится (бесконечный цикл).',
        code: code`
i = 1
while i <= 5:
    print("шаг", i)
    i += 1        # то же, что i = i + 1
print("готово")
` },
      { h: 'Цикл по цифрам числа',
        text: 'Классический приём: пока число больше нуля, берём последнюю цифру `n % 10` и отрезаем её `n //= 10`.',
        code: code`
n = int(input())
total = 0
while n > 0:
    total += n % 10
    n //= 10
print("сумма цифр:", total)
`, input: '2026' },
      { h: 'break и continue',
        text: '`break` немедленно выходит из цикла, `continue` переходит к следующей итерации. Конструкция `while True:` + `break` — частый способ написать цикл «до тех пор, пока не…».',
        code: code`
x = 1
while True:
    x *= 2
    if x > 100:
        break
print("первая степень двойки больше 100:", x)
` },
    ],
    quiz: [
      { q: 'Сколько раз выполнится print?', code: code`
i = 0
while i < 3:
    print(i)
    i += 1
`, options: ['2', '3', '4', 'Бесконечно'], correct: 1, explain: 'i принимает значения 0, 1, 2. При i = 3 условие ложно.' },
      { q: 'Что произойдёт?', code: code`
i = 0
while i < 3:
    print(i)
`, options: ['Выведет 0 1 2', 'Ошибка', 'Бесконечный цикл', 'Ничего не выведет'], correct: 2, explain: 'i не меняется — условие всегда истинно.' },
      { q: 'Что делает break?', options: ['Пропускает итерацию', 'Выходит из цикла', 'Останавливает программу', 'Перезапускает цикл'], correct: 1, explain: 'break сразу выходит из ближайшего цикла.' },
    ],
  },

  for: {
    sections: [
      { h: 'for и range',
        text: '`for i in range(n)` перебирает числа 0, 1, …, n-1. `range(a, b)` — от a до b-1 (**b не входит!**), `range(a, b, step)` — с шагом.',
        code: code`
for i in range(5):
    print(i, end=" ")
print()
for i in range(1, 11, 3):
    print(i, end=" ")
print()
for i in range(10, 0, -2):
    print(i, end=" ")
` },
      { h: 'Накопление суммы',
        text: 'Чтобы посчитать сумму или количество, заводят переменную-накопитель **до** цикла, а внутри цикла её увеличивают.',
        code: code`
n = int(input())
total = 0
count_even = 0
for i in range(1, n + 1):
    total += i
    if i % 2 == 0:
        count_even += 1
print("сумма:", total, "чётных:", count_even)
`, input: '10' },
      { h: 'for по строке и вложенные циклы',
        text: '`for` умеет перебирать любые коллекции: символы строки, элементы списка. Цикл внутри цикла называется **вложенным**.',
        code: code`
for ch in "Py":
    print(ch)
for i in range(1, 4):
    for j in range(1, 4):
        print(i * j, end="\t")
    print()
` },
    ],
    quiz: [
      { q: 'Что выведет код?', code: code`
print(list(range(2, 8, 2)))
`, options: ['[2, 4, 6, 8]', '[2, 4, 6]', '[4, 6, 8]', '[2, 8]'], correct: 1, explain: 'range останавливается ДО 8: 2, 4, 6.' },
      { q: 'Чему будет равно s?', code: code`
s = 0
for i in range(4):
    s += i
`, options: ['10', '6', '4', '0'], correct: 1, explain: '0 + 1 + 2 + 3 = 6. range(4) не включает 4.' },
      { q: 'Сколько раз выполнится внутренний print?', code: code`
for i in range(3):
    for j in range(2):
        print(i, j)
`, options: ['5', '6', '3', '2'], correct: 1, explain: 'Внешний цикл — 3 раза, внутренний — по 2 раза: 3 · 2 = 6.' },
    ],
  },

  strings: {
    sections: [
      { h: 'Индексы и срезы',
        text: 'Строка — это последовательность символов. `s[0]` — первый символ, `s[-1]` — последний, `len(s)` — длина. Срез `s[a:b]` берёт символы с a по b-1, а `s[::-1]` разворачивает строку.',
        code: code`
s = "CodeBattle"
print(s[0], s[-1], len(s))
print(s[0:4])
print(s[4:])
print(s[::-1])
` },
      { h: 'Полезные методы',
        text: '• `upper()` / `lower()` — регистр\n• `replace(a, b)` — замена\n• `find(x)` — позиция подстроки (-1, если нет)\n• `count(x)` — сколько раз встречается\n• `split()` / `" ".join(list)` — разбить и склеить\n\nСтроки **неизменяемы**: методы возвращают новую строку.',
        code: code`
s = "Hello World"
print(s.upper(), s.lower())
print(s.replace("World", "Python"))
print(s.find("World"), s.count("o"))
words = s.split()
print(words, "-".join(words))
` },
      { h: 'Перебор символов',
        text: 'Перебирая строку циклом, можно считать буквы, цифры, гласные. Методы `isdigit()`, `isalpha()`, `isupper()` проверяют тип символа.',
        code: code`
s = input()
digits = letters = 0
for ch in s:
    if ch.isdigit():
        digits += 1
    elif ch.isalpha():
        letters += 1
print("букв:", letters, "цифр:", digits)
`, input: 'Python 3.12 rocks' },
    ],
    quiz: [
      { q: 'Что выведет код?', code: code`
s = "python"
print(s[1:4])
`, options: ['pyt', 'yth', 'ytho', 'thon'], correct: 1, explain: 'Символы с индексами 1, 2, 3: y, t, h.' },
      { q: 'Что выведет код?', code: code`
s = "abc"
s.upper()
print(s)
`, options: ['ABC', 'abc', 'Abc', 'Ошибка'], correct: 1, explain: 'Строки неизменяемы: upper() вернул новую строку, но мы её не сохранили.' },
      { q: 'Что вернёт "banana".find("x")?', options: ['0', 'None', '-1', 'Ошибка'], correct: 2, explain: 'find возвращает -1, если подстрока не найдена.' },
    ],
  },

  arrays: {
    sections: [
      { h: 'Списки',
        text: 'Список (`list`) хранит много значений по порядку. Индексация как у строк: с нуля. В отличие от строк, список **можно менять**.',
        code: code`
nums = [5, 3, 8, 1]
print(nums[0], nums[-1], len(nums))
nums[1] = 100
nums.append(7)
print(nums)
` },
      { h: 'Встроенные функции и методы',
        text: '`sum`, `min`, `max`, `sorted` работают со списками. `list.sort()` сортирует сам список, а `sorted(list)` возвращает **новый** отсортированный.',
        code: code`
a = [4, 1, 3, 2]
print(sum(a), min(a), max(a))
print(sorted(a), a)
a.sort(reverse=True)
print(a)
print(3 in a, a.index(3))
` },
      { h: 'Обход списка',
        text: 'Перебирать можно элементы (`for x in a`) или индексы (`for i in range(len(a))`). `enumerate` даёт сразу и индекс, и значение.',
        code: code`
a = list(map(int, input().split()))
for i, x in enumerate(a):
    print(f"a[{i}] = {x}")
squares = [x * x for x in a]   # генератор списка
print(squares)
`, input: '2 4 6' },
    ],
    quiz: [
      { q: 'Что выведет код?', code: code`
a = [1, 2, 3]
b = a
b.append(4)
print(len(a))
`, options: ['3', '4', 'Ошибка', '7'], correct: 1, explain: 'b = a не копирует список: обе переменные указывают на один и тот же объект.' },
      { q: 'Что выведет код?', code: code`
nums = [3, 1, 2]
print(sorted(nums), nums)
`, options: ['[1, 2, 3] [1, 2, 3]', '[1, 2, 3] [3, 1, 2]', 'None [1, 2, 3]', '[3, 2, 1] [3, 1, 2]'], correct: 1, explain: 'sorted() возвращает новый список, исходный не меняется.' },
      { q: 'Какой индекс у последнего элемента списка a?', options: ['len(a)', 'len(a) - 1', '-0', '1'], correct: 1, explain: 'Индексы с нуля, поэтому последний — len(a) - 1 (или просто -1).' },
    ],
  },

  funcs: {
    sections: [
      { h: 'Объявление функции',
        text: 'Функция — это именованный кусок кода, который можно вызывать много раз. Объявляется словом `def`, результат возвращается через `return`.',
        code: code`
def square(x):
    return x * x

def greet(name):
    print("Привет,", name)

print(square(7))
greet("Алихан")
` },
      { h: 'Параметры и значения по умолчанию',
        text: 'Функция может принимать несколько параметров, а у некоторых может быть значение по умолчанию. `return` сразу завершает функцию. Функция без `return` возвращает `None`.',
        code: code`
def power(base, exp=2):
    return base ** exp

def sign(x):
    if x > 0:
        return "+"
    if x < 0:
        return "-"
    return "0"

print(power(3), power(2, 10))
print(sign(-5), sign(0))
` },
      { h: 'Локальные переменные',
        text: 'Переменные, созданные внутри функции, **локальные**: они не видны снаружи. Это защищает программу от случайных конфликтов имён.',
        code: code`
def count_vowels(s):
    count = 0
    for ch in s.lower():
        if ch in "aeiou":
            count += 1
    return count

print(count_vowels("Programming Is Fun"))
` },
    ],
    quiz: [
      { q: 'Что выведет код?', code: code`
def f(x):
    x * 2

print(f(5))
`, options: ['10', '5', 'None', 'Ошибка'], correct: 2, explain: 'Функция ничего не возвращает (нет return), поэтому результат — None.' },
      { q: 'Что выведет код?', code: code`
def f(a, b=10):
    return a + b

print(f(1), f(1, 2))
`, options: ['11 3', '1 3', '11 12', 'Ошибка'], correct: 0, explain: 'f(1) использует b = 10 → 11; f(1, 2) → 3.' },
      { q: 'Какое слово объявляет функцию в Python?', options: ['function', 'func', 'def', 'void'], correct: 2, explain: 'def — от define (определить).' },
    ],
  },

  maps: {
    sections: [
      { h: 'Словарь dict',
        text: 'Словарь хранит пары **ключ → значение**. Доступ по ключу очень быстрый, независимо от размера словаря.',
        code: code`
phones = {"alice": "123", "bob": "456"}
print(phones["alice"])
phones["carl"] = "789"
print(len(phones), phones)
print("bob" in phones)
` },
      { h: 'Безопасное чтение',
        text: 'Обращение к несуществующему ключу через `d[key]` вызывает **KeyError**. Метод `d.get(key, default)` вернёт значение по умолчанию.',
        code: code`
d = {"a": 1}
print(d.get("a", 0), d.get("z", 0))
counts = {}
for ch in "hello":
    counts[ch] = counts.get(ch, 0) + 1
print(counts)
` },
      { h: 'Перебор словаря',
        text: '`for k in d` перебирает ключи, `d.items()` — пары. Чтобы вывести ключи по алфавиту, используй `sorted(d)`.',
        code: code`
scores = {"Dana": 90, "Arman": 75, "Bek": 82}
for name in sorted(scores):
    print(name, scores[name])
best = max(scores, key=scores.get)
print("лучший:", best)
` },
    ],
    quiz: [
      { q: 'Что выведет код?', code: code`
d = {"a": 1}
print(d.get("b", 0) + len(d))
`, options: ['KeyError', '1', '2', '0'], correct: 1, explain: 'get вернёт 0 для отсутствующего ключа, len(d) = 1.' },
      { q: 'Что произойдёт при d["x"], если ключа "x" нет?', options: ['Вернётся None', 'Вернётся 0', 'KeyError', 'Создастся ключ'], correct: 2, explain: 'Чтение несуществующего ключа через [] вызывает KeyError.' },
      { q: 'Что выведет код?', code: code`
d = {"x": 1, "x": 2}
print(d)
`, options: ["{'x': 1, 'x': 2}", "{'x': 2}", "{'x': 1}", 'Ошибка'], correct: 1, explain: 'Ключи уникальны: второе значение перезаписывает первое.' },
    ],
  },

  recursion: {
    sections: [
      { h: 'Функция вызывает сама себя',
        text: 'Рекурсия — это когда функция решает задачу, вызывая **себя же** для задачи поменьше. Обязательно нужен **базовый случай** — момент, когда рекурсия останавливается.',
        code: code`
def countdown(n):
    if n == 0:          # базовый случай
        print("Старт!")
        return
    print(n)
    countdown(n - 1)    # рекурсивный вызов

countdown(3)
` },
      { h: 'Факториал и Фибоначчи',
        text: 'n! = n · (n-1)!, а 0! = 1. Числа Фибоначчи: F(n) = F(n-1) + F(n-2). Обе формулы — готовая рекурсия. Открой этот код в дебаггере и посмотри, как растёт **стек вызовов**.',
        code: code`
def fact(n):
    if n == 0:
        return 1
    return n * fact(n - 1)

def fib(n):
    if n < 2:
        return n
    return fib(n - 1) + fib(n - 2)

print(fact(5), fib(10))
` },
      { h: 'Когда рекурсия ломается',
        text: 'Без базового случая (или если до него не дойти) функция вызывает себя бесконечно, и Python останавливает её с ошибкой **RecursionError**. Совет: всегда сначала пиши базовый случай, потом рекурсивный шаг.',
        code: code`
def digits_sum(n):
    if n < 10:
        return n
    return n % 10 + digits_sum(n // 10)

print(digits_sum(98765))
` },
    ],
    quiz: [
      { q: 'Что выведет код?', code: code`
def f(n):
    if n == 0:
        return 0
    return n + f(n - 1)

print(f(4))
`, options: ['4', '10', '24', 'RecursionError'], correct: 1, explain: '4 + 3 + 2 + 1 + 0 = 10.' },
      { q: 'Что обязательно нужно рекурсивной функции?', options: ['Цикл', 'Базовый случай', 'Глобальная переменная', 'Два параметра'], correct: 1, explain: 'Без базового случая рекурсия не остановится.' },
      { q: 'Какую ошибку выдаст Python при бесконечной рекурсии?', options: ['IndexError', 'TimeoutError', 'RecursionError', 'StackError'], correct: 2, explain: 'Python ограничивает глубину рекурсии и выбрасывает RecursionError.' },
    ],
  },

  oop: {
    sections: [
      { h: 'Класс — это чертёж',
        text: 'Класс описывает новый тип данных: какие у объекта есть **поля** (данные) и **методы** (действия). `__init__` — конструктор, вызывается при создании объекта. `self` — ссылка на сам объект.',
        code: code`
class Dog:
    def __init__(self, name, age):
        self.name = name
        self.age = age

    def bark(self):
        return self.name + ": Гав!"

rex = Dog("Рекс", 3)
print(rex.name, rex.age)
print(rex.bark())
` },
      { h: 'Объекты хранят состояние',
        text: 'Каждый объект — отдельный экземпляр со своими значениями полей. Методы меняют состояние объекта. Это и есть **инкапсуляция**: данные и действия над ними — вместе.',
        code: code`
class Counter:
    def __init__(self):
        self.value = 0

    def inc(self, step=1):
        self.value += step

a = Counter()
b = Counter()
a.inc(); a.inc(); b.inc(10)
print(a.value, b.value)
` },
      { h: 'Наследование',
        text: 'Класс может **наследовать** другой: получает все его поля и методы и может их переопределить. Так строят иерархии: Животное → Кошка, Собака.',
        code: code`
class Animal:
    def __init__(self, name):
        self.name = name
    def speak(self):
        return "..."

class Cat(Animal):
    def speak(self):
        return "Мяу"

for a in [Animal("Некто"), Cat("Барсик")]:
    print(a.name, "говорит", a.speak())
` },
    ],
    quiz: [
      { q: 'Как называется метод-конструктор в Python?', options: ['constructor', '__init__', 'new', 'init'], correct: 1, explain: '__init__ вызывается автоматически при создании объекта.' },
      { q: 'Что выведет код?', code: code`
class A:
    def __init__(self):
        self.x = 1

a = A()
b = A()
a.x = 5
print(b.x)
`, options: ['5', '1', 'Ошибка', 'None'], correct: 1, explain: 'У каждого объекта свои поля: изменение a.x не влияет на b.x.' },
      { q: 'Что такое self?', options: ['Имя класса', 'Ссылка на текущий объект', 'Глобальная переменная', 'Ключевое слово для наследования'], correct: 1, explain: 'self — первый параметр методов, через него объект обращается к своим полям.' },
    ],
  },
};
