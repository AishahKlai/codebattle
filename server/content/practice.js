/**
 * Практика курса: по 2 задачи на тему (всего 28).
 * Условие и тесты общие для всех языков, эталонные решения — на каждом языке.
 * `npm run verify` проверяет, что все эталоны проходят все тесты.
 *
 * Тест: { input: 'что подаётся на вход', expected: 'что должно быть напечатано', hidden?: true }
 * starter (необязательно) — код, с которого студент начинает. Если нет — шаблон языка.
 */

const T = (input, expected, hidden) => (hidden ? { input, expected, hidden: true } : { input, expected });

module.exports = {
  // ===================================================================== 1. Вывод
  intro: [
    {
      id: 'p-hello', title: 'Привет, CodeBattle!', xp: 20,
      description: 'Выведи на экран ровно одну строку: Hello, CodeBattle!',
      tests: [T('', 'Hello, CodeBattle!')],
      hints: ['Текст пишется в кавычках.', 'Python: print(...), C++: cout << ..., Java: System.out.println(...)'],
      solutions: {
        python: 'print("Hello, CodeBattle!")\n',
        cpp: '#include <iostream>\nusing namespace std;\n\nint main() {\n    cout << "Hello, CodeBattle!" << endl;\n    return 0;\n}\n',
        java: 'public class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello, CodeBattle!");\n    }\n}\n',
      },
    },
    {
      id: 'p-stairs', title: 'Лесенка', xp: 20,
      description: 'Выведи лесенку из звёздочек в три строки:\n*\n**\n***',
      tests: [T('', '*\n**\n***')],
      hints: ['Каждая строка — отдельная команда вывода.', 'В C++ строку завершает endl, в Java — println.'],
      solutions: {
        python: 'print("*")\nprint("**")\nprint("***")\n',
        cpp: '#include <iostream>\nusing namespace std;\n\nint main() {\n    cout << "*" << endl;\n    cout << "**" << endl;\n    cout << "***" << endl;\n}\n',
        java: 'public class Main {\n    public static void main(String[] args) {\n        System.out.println("*");\n        System.out.println("**");\n        System.out.println("***");\n    }\n}\n',
      },
    },
  ],

  // ===================================================================== 2. Переменные
  vars: [
    {
      id: 'p-age', title: 'Через 10 лет', xp: 25,
      description: 'Код, который читает возраст в переменную age, уже написан. Допиши программу: выведи, сколько лет будет человеку через 10 лет.',
      tests: [T('16', '26'), T('0', '10'), T('99', '109', true)],
      hints: ['Создай новую переменную: future = age + 10.', 'Не забудь вывести её.'],
      starter: {
        python: 'age = int(input())\n# выведи возраст через 10 лет\n',
        cpp: '#include <iostream>\nusing namespace std;\n\nint main() {\n    int age;\n    cin >> age;\n    // выведи возраст через 10 лет\n    return 0;\n}\n',
        java: 'import java.util.Scanner;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner in = new Scanner(System.in);\n        int age = in.nextInt();\n        // выведи возраст через 10 лет\n    }\n}\n',
      },
      solutions: {
        python: 'age = int(input())\nfuture = age + 10\nprint(future)\n',
        cpp: '#include <iostream>\nusing namespace std;\n\nint main() {\n    int age;\n    cin >> age;\n    int future = age + 10;\n    cout << future << endl;\n}\n',
        java: 'import java.util.Scanner;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner in = new Scanner(System.in);\n        int age = in.nextInt();\n        int future = age + 10;\n        System.out.println(future);\n    }\n}\n',
      },
    },
    {
      id: 'p-rect', title: 'Прямоугольник', xp: 25,
      description: 'Даны стороны прямоугольника a и b (целые числа, каждое в отдельной строке). Выведи через пробел площадь и периметр.',
      tests: [T('3\n4', '12 14'), T('1\n1', '1 4'), T('10\n25', '250 70', true)],
      hints: ['Площадь = a * b, периметр = 2 * (a + b).', 'Выводи два числа через пробел: print(s, p) / cout << s << " " << p.'],
      starter: {
        python: 'a = int(input())\nb = int(input())\n# посчитай площадь и периметр\n',
        cpp: '#include <iostream>\nusing namespace std;\n\nint main() {\n    int a, b;\n    cin >> a >> b;\n    // посчитай площадь и периметр\n    return 0;\n}\n',
        java: 'import java.util.Scanner;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner in = new Scanner(System.in);\n        int a = in.nextInt();\n        int b = in.nextInt();\n        // посчитай площадь и периметр\n    }\n}\n',
      },
      solutions: {
        python: 'a = int(input())\nb = int(input())\nprint(a * b, 2 * (a + b))\n',
        cpp: '#include <iostream>\nusing namespace std;\n\nint main() {\n    int a, b;\n    cin >> a >> b;\n    cout << a * b << " " << 2 * (a + b) << endl;\n}\n',
        java: 'import java.util.Scanner;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner in = new Scanner(System.in);\n        int a = in.nextInt();\n        int b = in.nextInt();\n        System.out.println(a * b + " " + 2 * (a + b));\n    }\n}\n',
      },
    },
  ],

  // ===================================================================== 3. Ввод
  input: [
    {
      id: 'p-sum2', title: 'Сумма двух чисел', xp: 25,
      description: 'В одной строке через пробел даны два целых числа. Выведи их сумму.',
      tests: [T('2 3', '5'), T('-7 7', '0'), T('100 250', '350'), T('-5 -6', '-11', true)],
      hints: ['Python: a, b = map(int, input().split())', 'C++: cin >> a >> b;  Java: in.nextInt() два раза.'],
      solutions: {
        python: 'a, b = map(int, input().split())\nprint(a + b)\n',
        cpp: '#include <iostream>\nusing namespace std;\n\nint main() {\n    int a, b;\n    cin >> a >> b;\n    cout << a + b << endl;\n}\n',
        java: 'import java.util.Scanner;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner in = new Scanner(System.in);\n        int a = in.nextInt(), b = in.nextInt();\n        System.out.println(a + b);\n    }\n}\n',
      },
    },
    {
      id: 'p-greet', title: 'Приветствие', xp: 25,
      description: 'Дана строка — имя. Выведи: Привет, <имя>!',
      tests: [T('Айгерим', 'Привет, Айгерим!'), T('Alex', 'Привет, Alex!'), T('Даурен', 'Привет, Даурен!', true)],
      hints: ['Склей строки: "Привет, " + name + "!"', 'Python: f"Привет, {name}!"'],
      solutions: {
        python: 'name = input()\nprint(f"Привет, {name}!")\n',
        cpp: '#include <iostream>\n#include <string>\nusing namespace std;\n\nint main() {\n    string name;\n    getline(cin, name);\n    cout << "Привет, " << name << "!" << endl;\n}\n',
        java: 'import java.util.Scanner;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner in = new Scanner(System.in);\n        String name = in.nextLine();\n        System.out.println("Привет, " + name + "!");\n    }\n}\n',
      },
    },
  ],

  // ===================================================================== 4. Арифметика
  math: [
    {
      id: 'p-clock', title: 'Электронные часы', xp: 30,
      description: 'С начала суток прошло n минут (0 ≤ n < 1440). Выведи через пробел, сколько сейчас часов и минут.',
      tests: [T('125', '2 5'), T('0', '0 0'), T('59', '0 59'), T('1439', '23 59', true), T('600', '10 0', true)],
      hints: ['Часы — целая часть от деления на 60.', 'Минуты — остаток от деления на 60 (оператор %).'],
      solutions: {
        python: 'n = int(input())\nprint(n // 60, n % 60)\n',
        cpp: '#include <iostream>\nusing namespace std;\n\nint main() {\n    int n;\n    cin >> n;\n    cout << n / 60 << " " << n % 60 << endl;\n}\n',
        java: 'import java.util.Scanner;\n\npublic class Main {\n    public static void main(String[] args) {\n        int n = new Scanner(System.in).nextInt();\n        System.out.println(n / 60 + " " + n % 60);\n    }\n}\n',
      },
    },
    {
      id: 'p-digits3', title: 'Цифры трёхзначного числа', xp: 30,
      description: 'Дано трёхзначное число. Выведи через пробел его последнюю цифру и сумму всех трёх цифр.',
      tests: [T('123', '3 6'), T('905', '5 14'), T('100', '0 1'), T('999', '9 27', true)],
      hints: ['Последняя цифра: n % 10.', 'Первая цифра: n // 100 (в C++/Java: n / 100), средняя: n / 10 % 10.'],
      solutions: {
        python: 'n = int(input())\nprint(n % 10, n // 100 + n // 10 % 10 + n % 10)\n',
        cpp: '#include <iostream>\nusing namespace std;\n\nint main() {\n    int n;\n    cin >> n;\n    cout << n % 10 << " " << n / 100 + n / 10 % 10 + n % 10 << endl;\n}\n',
        java: 'import java.util.Scanner;\n\npublic class Main {\n    public static void main(String[] args) {\n        int n = new Scanner(System.in).nextInt();\n        System.out.println(n % 10 + " " + (n / 100 + n / 10 % 10 + n % 10));\n    }\n}\n',
      },
    },
  ],

  // ===================================================================== 5. if / else
  if: [
    {
      id: 'p-evenodd', title: 'Чётное или нечётное', xp: 30,
      description: 'Дано целое число. Выведи EVEN, если оно чётное, и ODD, если нечётное.',
      tests: [T('4', 'EVEN'), T('7', 'ODD'), T('0', 'EVEN'), T('-3', 'ODD', true)],
      hints: ['Число чётное, если остаток от деления на 2 равен 0.', 'Сравнивай через ==, а не =.'],
      solutions: {
        python: 'n = int(input())\nif n % 2 == 0:\n    print("EVEN")\nelse:\n    print("ODD")\n',
        cpp: '#include <iostream>\nusing namespace std;\n\nint main() {\n    int n;\n    cin >> n;\n    if (n % 2 == 0) cout << "EVEN" << endl;\n    else cout << "ODD" << endl;\n}\n',
        java: 'import java.util.Scanner;\n\npublic class Main {\n    public static void main(String[] args) {\n        int n = new Scanner(System.in).nextInt();\n        if (n % 2 == 0) System.out.println("EVEN");\n        else System.out.println("ODD");\n    }\n}\n',
      },
    },
    {
      id: 'p-max3', title: 'Максимум из трёх', xp: 30,
      description: 'Даны три целых числа через пробел. Выведи наибольшее из них. Встроенные max/Math.max не используй — потренируйся с if.',
      tests: [T('1 5 3', '5'), T('9 2 4', '9'), T('-1 -8 -3', '-1'), T('7 7 7', '7', true), T('2 3 10', '10', true)],
      hints: ['Заведи переменную m = a. Если b > m, то m = b. Потом то же для c.'],
      solutions: {
        python: 'a, b, c = map(int, input().split())\nm = a\nif b > m:\n    m = b\nif c > m:\n    m = c\nprint(m)\n',
        cpp: '#include <iostream>\nusing namespace std;\n\nint main() {\n    int a, b, c;\n    cin >> a >> b >> c;\n    int m = a;\n    if (b > m) m = b;\n    if (c > m) m = c;\n    cout << m << endl;\n}\n',
        java: 'import java.util.Scanner;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner in = new Scanner(System.in);\n        int a = in.nextInt(), b = in.nextInt(), c = in.nextInt();\n        int m = a;\n        if (b > m) m = b;\n        if (c > m) m = c;\n        System.out.println(m);\n    }\n}\n',
      },
    },
  ],

  // ===================================================================== 6. Логика
  logic: [
    {
      id: 'p-leap', title: 'Високосный год', xp: 35,
      description: 'Год високосный, если он делится на 4, но не делится на 100, ИЛИ делится на 400. Выведи YES или NO.',
      tests: [T('2024', 'YES'), T('1900', 'NO'), T('2000', 'YES'), T('2023', 'NO'), T('2100', 'NO', true), T('1600', 'YES', true)],
      hints: ['Условие: (y % 4 == 0 and y % 100 != 0) or y % 400 == 0', 'В C++/Java: && — «и», || — «или».'],
      solutions: {
        python: 'y = int(input())\nif (y % 4 == 0 and y % 100 != 0) or y % 400 == 0:\n    print("YES")\nelse:\n    print("NO")\n',
        cpp: '#include <iostream>\nusing namespace std;\n\nint main() {\n    int y;\n    cin >> y;\n    if ((y % 4 == 0 && y % 100 != 0) || y % 400 == 0) cout << "YES" << endl;\n    else cout << "NO" << endl;\n}\n',
        java: 'import java.util.Scanner;\n\npublic class Main {\n    public static void main(String[] args) {\n        int y = new Scanner(System.in).nextInt();\n        boolean leap = (y % 4 == 0 && y % 100 != 0) || y % 400 == 0;\n        System.out.println(leap ? "YES" : "NO");\n    }\n}\n',
      },
    },
    {
      id: 'p-triangle', title: 'Существует ли треугольник', xp: 35,
      description: 'Даны три длины отрезков. Треугольник существует, если каждая сторона меньше суммы двух других. Выведи YES или NO.',
      tests: [T('3 4 5', 'YES'), T('1 2 3', 'NO'), T('10 1 1', 'NO'), T('5 5 5', 'YES', true), T('1 10 1', 'NO', true)],
      hints: ['Нужно проверить ТРИ неравенства и соединить их через «и».'],
      solutions: {
        python: 'a, b, c = map(int, input().split())\nprint("YES" if a < b + c and b < a + c and c < a + b else "NO")\n',
        cpp: '#include <iostream>\nusing namespace std;\n\nint main() {\n    int a, b, c;\n    cin >> a >> b >> c;\n    cout << ((a < b + c && b < a + c && c < a + b) ? "YES" : "NO") << endl;\n}\n',
        java: 'import java.util.Scanner;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner in = new Scanner(System.in);\n        int a = in.nextInt(), b = in.nextInt(), c = in.nextInt();\n        System.out.println(a < b + c && b < a + c && c < a + b ? "YES" : "NO");\n    }\n}\n',
      },
    },
  ],

  // ===================================================================== 7. while
  while: [
    {
      id: 'p-ndigits', title: 'Количество цифр', xp: 35,
      description: 'Дано неотрицательное целое число n. Посчитай, сколько в нём цифр, используя цикл while (у числа 0 одна цифра).',
      tests: [T('12345', '5'), T('7', '1'), T('0', '1'), T('1000000', '7', true)],
      hints: ['Пока n > 0: отбрасывай последнюю цифру (n = n // 10) и увеличивай счётчик.', 'Случай n = 0 обработай отдельно.'],
      solutions: {
        python: 'n = int(input())\ncount = 0\nwhile n > 0:\n    n //= 10\n    count += 1\nprint(max(count, 1))\n',
        cpp: '#include <iostream>\nusing namespace std;\n\nint main() {\n    long long n;\n    cin >> n;\n    int count = 0;\n    while (n > 0) {\n        n /= 10;\n        count++;\n    }\n    if (count == 0) count = 1;\n    cout << count << endl;\n}\n',
        java: 'import java.util.Scanner;\n\npublic class Main {\n    public static void main(String[] args) {\n        long n = new Scanner(System.in).nextLong();\n        int count = 0;\n        while (n > 0) {\n            n /= 10;\n            count++;\n        }\n        System.out.println(Math.max(count, 1));\n    }\n}\n',
      },
    },
    {
      id: 'p-pow2', title: 'Степени двойки', xp: 35,
      description: 'Дано число n ≥ 1. Выведи через пробел все степени двойки (1, 2, 4, 8, …), которые не больше n.',
      tests: [T('10', '1 2 4 8'), T('1', '1'), T('64', '1 2 4 8 16 32 64'), T('1000', '1 2 4 8 16 32 64 128 256 512', true)],
      hints: ['Начни с p = 1 и, пока p <= n, печатай p и умножай его на 2.'],
      solutions: {
        python: 'n = int(input())\np = 1\nres = []\nwhile p <= n:\n    res.append(str(p))\n    p *= 2\nprint(" ".join(res))\n',
        cpp: '#include <iostream>\nusing namespace std;\n\nint main() {\n    long long n, p = 1;\n    cin >> n;\n    while (p <= n) {\n        cout << p << " ";\n        p *= 2;\n    }\n    cout << endl;\n}\n',
        java: 'import java.util.Scanner;\n\npublic class Main {\n    public static void main(String[] args) {\n        long n = new Scanner(System.in).nextLong();\n        long p = 1;\n        StringBuilder sb = new StringBuilder();\n        while (p <= n) {\n            sb.append(p).append(" ");\n            p *= 2;\n        }\n        System.out.println(sb.toString().trim());\n    }\n}\n',
      },
    },
  ],

  // ===================================================================== 8. for
  for: [
    {
      id: 'p-sum1n', title: 'Сумма от 1 до n', xp: 35,
      description: 'Дано n ≥ 1. С помощью цикла for посчитай сумму 1 + 2 + … + n.',
      tests: [T('5', '15'), T('1', '1'), T('100', '5050'), T('1000', '500500', true)],
      hints: ['Python: for i in range(1, n + 1) — не забудь +1!', 'C++/Java: for (int i = 1; i <= n; i++)'],
      solutions: {
        python: 'n = int(input())\ntotal = 0\nfor i in range(1, n + 1):\n    total += i\nprint(total)\n',
        cpp: '#include <iostream>\nusing namespace std;\n\nint main() {\n    int n;\n    cin >> n;\n    long long total = 0;\n    for (int i = 1; i <= n; i++) total += i;\n    cout << total << endl;\n}\n',
        java: 'import java.util.Scanner;\n\npublic class Main {\n    public static void main(String[] args) {\n        int n = new Scanner(System.in).nextInt();\n        long total = 0;\n        for (int i = 1; i <= n; i++) total += i;\n        System.out.println(total);\n    }\n}\n',
      },
    },
    {
      id: 'p-multable', title: 'Таблица умножения', xp: 35,
      description: 'Дано число n. Выведи таблицу умножения на n от 1 до 10, каждая строка в формате: n x i = результат',
      tests: [
        T('7', '7 x 1 = 7\n7 x 2 = 14\n7 x 3 = 21\n7 x 4 = 28\n7 x 5 = 35\n7 x 6 = 42\n7 x 7 = 49\n7 x 8 = 56\n7 x 9 = 63\n7 x 10 = 70'),
        T('1', '1 x 1 = 1\n1 x 2 = 2\n1 x 3 = 3\n1 x 4 = 4\n1 x 5 = 5\n1 x 6 = 6\n1 x 7 = 7\n1 x 8 = 8\n1 x 9 = 9\n1 x 10 = 10', true),
      ],
      hints: ['Цикл по i от 1 до 10 включительно.', 'Python: print(n, "x", i, "=", n * i)'],
      solutions: {
        python: 'n = int(input())\nfor i in range(1, 11):\n    print(f"{n} x {i} = {n * i}")\n',
        cpp: '#include <iostream>\nusing namespace std;\n\nint main() {\n    int n;\n    cin >> n;\n    for (int i = 1; i <= 10; i++)\n        cout << n << " x " << i << " = " << n * i << endl;\n}\n',
        java: 'import java.util.Scanner;\n\npublic class Main {\n    public static void main(String[] args) {\n        int n = new Scanner(System.in).nextInt();\n        for (int i = 1; i <= 10; i++)\n            System.out.println(n + " x " + i + " = " + n * i);\n    }\n}\n',
      },
    },
  ],

  // ===================================================================== 9. Строки
  strings: [
    {
      id: 'p-reverse', title: 'Перевёртыш', xp: 40,
      description: 'Дана строка (латинские буквы, цифры и пробелы). Выведи её задом наперёд.',
      tests: [T('hello', 'olleh'), T('CodeBattle 2026', '6202 elttaBedoC'), T('a', 'a'), T('racecar', 'racecar', true), T('ab cd', 'dc ba', true)],
      hints: ['Python: s[::-1]', 'C++: reverse(s.begin(), s.end()) из <algorithm>. Java: new StringBuilder(s).reverse()'],
      solutions: {
        python: 's = input()\nprint(s[::-1])\n',
        cpp: '#include <iostream>\n#include <string>\n#include <algorithm>\nusing namespace std;\n\nint main() {\n    string s;\n    getline(cin, s);\n    reverse(s.begin(), s.end());\n    cout << s << endl;\n}\n',
        java: 'import java.util.Scanner;\n\npublic class Main {\n    public static void main(String[] args) {\n        String s = new Scanner(System.in).nextLine();\n        System.out.println(new StringBuilder(s).reverse());\n    }\n}\n',
      },
    },
    {
      id: 'p-palin', title: 'Палиндром', xp: 40,
      description: 'Дана фраза из латинских букв и пробелов. Выведи YES, если она читается одинаково в обе стороны без учёта пробелов и регистра, иначе NO.',
      tests: [T('level', 'YES'), T('Never odd or even', 'YES'), T('code', 'NO'), T('A', 'YES', true), T('ab ca', 'NO', true)],
      hints: ['Сначала убери пробелы и переведи всё в нижний регистр.', 'Потом сравни строку с её разворотом.'],
      solutions: {
        python: 's = input().replace(" ", "").lower()\nprint("YES" if s == s[::-1] else "NO")\n',
        cpp: '#include <iostream>\n#include <string>\n#include <cctype>\nusing namespace std;\n\nint main() {\n    string line, s;\n    getline(cin, line);\n    for (char c : line)\n        if (c != \' \') s += (char)tolower(c);\n    string r(s.rbegin(), s.rend());\n    cout << (s == r ? "YES" : "NO") << endl;\n}\n',
        java: 'import java.util.Scanner;\n\npublic class Main {\n    public static void main(String[] args) {\n        String s = new Scanner(System.in).nextLine().replace(" ", "").toLowerCase();\n        String r = new StringBuilder(s).reverse().toString();\n        System.out.println(s.equals(r) ? "YES" : "NO");\n    }\n}\n',
      },
    },
  ],

  // ===================================================================== 10. Массивы
  arrays: [
    {
      id: 'p-summax', title: 'Сумма и максимум', xp: 40,
      description: 'В первой строке — количество чисел n (n ≥ 1), во второй — сами числа через пробел. Выведи через пробел их сумму и максимум.',
      tests: [T('5\n3 1 4 1 5', '14 5'), T('1\n-7', '-7 -7'), T('4\n-1 -2 -3 -4', '-10 -1'), T('3\n100 200 300', '600 300', true)],
      hints: ['Максимум начинай не с 0, а с первого элемента — числа бывают отрицательными!'],
      solutions: {
        python: 'n = int(input())\na = list(map(int, input().split()))\nprint(sum(a), max(a))\n',
        cpp: '#include <iostream>\n#include <vector>\nusing namespace std;\n\nint main() {\n    int n;\n    cin >> n;\n    vector<int> a(n);\n    for (int i = 0; i < n; i++) cin >> a[i];\n    long long sum = 0;\n    int mx = a[0];\n    for (int x : a) {\n        sum += x;\n        if (x > mx) mx = x;\n    }\n    cout << sum << " " << mx << endl;\n}\n',
        java: 'import java.util.Scanner;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner in = new Scanner(System.in);\n        int n = in.nextInt();\n        int[] a = new int[n];\n        for (int i = 0; i < n; i++) a[i] = in.nextInt();\n        long sum = 0;\n        int mx = a[0];\n        for (int x : a) {\n            sum += x;\n            if (x > mx) mx = x;\n        }\n        System.out.println(sum + " " + mx);\n    }\n}\n',
      },
    },
    {
      id: 'p-revarr', title: 'Массив наоборот', xp: 40,
      description: 'Дано n, затем n чисел. Выведи эти числа в обратном порядке через пробел.',
      tests: [T('5\n1 2 3 4 5', '5 4 3 2 1'), T('1\n42', '42'), T('3\n-1 0 1', '1 0 -1', true)],
      hints: ['Пройди по индексам от n - 1 до 0.'],
      solutions: {
        python: 'n = int(input())\na = input().split()\nprint(" ".join(reversed(a)))\n',
        cpp: '#include <iostream>\n#include <vector>\nusing namespace std;\n\nint main() {\n    int n;\n    cin >> n;\n    vector<int> a(n);\n    for (int i = 0; i < n; i++) cin >> a[i];\n    for (int i = n - 1; i >= 0; i--) cout << a[i] << " ";\n    cout << endl;\n}\n',
        java: 'import java.util.Scanner;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner in = new Scanner(System.in);\n        int n = in.nextInt();\n        int[] a = new int[n];\n        for (int i = 0; i < n; i++) a[i] = in.nextInt();\n        StringBuilder sb = new StringBuilder();\n        for (int i = n - 1; i >= 0; i--) sb.append(a[i]).append(" ");\n        System.out.println(sb.toString().trim());\n    }\n}\n',
      },
    },
  ],

  // ===================================================================== 11. Функции
  funcs: [
    {
      id: 'p-primes', title: 'Простые числа до n', xp: 45,
      description: 'Напиши функцию is_prime(x) (в Java — isPrime), которая проверяет, простое ли число. С её помощью выведи через пробел все простые числа от 2 до n. Если таких нет — выведи пустую строку.',
      tests: [T('10', '2 3 5 7'), T('2', '2'), T('1', ''), T('30', '2 3 5 7 11 13 17 19 23 29', true)],
      hints: ['Число x простое, если x ≥ 2 и ни одно d от 2 до √x его не делит.', 'Проверяй d, пока d * d <= x.'],
      solutions: {
        python: 'def is_prime(x):\n    if x < 2:\n        return False\n    d = 2\n    while d * d <= x:\n        if x % d == 0:\n            return False\n        d += 1\n    return True\n\nn = int(input())\nprint(" ".join(str(x) for x in range(2, n + 1) if is_prime(x)))\n',
        cpp: '#include <iostream>\nusing namespace std;\n\nbool is_prime(int x) {\n    if (x < 2) return false;\n    for (int d = 2; d * d <= x; d++)\n        if (x % d == 0) return false;\n    return true;\n}\n\nint main() {\n    int n;\n    cin >> n;\n    for (int x = 2; x <= n; x++)\n        if (is_prime(x)) cout << x << " ";\n    cout << endl;\n}\n',
        java: 'import java.util.Scanner;\n\npublic class Main {\n    static boolean isPrime(int x) {\n        if (x < 2) return false;\n        for (int d = 2; d * d <= x; d++)\n            if (x % d == 0) return false;\n        return true;\n    }\n\n    public static void main(String[] args) {\n        int n = new Scanner(System.in).nextInt();\n        StringBuilder sb = new StringBuilder();\n        for (int x = 2; x <= n; x++)\n            if (isPrime(x)) sb.append(x).append(" ");\n        System.out.println(sb.toString().trim());\n    }\n}\n',
      },
    },
    {
      id: 'p-gcd', title: 'НОД и НОК', xp: 45,
      description: 'Даны два натуральных числа a и b (до 10 000). Напиши функции gcd и lcm и выведи через пробел НОД и НОК.',
      tests: [T('12 18', '6 36'), T('7 5', '1 35'), T('10 10', '10 10'), T('9999 3', '3 9999', true), T('1 1', '1 1', true)],
      hints: ['Алгоритм Евклида: пока b != 0: a, b = b, a % b.', 'НОК = a * b / НОД(a, b).'],
      solutions: {
        python: 'def gcd(a, b):\n    while b:\n        a, b = b, a % b\n    return a\n\ndef lcm(a, b):\n    return a * b // gcd(a, b)\n\na, b = map(int, input().split())\nprint(gcd(a, b), lcm(a, b))\n',
        cpp: '#include <iostream>\nusing namespace std;\n\nint gcd(int a, int b) {\n    while (b != 0) {\n        int t = a % b;\n        a = b;\n        b = t;\n    }\n    return a;\n}\n\nlong long lcm(int a, int b) {\n    return (long long)a / gcd(a, b) * b;\n}\n\nint main() {\n    int a, b;\n    cin >> a >> b;\n    cout << gcd(a, b) << " " << lcm(a, b) << endl;\n}\n',
        java: 'import java.util.Scanner;\n\npublic class Main {\n    static int gcd(int a, int b) {\n        while (b != 0) {\n            int t = a % b;\n            a = b;\n            b = t;\n        }\n        return a;\n    }\n\n    static long lcm(int a, int b) {\n        return (long) a / gcd(a, b) * b;\n    }\n\n    public static void main(String[] args) {\n        Scanner in = new Scanner(System.in);\n        int a = in.nextInt(), b = in.nextInt();\n        System.out.println(gcd(a, b) + " " + lcm(a, b));\n    }\n}\n',
      },
    },
  ],

  // ===================================================================== 12. Словари
  maps: [
    {
      id: 'p-wordfreq', title: 'Частота слов', xp: 50,
      description: 'Дана строка из слов через пробел. Для каждого различного слова выведи в отдельной строке само слово и сколько раз оно встретилось. Слова выводи в алфавитном порядке.',
      tests: [T('b a b c a b', 'a 2\nb 3\nc 1'), T('hello', 'hello 1'), T('go go go', 'go 3'), T('the cat and the hat', 'and 1\ncat 1\nhat 1\nthe 2', true)],
      hints: ['Python: dict + sorted(d). C++: map<string,int> уже хранит ключи по алфавиту.', 'Java: TreeMap<String, Integer> тоже сортирует ключи (а HashMap — нет!).'],
      solutions: {
        python: 'words = input().split()\ncounts = {}\nfor w in words:\n    counts[w] = counts.get(w, 0) + 1\nfor w in sorted(counts):\n    print(w, counts[w])\n',
        cpp: '#include <iostream>\n#include <map>\n#include <string>\nusing namespace std;\n\nint main() {\n    map<string, int> counts;\n    string w;\n    while (cin >> w) counts[w]++;\n    for (auto& [word, c] : counts) cout << word << " " << c << endl;\n}\n',
        java: 'import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        String[] words = new Scanner(System.in).nextLine().trim().split("\\\\s+");\n        TreeMap<String, Integer> counts = new TreeMap<>();\n        for (String w : words) counts.put(w, counts.getOrDefault(w, 0) + 1);\n        for (Map.Entry<String, Integer> e : counts.entrySet())\n            System.out.println(e.getKey() + " " + e.getValue());\n    }\n}\n',
      },
    },
    {
      id: 'p-phonebook', title: 'Телефонная книга', xp: 50,
      description: 'В первой строке n — число записей, далее n строк «имя номер». Затем q — число запросов и q имён. Для каждого запроса выведи номер или NOT FOUND.',
      tests: [
        T('2\nalice 123\nbob 456\n3\nbob\ncarl\nalice', '456\nNOT FOUND\n123'),
        T('1\nmax 777\n1\nMax', 'NOT FOUND'),
        T('3\na 1\nb 2\na 3\n2\na\nb', '3\n2', true),
      ],
      hints: ['Сохрани записи в словарь: имя → номер.', 'Если имя встречается дважды, последняя запись перезаписывает первую.'],
      solutions: {
        python: 'n = int(input())\nbook = {}\nfor _ in range(n):\n    name, phone = input().split()\n    book[name] = phone\nq = int(input())\nfor _ in range(q):\n    print(book.get(input().strip(), "NOT FOUND"))\n',
        cpp: '#include <iostream>\n#include <map>\n#include <string>\nusing namespace std;\n\nint main() {\n    int n, q;\n    cin >> n;\n    map<string, string> book;\n    for (int i = 0; i < n; i++) {\n        string name, phone;\n        cin >> name >> phone;\n        book[name] = phone;\n    }\n    cin >> q;\n    while (q--) {\n        string name;\n        cin >> name;\n        if (book.count(name)) cout << book[name] << endl;\n        else cout << "NOT FOUND" << endl;\n    }\n}\n',
        java: 'import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner in = new Scanner(System.in);\n        int n = in.nextInt();\n        HashMap<String, String> book = new HashMap<>();\n        for (int i = 0; i < n; i++) book.put(in.next(), in.next());\n        int q = in.nextInt();\n        for (int i = 0; i < q; i++)\n            System.out.println(book.getOrDefault(in.next(), "NOT FOUND"));\n    }\n}\n',
      },
    },
  ],

  // ===================================================================== 13. Рекурсия
  recursion: [
    {
      id: 'p-fact', title: 'Факториал', xp: 50,
      description: 'Дано n (0 ≤ n ≤ 20). С помощью рекурсивной функции вычисли n! = 1·2·…·n (0! = 1). Осторожно: 20! не помещается в int.',
      tests: [T('5', '120'), T('0', '1'), T('10', '3628800'), T('20', '2432902008176640000', true)],
      hints: ['Базовый случай: если n == 0, вернуть 1. Иначе вернуть n * fact(n - 1).', 'C++: long long, Java: long. В Python большие числа работают сами.'],
      solutions: {
        python: 'def fact(n):\n    if n == 0:\n        return 1\n    return n * fact(n - 1)\n\nprint(fact(int(input())))\n',
        cpp: '#include <iostream>\nusing namespace std;\n\nlong long fact(int n) {\n    if (n == 0) return 1;\n    return n * fact(n - 1);\n}\n\nint main() {\n    int n;\n    cin >> n;\n    cout << fact(n) << endl;\n}\n',
        java: 'import java.util.Scanner;\n\npublic class Main {\n    static long fact(int n) {\n        if (n == 0) return 1;\n        return n * fact(n - 1);\n    }\n\n    public static void main(String[] args) {\n        System.out.println(fact(new Scanner(System.in).nextInt()));\n    }\n}\n',
      },
    },
    {
      id: 'p-binary', title: 'Двоичная запись', xp: 50,
      description: 'Дано неотрицательное число n. Выведи его двоичную запись, используя рекурсию (встроенные bin / Integer.toBinaryString не используй).',
      tests: [T('5', '101'), T('0', '0'), T('1', '1'), T('8', '1000'), T('255', '11111111', true), T('1024', '10000000000', true)],
      hints: ['Двоичная запись n = запись (n // 2) + последняя цифра (n % 2).', 'Базовый случай: n < 2 — это сама цифра.'],
      solutions: {
        python: 'def to_bin(n):\n    if n < 2:\n        return str(n)\n    return to_bin(n // 2) + str(n % 2)\n\nprint(to_bin(int(input())))\n',
        cpp: '#include <iostream>\n#include <string>\nusing namespace std;\n\nstring toBin(int n) {\n    if (n < 2) return to_string(n);\n    return toBin(n / 2) + to_string(n % 2);\n}\n\nint main() {\n    int n;\n    cin >> n;\n    cout << toBin(n) << endl;\n}\n',
        java: 'import java.util.Scanner;\n\npublic class Main {\n    static String toBin(int n) {\n        if (n < 2) return String.valueOf(n);\n        return toBin(n / 2) + (n % 2);\n    }\n\n    public static void main(String[] args) {\n        System.out.println(toBin(new Scanner(System.in).nextInt()));\n    }\n}\n',
      },
    },
  ],

  // ===================================================================== 14. ООП
  oop: [
    {
      id: 'p-rectclass', title: 'Класс Rectangle', xp: 55,
      description: 'Создай класс Rectangle с полями width и height и методами area() и perimeter(). Прочитай n прямоугольников (n, затем n строк «w h») и для каждого выведи площадь и периметр через пробел.',
      tests: [T('2\n3 4\n1 1', '12 14\n1 4'), T('1\n10 2', '20 24'), T('3\n5 5\n2 7\n100 1', '25 20\n14 18\n100 202', true)],
      hints: ['Конструктор сохраняет ширину и высоту в поля объекта.', 'Python: self.width, C++/Java: this->width / this.width.'],
      solutions: {
        python: 'class Rectangle:\n    def __init__(self, width, height):\n        self.width = width\n        self.height = height\n\n    def area(self):\n        return self.width * self.height\n\n    def perimeter(self):\n        return 2 * (self.width + self.height)\n\nn = int(input())\nfor _ in range(n):\n    w, h = map(int, input().split())\n    r = Rectangle(w, h)\n    print(r.area(), r.perimeter())\n',
        cpp: '#include <iostream>\nusing namespace std;\n\nclass Rectangle {\npublic:\n    int width, height;\n    Rectangle(int w, int h) : width(w), height(h) {}\n    int area() { return width * height; }\n    int perimeter() { return 2 * (width + height); }\n};\n\nint main() {\n    int n;\n    cin >> n;\n    for (int i = 0; i < n; i++) {\n        int w, h;\n        cin >> w >> h;\n        Rectangle r(w, h);\n        cout << r.area() << " " << r.perimeter() << endl;\n    }\n}\n',
        java: 'import java.util.Scanner;\n\nclass Rectangle {\n    int width, height;\n\n    Rectangle(int width, int height) {\n        this.width = width;\n        this.height = height;\n    }\n\n    int area() { return width * height; }\n\n    int perimeter() { return 2 * (width + height); }\n}\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner in = new Scanner(System.in);\n        int n = in.nextInt();\n        for (int i = 0; i < n; i++) {\n            Rectangle r = new Rectangle(in.nextInt(), in.nextInt());\n            System.out.println(r.area() + " " + r.perimeter());\n        }\n    }\n}\n',
      },
    },
    {
      id: 'p-bank', title: 'Банковский счёт', xp: 55,
      description: 'Создай класс BankAccount с балансом 0 и методами deposit(x) и withdraw(x). Дано n операций вида «deposit X» или «withdraw X». Если денег на снятие не хватает, операция не выполняется и печатается ERROR. В конце выведи итоговый баланс.',
      tests: [
        T('3\ndeposit 100\nwithdraw 30\nwithdraw 100', 'ERROR\n70'),
        T('1\nwithdraw 5', 'ERROR\n0'),
        T('2\ndeposit 50\nwithdraw 50', '0'),
        T('4\ndeposit 10\ndeposit 20\nwithdraw 31\nwithdraw 30', 'ERROR\n0', true),
      ],
      hints: ['withdraw возвращает true/false: получилось снять или нет.', 'Баланс меняй только внутри методов класса — это и есть инкапсуляция.'],
      solutions: {
        python: 'class BankAccount:\n    def __init__(self):\n        self.balance = 0\n\n    def deposit(self, x):\n        self.balance += x\n\n    def withdraw(self, x):\n        if x > self.balance:\n            return False\n        self.balance -= x\n        return True\n\nacc = BankAccount()\nfor _ in range(int(input())):\n    op, x = input().split()\n    if op == "deposit":\n        acc.deposit(int(x))\n    elif not acc.withdraw(int(x)):\n        print("ERROR")\nprint(acc.balance)\n',
        cpp: '#include <iostream>\n#include <string>\nusing namespace std;\n\nclass BankAccount {\n    long long balance = 0;\npublic:\n    void deposit(long long x) { balance += x; }\n    bool withdraw(long long x) {\n        if (x > balance) return false;\n        balance -= x;\n        return true;\n    }\n    long long getBalance() { return balance; }\n};\n\nint main() {\n    int n;\n    cin >> n;\n    BankAccount acc;\n    for (int i = 0; i < n; i++) {\n        string op;\n        long long x;\n        cin >> op >> x;\n        if (op == "deposit") acc.deposit(x);\n        else if (!acc.withdraw(x)) cout << "ERROR" << endl;\n    }\n    cout << acc.getBalance() << endl;\n}\n',
        java: 'import java.util.Scanner;\n\nclass BankAccount {\n    private long balance = 0;\n\n    void deposit(long x) { balance += x; }\n\n    boolean withdraw(long x) {\n        if (x > balance) return false;\n        balance -= x;\n        return true;\n    }\n\n    long getBalance() { return balance; }\n}\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner in = new Scanner(System.in);\n        int n = in.nextInt();\n        BankAccount acc = new BankAccount();\n        for (int i = 0; i < n; i++) {\n            String op = in.next();\n            long x = in.nextLong();\n            if (op.equals("deposit")) acc.deposit(x);\n            else if (!acc.withdraw(x)) System.out.println("ERROR");\n        }\n        System.out.println(acc.getBalance());\n    }\n}\n',
      },
    },
  ],
};
