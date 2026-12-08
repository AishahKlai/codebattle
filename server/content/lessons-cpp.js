/**
 * Уроки C++: теория (каждый пример — полная программа, её можно запустить) + мини-квиз.
 */
const code = (s) => s.raw[0].replace(/^\n/, '');

module.exports = {
  intro: {
    sections: [
      { h: 'Структура программы на C++',
        text: 'Программа на C++ начинается с функции `main()` — это точка входа. `#include <iostream>` подключает библиотеку ввода-вывода, а `using namespace std;` позволяет писать `cout` вместо `std::cout`.\n\nКаждая команда заканчивается **точкой с запятой** `;`.',
        code: code`
#include <iostream>
using namespace std;

int main() {
    cout << "Hello, World!" << endl;
    cout << "Я учу C++ на CodeBattle" << endl;
    return 0;
}
` },
      { h: 'Поток вывода cout',
        text: 'Оператор `<<` «отправляет» значения в поток вывода. Их можно соединять цепочкой. `endl` — перевод строки (можно также `"\\n"`). Пробелы между значениями C++ сам не ставит!',
        code: code`
#include <iostream>
using namespace std;

int main() {
    cout << "Счёт: " << 2 << ":" << 1 << endl;
    cout << 1 << 2 << 3 << endl;      // 123 — без пробелов
    cout << 1 << " " << 2 << "\n";
    return 0;
}
` },
      { h: 'Комментарии и компиляция',
        text: '`//` — комментарий до конца строки, `/* ... */` — многострочный. C++ — **компилируемый** язык: сначала компилятор g++ превращает код в программу, и только потом она запускается. Ошибки синтаксиса находятся ещё на этапе компиляции (Compile Error).',
        code: code`
#include <iostream>
using namespace std;

int main() {
    // однострочный комментарий
    /* многострочный
       комментарий */
    cout << 2 + 2 << endl;     // 4
    cout << "2 + 2" << endl;   // текст
    return 0;
}
` },
    ],
    quiz: [
      { q: 'Что выведет код?', code: code`
cout << 1 << 2 << endl;
`, options: ['1 2', '12', '3', 'Ошибка'], correct: 1, explain: 'cout не добавляет пробелы между значениями.' },
      { q: 'С какой функции начинается выполнение программы на C++?', options: ['start()', 'main()', 'run()', 'init()'], correct: 1, explain: 'Точка входа любой программы на C++ — функция main.' },
      { q: 'Чем заканчивается каждая команда в C++?', options: ['Точкой', 'Переводом строки', 'Точкой с запятой ;', 'Двоеточием :'], correct: 2, explain: 'Пропущенная ; — самая частая ошибка компиляции у новичков.' },
    ],
  },

  vars: {
    sections: [
      { h: 'Объявление переменных',
        text: 'В C++ у каждой переменной есть **тип**, и его указывают при объявлении. Тип нельзя поменять потом — это **статическая типизация**.',
        code: code`
#include <iostream>
#include <string>
using namespace std;

int main() {
    string name = "Аружан";
    int age = 19;
    double height = 1.68;
    bool isStudent = true;
    cout << name << " " << age << " " << height << " " << isStudent << endl;
    return 0;
}
` },
      { h: 'Основные типы',
        text: '• `int` — целое, примерно ±2·10⁹\n• `long long` — большое целое, до ~9·10¹⁸\n• `double` — дробное число\n• `char` — один символ в одинарных кавычках: \'A\'\n• `string` — строка (нужен `#include <string>`)\n• `bool` — true / false (cout печатает 1 / 0)',
        code: code`
#include <iostream>
using namespace std;

int main() {
    int big = 2000000000;
    long long huge = 9000000000000000000LL;
    char letter = 'A';
    cout << big << endl << huge << endl << letter << endl;
    cout << sizeof(int) << " байта у int" << endl;
    return 0;
}
` },
      { h: 'Переполнение и приведение типов',
        text: 'Если значение не помещается в тип, происходит **переполнение** — получается «мусор». Для больших чисел бери `long long`. Явное приведение типа: `(double)x` или `static_cast<double>(x)`.',
        code: code`
#include <iostream>
using namespace std;

int main() {
    int a = 2000000000;
    int b = a + a;               // переполнение!
    long long c = (long long)a + a;
    cout << b << endl << c << endl;
    int x = 7;
    cout << x / 2 << " " << (double)x / 2 << endl;
    return 0;
}
` },
    ],
    quiz: [
      { q: 'Какой тип выбрать для числа 5 000 000 000?', options: ['int', 'long long', 'char', 'bool'], correct: 1, explain: 'int вмещает примерно до 2,1 миллиарда. Нужен long long.' },
      { q: 'Что выведет код?', code: code`
bool f = true;
cout << f;
`, options: ['true', '1', 'True', 'Ошибка'], correct: 1, explain: 'По умолчанию cout печатает bool как 1 или 0.' },
      { q: 'Как правильно объявить символ?', options: ['char c = "A";', "char c = 'A';", 'char c = A;', 'string c = \'AB\';'], correct: 1, explain: 'Один символ (char) пишется в одинарных кавычках.' },
    ],
  },

  input: {
    sections: [
      { h: 'Поток ввода cin',
        text: '`cin >> x` читает значение из ввода в переменную x. Тип определяется переменной: в `int` прочитается число, в `string` — одно слово (до пробела).',
        code: code`
#include <iostream>
#include <string>
using namespace std;

int main() {
    string name;
    int age;
    cin >> name >> age;
    cout << "Привет, " << name << endl;
    cout << "Через год тебе будет " << age + 1 << endl;
    return 0;
}
`, input: 'Данияр 18' },
      { h: 'Строка целиком: getline',
        text: '`cin >> s` читает только до пробела. Чтобы прочитать всю строку с пробелами, используй `getline(cin, s)`. **Ловушка:** после `cin >> n` в потоке остаётся перевод строки — перед getline вызови `cin.ignore()`.',
        code: code`
#include <iostream>
#include <string>
using namespace std;

int main() {
    int n;
    cin >> n;
    cin.ignore();               // пропускаем конец строки после числа
    string line;
    getline(cin, line);
    cout << "n = " << n << ", строка: [" << line << "]" << endl;
    return 0;
}
`, input: '3\nNever odd or even' },
      { h: 'Чтение n чисел',
        text: 'Частый формат: сначала количество n, потом n чисел. Читаем их в цикле. `cin` пропускает пробелы и переводы строк, поэтому неважно, как числа разбиты по строкам.',
        code: code`
#include <iostream>
using namespace std;

int main() {
    int n;
    cin >> n;
    long long sum = 0;
    for (int i = 0; i < n; i++) {
        int x;
        cin >> x;
        sum += x;
    }
    cout << "Сумма: " << sum << endl;
    return 0;
}
`, input: '4\n10 20 30 40' },
    ],
    quiz: [
      { q: 'Ввод: "Ali Khan". Что окажется в s после cin >> s?', options: ['Ali Khan', 'Ali', 'Khan', 'Пустая строка'], correct: 1, explain: 'cin >> читает до первого пробела.' },
      { q: 'Как прочитать всю строку с пробелами?', options: ['cin >> s', 'getline(cin, s)', 'cin.get(s)', 'readline(s)'], correct: 1, explain: 'getline читает до конца строки.' },
      { q: 'Нужно ли в задачах печатать «Введите число:»?', options: ['Да, обязательно', 'Нет — проверяется только ответ', 'Только в C++', 'Только для чисел'], correct: 1, explain: 'Лишний текст попадёт в вывод, и тест не пройдёт.' },
    ],
  },

  math: {
    sections: [
      { h: 'Целочисленное деление',
        text: 'Главная ловушка C++: если оба числа целые, `/` делит **нацело**: 7 / 2 = 3. Чтобы получить 3.5, хотя бы одно число должно быть дробным: 7.0 / 2. Оператор `%` — остаток (только для целых).',
        code: code`
#include <iostream>
using namespace std;

int main() {
    cout << 7 / 2 << endl;
    cout << 7.0 / 2 << endl;
    cout << 7 % 2 << endl;
    int a = 7, b = 2;
    cout << (double)a / b << endl;
    return 0;
}
` },
      { h: 'Сокращённые операторы',
        text: '`x += 5` то же, что `x = x + 5`. Аналогично `-=`, `*=`, `/=`, `%=`. `x++` и `++x` увеличивают на 1.',
        code: code`
#include <iostream>
using namespace std;

int main() {
    int x = 10;
    x += 5;  cout << x << endl;
    x *= 2;  cout << x << endl;
    x %= 7;  cout << x << endl;
    x++;     cout << x << endl;
    return 0;
}
` },
      { h: 'Библиотека cmath',
        text: '`#include <cmath>` даёт `sqrt`, `pow`, `abs`, `round`, `floor`, `ceil`. Для красивого вывода дробных используй `fixed` и `setprecision` из `<iomanip>`.',
        code: code`
#include <iostream>
#include <cmath>
#include <iomanip>
using namespace std;

int main() {
    cout << sqrt(16.0) << " " << pow(2, 10) << " " << abs(-5) << endl;
    cout << fixed << setprecision(2) << 3.14159 << endl;
    cout << 2 + 3 * 4 << " " << (2 + 3) * 4 << endl;
    return 0;
}
` },
    ],
    quiz: [
      { q: 'Что выведет код?', code: code`
cout << 9 / 4 << " " << 9 % 4;
`, options: ['2.25 1', '2 1', '2 2', '2.25 0'], correct: 1, explain: 'Оба числа целые: 9 / 4 = 2, остаток 1.' },
      { q: 'Что выведет код?', code: code`
int a = 5, b = 2;
double r = a / b;
cout << r;
`, options: ['2.5', '2', '3', 'Ошибка'], correct: 1, explain: 'Деление a / b целочисленное (= 2), и только потом 2 превращается в double.' },
      { q: 'Что делает x %= 3?', options: ['x = x / 3', 'x = x % 3', 'x = 3 % x', 'x = x * 3'], correct: 1, explain: 'Сокращённая запись: x становится остатком от деления на 3.' },
    ],
  },

  if: {
    sections: [
      { h: 'if / else',
        text: 'Условие пишется в **круглых скобках**, а блок кода — в **фигурных**. Если в блоке одна команда, скобки можно не ставить, но новичкам лучше ставить всегда.',
        code: code`
#include <iostream>
using namespace std;

int main() {
    int age;
    cin >> age;
    if (age >= 18) {
        cout << "Доступ разрешён" << endl;
    } else {
        cout << "Доступ запрещён" << endl;
    }
    return 0;
}
`, input: '20' },
      { h: 'else if — цепочка условий',
        text: 'Условия проверяются сверху вниз, выполняется первое истинное.',
        code: code`
#include <iostream>
using namespace std;

int main() {
    int score;
    cin >> score;
    if (score >= 90) cout << "Отлично" << endl;
    else if (score >= 70) cout << "Хорошо" << endl;
    else if (score >= 50) cout << "Удовлетворительно" << endl;
    else cout << "Нужно подтянуть" << endl;
    return 0;
}
`, input: '75' },
      { h: 'Ловушка: = вместо ==',
        text: '`if (x = 5)` — это **присваивание**, а не сравнение! Оно кладёт 5 в x, и условие всегда истинно. Компилятор не всегда предупредит. Сравнение — только `==`.',
        code: code`
#include <iostream>
using namespace std;

int main() {
    int x = 0;
    if (x = 5) cout << "Ой! x теперь " << x << endl;   // баг
    if (x == 5) cout << "Сравнение работает" << endl;
    return 0;
}
` },
    ],
    quiz: [
      { q: 'Что выведет код?', code: code`
int x = 0;
if (x = 0) cout << "A";
else cout << "B";
`, options: ['A', 'B', 'AB', 'Ошибка компиляции'], correct: 1, explain: 'x = 0 присваивает 0, а значение 0 — ложь. Выполнится else.' },
      { q: 'Что выведет код?', code: code`
int n = 7;
if (n % 2 == 0) cout << "even";
else cout << "odd";
`, options: ['even', 'odd', '1', 'Ошибка'], correct: 1, explain: '7 % 2 = 1, условие ложно.' },
      { q: 'Где пишется условие в if?', options: ['После двоеточия', 'В круглых скобках', 'В фигурных скобках', 'После then'], correct: 1, explain: 'if (условие) { ... }' },
    ],
  },

  logic: {
    sections: [
      { h: '&&, ||, !',
        text: '• `a && b` — И (оба истинны)\n• `a || b` — ИЛИ (хотя бы одно)\n• `!a` — НЕ\n\nВ C++ нельзя писать цепочку `1 <= x <= 10` как в Python — нужно `1 <= x && x <= 10`.',
        code: code`
#include <iostream>
using namespace std;

int main() {
    int age = 20;
    bool hasTicket = true;
    cout << (age >= 18 && hasTicket) << endl;
    cout << (age < 12 || age > 60) << endl;
    cout << !hasTicket << endl;
    cout << boolalpha << (age > 10) << endl;   // true вместо 1
    return 0;
}
` },
      { h: 'Тернарный оператор и switch',
        text: '`условие ? A : B` — короткий if/else, возвращающий значение. `switch` выбирает ветку по значению. **Не забывай `break`**, иначе выполнение «провалится» в следующий case.',
        code: code`
#include <iostream>
using namespace std;

int main() {
    int day;
    cin >> day;
    cout << (day >= 6 ? "Выходной" : "Будний") << endl;
    switch (day) {
        case 1: cout << "Понедельник" << endl; break;
        case 5: cout << "Пятница" << endl; break;
        default: cout << "Другой день" << endl;
    }
    return 0;
}
`, input: '5' },
      { h: 'Короткое вычисление',
        text: 'В `a && b`, если `a` ложно, `b` даже не вычисляется. Это защищает от ошибок, например деления на ноль.',
        code: code`
#include <iostream>
using namespace std;

int main() {
    int a = 10, b = 0;
    if (b != 0 && a / b > 2) cout << "больше" << endl;
    else cout << "деления не было — безопасно" << endl;
    return 0;
}
` },
    ],
    quiz: [
      { q: 'Как правильно проверить 1 ≤ x ≤ 10 в C++?', options: ['1 <= x <= 10', '1 <= x && x <= 10', '1 <= x || x <= 10', 'x in [1, 10]'], correct: 1, explain: 'Цепочка сравнений в C++ не работает как в математике: нужно два сравнения через &&.' },
      { q: 'Что выведет код?', code: code`
int x = 2;
switch (x) {
    case 1: cout << "A";
    case 2: cout << "B";
    case 3: cout << "C";
}
`, options: ['B', 'BC', 'ABC', 'C'], correct: 1, explain: 'Нет break — после case 2 выполнение «проваливается» в case 3.' },
      { q: 'Что выведет cout << (5 > 3 && 2 > 4);', options: ['1', '0', 'true', 'false'], correct: 1, explain: '2 > 4 ложно, поэтому && даёт false, а cout печатает 0.' },
    ],
  },

  while: {
    sections: [
      { h: 'Цикл while',
        text: '`while (условие) { ... }` повторяет блок, пока условие истинно. Есть ещё `do { ... } while (условие);` — он выполняется хотя бы один раз.',
        code: code`
#include <iostream>
using namespace std;

int main() {
    int i = 1;
    while (i <= 5) {
        cout << "шаг " << i << endl;
        i++;
    }
    cout << "готово" << endl;
    return 0;
}
` },
      { h: 'Цифры числа',
        text: '`n % 10` — последняя цифра, `n /= 10` — отрезать её. Цикл идёт, пока число не станет нулём.',
        code: code`
#include <iostream>
using namespace std;

int main() {
    int n;
    cin >> n;
    int sum = 0;
    while (n > 0) {
        sum += n % 10;
        n /= 10;
    }
    cout << "сумма цифр: " << sum << endl;
    return 0;
}
`, input: '2026' },
      { h: 'Чтение до конца ввода',
        text: '`while (cin >> x)` читает числа, пока они есть. Удобно, когда количество заранее неизвестно. `break` выходит из цикла, `continue` — к следующей итерации.',
        code: code`
#include <iostream>
using namespace std;

int main() {
    int x, count = 0, sum = 0;
    while (cin >> x) {
        if (x < 0) continue;   // отрицательные пропускаем
        sum += x;
        count++;
    }
    cout << count << " чисел, сумма " << sum << endl;
    return 0;
}
`, input: '5 -2 7 -1 3' },
    ],
    quiz: [
      { q: 'Сколько раз выполнится тело цикла?', code: code`
int i = 10;
while (i < 3) { i++; }
`, options: ['0', '1', '3', 'Бесконечно'], correct: 0, explain: 'Условие 10 < 3 ложно с самого начала.' },
      { q: 'А здесь?', code: code`
int i = 10;
do { i++; } while (i < 3);
`, options: ['0', '1', '3', 'Бесконечно'], correct: 1, explain: 'do-while сначала выполняет тело, потом проверяет условие.' },
      { q: 'Что будет, если в while забыть изменить переменную условия?', options: ['Ошибка компиляции', 'Бесконечный цикл', 'Цикл выполнится 1 раз', 'Ничего'], correct: 1, explain: 'Условие никогда не станет ложным.' },
    ],
  },

  for: {
    sections: [
      { h: 'Устройство for',
        text: '`for (начало; условие; шаг) { ... }`. Например `for (int i = 0; i < n; i++)` перебирает 0…n-1. Переменная i видна только внутри цикла.',
        code: code`
#include <iostream>
using namespace std;

int main() {
    for (int i = 0; i < 5; i++) cout << i << " ";
    cout << endl;
    for (int i = 1; i <= 10; i += 3) cout << i << " ";
    cout << endl;
    for (int i = 10; i > 0; i -= 2) cout << i << " ";
    cout << endl;
    return 0;
}
` },
      { h: 'Накопление',
        text: 'Сумму, количество, произведение накапливаем в переменной, объявленной **до** цикла. Для больших сумм бери `long long`.',
        code: code`
#include <iostream>
using namespace std;

int main() {
    int n;
    cin >> n;
    long long total = 0;
    int evens = 0;
    for (int i = 1; i <= n; i++) {
        total += i;
        if (i % 2 == 0) evens++;
    }
    cout << "сумма: " << total << ", чётных: " << evens << endl;
    return 0;
}
`, input: '10' },
      { h: 'Вложенные циклы',
        text: 'Цикл внутри цикла: для каждого i внутренний цикл проходит все j. Так рисуют таблицы и фигуры.',
        code: code`
#include <iostream>
#include <string>
using namespace std;

int main() {
    for (int i = 1; i <= 3; i++) {
        for (int j = 1; j <= 3; j++) cout << i * j << "\t";
        cout << endl;
    }
    for (int i = 1; i <= 4; i++) cout << string(i, '*') << endl;
    return 0;
}
` },
    ],
    quiz: [
      { q: 'Что выведет код?', code: code`
for (int i = 0; i < 3; i++) cout << i;
`, options: ['123', '012', '0123', '12'], correct: 1, explain: 'i = 0, 1, 2; при i = 3 условие ложно.' },
      { q: 'Чему равно s?', code: code`
int s = 0;
for (int i = 1; i <= 4; i++) s += i;
`, options: ['6', '10', '4', '15'], correct: 1, explain: '1 + 2 + 3 + 4 = 10.' },
      { q: 'Где видна переменная i из for (int i = 0; ...)?', options: ['Во всей программе', 'Только внутри цикла', 'Только в main', 'После цикла'], correct: 1, explain: 'Переменная, объявленная в заголовке for, существует только внутри цикла.' },
    ],
  },

  strings: {
    sections: [
      { h: 'Тип string',
        text: '`string` из `<string>` — удобная строка. `s[i]` — символ (тип char), `s.size()` или `s.length()` — длина, `+` — склейка. В отличие от Python, **строку можно менять**: `s[0] = \'X\'`.',
        code: code`
#include <iostream>
#include <string>
using namespace std;

int main() {
    string s = "CodeBattle";
    cout << s[0] << " " << s[s.size() - 1] << " " << s.size() << endl;
    s[0] = 'M';
    cout << s << endl;
    cout << s + "!!!" << endl;
    return 0;
}
` },
      { h: 'Полезные методы',
        text: '• `s.substr(pos, len)` — подстрока\n• `s.find(x)` — позиция или `string::npos`, если нет\n• `reverse(s.begin(), s.end())` из `<algorithm>`\n• `toupper(c)` / `tolower(c)` из `<cctype>` — для одного символа\n• `to_string(42)` и `stoi("42")` — число ↔ строка',
        code: code`
#include <iostream>
#include <string>
#include <algorithm>
using namespace std;

int main() {
    string s = "Hello World";
    cout << s.substr(0, 5) << endl;
    cout << s.find("World") << endl;
    if (s.find("xyz") == string::npos) cout << "не найдено" << endl;
    reverse(s.begin(), s.end());
    cout << s << endl;
    cout << stoi("40") + 2 << " " << to_string(7) + "7" << endl;
    return 0;
}
` },
      { h: 'Перебор символов',
        text: 'Цикл `for (char c : s)` перебирает символы. `isdigit`, `isalpha`, `isupper` проверяют вид символа.',
        code: code`
#include <iostream>
#include <string>
#include <cctype>
using namespace std;

int main() {
    string s;
    getline(cin, s);
    int letters = 0, digits = 0;
    for (char c : s) {
        if (isdigit(c)) digits++;
        else if (isalpha(c)) letters++;
    }
    cout << "букв: " << letters << ", цифр: " << digits << endl;
    return 0;
}
`, input: 'Cpp 17 rocks' },
    ],
    quiz: [
      { q: 'Что выведет код?', code: code`
string s = "hello";
cout << s.substr(1, 3);
`, options: ['ell', 'hel', 'ello', 'el'], correct: 0, explain: 'substr(1, 3) — 3 символа, начиная с индекса 1.' },
      { q: 'Что вернёт s.find("z"), если "z" в строке нет?', options: ['-1', '0', 'string::npos', 'Ошибка'], correct: 2, explain: 'Специальное значение string::npos означает «не найдено».' },
      { q: 'Можно ли в C++ изменить символ строки: s[0] = \'X\'?', options: ['Да', 'Нет, строки неизменяемы', 'Только через replace', 'Только для char[]'], correct: 0, explain: 'В отличие от Python и Java, string в C++ изменяемый.' },
    ],
  },

  arrays: {
    sections: [
      { h: 'vector — динамический массив',
        text: '`vector<int> a(n)` создаёт массив из n нулей. Индексы с 0 до n-1. `push_back` добавляет в конец, `size()` — размер. Выход за границы — **неопределённое поведение** (на платформе включена проверка, и ты увидишь понятную ошибку).',
        code: code`
#include <iostream>
#include <vector>
using namespace std;

int main() {
    vector<int> a = {5, 3, 8, 1};
    cout << a[0] << " " << a.back() << " " << a.size() << endl;
    a[1] = 100;
    a.push_back(7);
    for (int x : a) cout << x << " ";
    cout << endl;
    return 0;
}
` },
      { h: 'Чтение и обработка',
        text: 'Создаём vector нужного размера и читаем элементы в цикле. `sort` из `<algorithm>` сортирует, `max_element` находит максимум.',
        code: code`
#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<int> a(n);
    for (int i = 0; i < n; i++) cin >> a[i];
    sort(a.begin(), a.end());
    for (int x : a) cout << x << " ";
    cout << endl << "max: " << *max_element(a.begin(), a.end()) << endl;
    return 0;
}
`, input: '5\n4 1 9 3 7' },
      { h: 'Обычный массив и двумерный vector',
        text: 'Есть и «сишные» массивы `int a[10];` — их размер фиксирован. Таблица — это vector из vector-ов.',
        code: code`
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int fixed[3] = {1, 2, 3};
    cout << fixed[2] << endl;
    vector<vector<int>> grid(2, vector<int>(3, 0));
    grid[1][2] = 9;
    for (auto& row : grid) {
        for (int x : row) cout << x << " ";
        cout << endl;
    }
    return 0;
}
` },
    ],
    quiz: [
      { q: 'Какой индекс у последнего элемента vector a?', options: ['a.size()', 'a.size() - 1', '-1', '1'], correct: 1, explain: 'Индексы с нуля. Отрицательных индексов, как в Python, в C++ нет.' },
      { q: 'Что выведет код?', code: code`
vector<int> v(3);
v.push_back(5);
cout << v.size();
`, options: ['1', '3', '4', '5'], correct: 2, explain: 'v(3) — три нуля, push_back добавляет четвёртый элемент.' },
      { q: 'Чем опасно a[a.size()]?', options: ['Ничем', 'Выход за границы — неопределённое поведение', 'Вернёт 0', 'Вернёт последний элемент'], correct: 1, explain: 'В обычной сборке можно получить мусор или падение программы.' },
    ],
  },

  funcs: {
    sections: [
      { h: 'Объявление функции',
        text: 'У функции есть тип результата, имя и параметры с типами. `void` — функция ничего не возвращает. Функцию нужно объявить **до** того места, где её вызывают.',
        code: code`
#include <iostream>
#include <string>
using namespace std;

int square(int x) {
    return x * x;
}

void greet(string name) {
    cout << "Привет, " << name << endl;
}

int main() {
    cout << square(7) << endl;
    greet("Алихан");
    return 0;
}
` },
      { h: 'Передача по значению и по ссылке',
        text: 'Обычно функция получает **копию** аргумента. Чтобы функция могла изменить переменную снаружи, параметр объявляют **ссылкой**: `int& x`. Большие объекты (vector, string) передают по константной ссылке `const vector<int>& a`, чтобы не копировать.',
        code: code`
#include <iostream>
using namespace std;

void byValue(int x) { x = 100; }
void byRef(int& x) { x = 100; }

int main() {
    int a = 1, b = 1;
    byValue(a);
    byRef(b);
    cout << a << " " << b << endl;
    return 0;
}
` },
      { h: 'Перегрузка и значения по умолчанию',
        text: 'Можно объявить несколько функций с одним именем, но разными параметрами — это **перегрузка**. Параметрам можно задать значения по умолчанию.',
        code: code`
#include <iostream>
using namespace std;

int maxOf(int a, int b) { return a > b ? a : b; }
double maxOf(double a, double b) { return a > b ? a : b; }
long long power(long long base, int exp = 2) {
    long long r = 1;
    for (int i = 0; i < exp; i++) r *= base;
    return r;
}

int main() {
    cout << maxOf(3, 9) << " " << maxOf(2.5, 1.5) << endl;
    cout << power(5) << " " << power(2, 10) << endl;
    return 0;
}
` },
    ],
    quiz: [
      { q: 'Что выведет код?', code: code`
void f(int x) { x++; }
int main() { int a = 5; f(a); cout << a; }
`, options: ['5', '6', '0', 'Ошибка'], correct: 0, explain: 'x — копия a. Изменение копии не влияет на оригинал.' },
      { q: 'Как изменить переменную внутри функции?', options: ['Объявить её глобальной', 'Передать по ссылке: int& x', 'Вернуть void', 'Нельзя'], correct: 1, explain: 'Ссылка — это другое имя той же переменной.' },
      { q: 'Что означает тип void у функции?', options: ['Функция возвращает 0', 'Функция ничего не возвращает', 'Функция пустая', 'Ошибка'], correct: 1, explain: 'void — «пусто»: функция выполняет действие, но значения не возвращает.' },
    ],
  },

  maps: {
    sections: [
      { h: 'map: ключ → значение',
        text: '`map<string, int>` из `<map>` хранит пары и **автоматически сортирует ключи**. Обращение `m[key]` к отсутствующему ключу **создаёт** его со значением 0.',
        code: code`
#include <iostream>
#include <map>
#include <string>
using namespace std;

int main() {
    map<string, string> phones;
    phones["bob"] = "456";
    phones["alice"] = "123";
    cout << phones["alice"] << " " << phones.size() << endl;
    for (auto& [name, phone] : phones) cout << name << " -> " << phone << endl;
    return 0;
}
` },
      { h: 'Подсчёт и проверка наличия',
        text: '`m.count(key)` — есть ли ключ (1 или 0). `m.find(key) != m.end()` — то же самое. Счётчик удобно делать через `m[key]++`.',
        code: code`
#include <iostream>
#include <map>
#include <string>
using namespace std;

int main() {
    map<char, int> counts;
    string s = "hello";
    for (char c : s) counts[c]++;
    for (auto& [c, k] : counts) cout << c << ": " << k << endl;
    cout << (counts.count('z') ? "есть z" : "нет z") << endl;
    return 0;
}
` },
      { h: 'unordered_map и set',
        text: '`unordered_map` — без сортировки, но обычно быстрее. `set` — множество уникальных отсортированных значений.',
        code: code`
#include <iostream>
#include <set>
#include <unordered_map>
using namespace std;

int main() {
    set<int> s = {5, 1, 5, 3, 1};
    for (int x : s) cout << x << " ";
    cout << "(" << s.size() << " уникальных)" << endl;
    unordered_map<string, int> age = {{"Dana", 20}, {"Bek", 19}};
    cout << age["Dana"] << endl;
    return 0;
}
` },
    ],
    quiz: [
      { q: 'В каком порядке перебираются ключи map<string,int>?', options: ['В порядке добавления', 'По алфавиту', 'Случайно', 'По значению'], correct: 1, explain: 'map — упорядоченный контейнер.' },
      { q: 'Что выведет код?', code: code`
map<string, int> m;
cout << m["x"] << " " << m.size();
`, options: ['0 0', '0 1', 'Ошибка', '1 1'], correct: 1, explain: 'm["x"] создаёт ключ "x" со значением 0, и размер становится 1.' },
      { q: 'Как проверить наличие ключа, не создавая его?', options: ['m[key]', 'm.count(key)', 'm.add(key)', 'm.has(key)'], correct: 1, explain: 'count не создаёт ключ, а просто возвращает 0 или 1.' },
    ],
  },

  recursion: {
    sections: [
      { h: 'Рекурсия',
        text: 'Функция вызывает сама себя для меньшей задачи. Обязателен **базовый случай**. Каждый вызов занимает место в **стеке вызовов**; слишком глубокая рекурсия приводит к Stack Overflow (обычно — Segmentation fault).',
        code: code`
#include <iostream>
using namespace std;

void countdown(int n) {
    if (n == 0) {
        cout << "Старт!" << endl;
        return;
    }
    cout << n << endl;
    countdown(n - 1);
}

int main() {
    countdown(3);
    return 0;
}
` },
      { h: 'Факториал и Фибоначчи',
        text: 'Результаты быстро растут — используй `long long`.',
        code: code`
#include <iostream>
using namespace std;

long long fact(int n) {
    if (n == 0) return 1;
    return n * fact(n - 1);
}

int fib(int n) {
    if (n < 2) return n;
    return fib(n - 1) + fib(n - 2);
}

int main() {
    cout << fact(20) << " " << fib(15) << endl;
    return 0;
}
` },
      { h: 'Рекурсия со строками',
        text: 'Рекурсивно удобно строить строки: двоичная запись числа = запись (n / 2) + последняя цифра.',
        code: code`
#include <iostream>
#include <string>
using namespace std;

string toBin(int n) {
    if (n < 2) return to_string(n);
    return toBin(n / 2) + to_string(n % 2);
}

int digitsSum(int n) {
    return n < 10 ? n : n % 10 + digitsSum(n / 10);
}

int main() {
    cout << toBin(13) << " " << digitsSum(98765) << endl;
    return 0;
}
` },
    ],
    quiz: [
      { q: 'Что выведет код?', code: code`
int f(int n) { return n == 0 ? 0 : n + f(n - 1); }
// cout << f(4);
`, options: ['4', '10', '24', 'Ошибка'], correct: 1, explain: '4 + 3 + 2 + 1 + 0 = 10.' },
      { q: 'Что случится при рекурсии без базового случая?', options: ['Ошибка компиляции', 'Переполнение стека и падение', 'Вернётся 0', 'Цикл остановится сам'], correct: 1, explain: 'Стек вызовов закончится, программа упадёт (Segmentation fault).' },
      { q: 'Какой тип нужен для fact(20) = 2432902008176640000?', options: ['int', 'long long', 'short', 'char'], correct: 1, explain: 'Число больше 2·10⁹, int переполнится.' },
    ],
  },

  oop: {
    sections: [
      { h: 'class и struct',
        text: 'Класс объединяет **поля** и **методы**. Секция `public:` — доступно снаружи, `private:` — только внутри класса. Конструктор называется так же, как класс.',
        code: code`
#include <iostream>
#include <string>
using namespace std;

class Dog {
public:
    string name;
    int age;
    Dog(string n, int a) : name(n), age(a) {}
    string bark() { return name + ": Гав!"; }
};

int main() {
    Dog rex("Рекс", 3);
    cout << rex.name << " " << rex.age << endl;
    cout << rex.bark() << endl;
    return 0;
}
` },
      { h: 'Инкапсуляция',
        text: 'Поля прячут в `private`, а менять их разрешают только через методы. Так объект сам следит за своей корректностью (например, баланс не уходит в минус).',
        code: code`
#include <iostream>
using namespace std;

class Counter {
private:
    int value = 0;
public:
    void inc(int step = 1) { value += step; }
    int get() const { return value; }
};

int main() {
    Counter a, b;
    a.inc(); a.inc(); b.inc(10);
    cout << a.get() << " " << b.get() << endl;
    // a.value = 5;  // ошибка компиляции: поле private
    return 0;
}
` },
      { h: 'Наследование и virtual',
        text: 'Класс-наследник получает поля и методы родителя. Метод с `virtual` можно переопределить, и для объекта вызовется «правильная» версия — это **полиморфизм**.',
        code: code`
#include <iostream>
#include <string>
using namespace std;

class Animal {
public:
    string name;
    Animal(string n) : name(n) {}
    virtual string speak() { return "..."; }
};

class Cat : public Animal {
public:
    Cat(string n) : Animal(n) {}
    string speak() override { return "Мяу"; }
};

int main() {
    Animal a("Некто");
    Cat c("Барсик");
    Animal* list[] = {&a, &c};
    for (Animal* p : list) cout << p->name << " говорит " << p->speak() << endl;
    return 0;
}
` },
    ],
    quiz: [
      { q: 'Что значит private у поля?', options: ['Поле нельзя менять', 'Поле доступно только внутри класса', 'Поле общее для всех объектов', 'Поле удалено'], correct: 1, explain: 'К private-полю нельзя обратиться снаружи класса.' },
      { q: 'Как называется конструктор класса Car?', options: ['constructor', '__init__', 'Car', 'new'], correct: 2, explain: 'В C++ конструктор называется так же, как класс.' },
      { q: 'Зачем нужно слово virtual?', options: ['Ускоряет метод', 'Позволяет переопределить метод в наследнике (полиморфизм)', 'Делает метод private', 'Запрещает наследование'], correct: 1, explain: 'virtual включает выбор метода по реальному типу объекта.' },
    ],
  },
};
