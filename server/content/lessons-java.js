/**
 * Уроки Java: теория (каждый пример — полная программа с классом Main) + мини-квиз.
 */
const code = (s) => s.raw[0].replace(/^\n/, '');

module.exports = {
  intro: {
    sections: [
      { h: 'Структура программы на Java',
        text: 'В Java весь код живёт внутри **классов**. Программа начинается с метода `public static void main(String[] args)`. На платформе главный класс называется `Main`.\n\nКаждая команда заканчивается `;`, а блоки кода — в фигурных скобках.',
        code: code`
public class Main {
    public static void main(String[] args) {
        System.out.println("Hello, World!");
        System.out.println("Я учу Java на CodeBattle");
    }
}
` },
      { h: 'println, print и printf',
        text: '`System.out.println(x)` печатает и переводит строку, `System.out.print(x)` — без перевода строки. Строки склеиваются через `+`. `printf` — форматированный вывод.',
        code: code`
public class Main {
    public static void main(String[] args) {
        System.out.println("Счёт: " + 2 + ":" + 1);
        System.out.print("без перевода строки ");
        System.out.println("<- продолжение");
        System.out.printf("%d + %d = %d%n", 2, 3, 2 + 3);
    }
}
` },
      { h: 'Комментарии и компиляция',
        text: '`//` и `/* */` — комментарии. Java **компилируется** командой `javac` в байт-код, который выполняет виртуальная машина JVM. Поэтому Java-программы работают на любой ОС.\n\n**Ловушка:** `"Сумма: " + 2 + 3` даёт "Сумма: 23" — склейка строк идёт слева направо. Ставь скобки: `"Сумма: " + (2 + 3)`.',
        code: code`
public class Main {
    public static void main(String[] args) {
        // комментарий
        System.out.println(2 + 3);
        System.out.println("Сумма: " + 2 + 3);
        System.out.println("Сумма: " + (2 + 3));
    }
}
` },
    ],
    quiz: [
      { q: 'Что выведет код?', code: code`
System.out.println("A" + 1 + 2);
`, options: ['A3', 'A12', '3A', 'Ошибка'], correct: 1, explain: 'Слева строка, поэтому + склеивает: "A" + 1 = "A1", потом "A12".' },
      { q: 'Что выведет код?', code: code`
System.out.println(1 + 2 + "A");
`, options: ['12A', '3A', 'A3', 'Ошибка'], correct: 1, explain: 'Сначала 1 + 2 = 3 (числа), потом 3 + "A" = "3A".' },
      { q: 'Чем println отличается от print?', options: ['Ничем', 'println добавляет перевод строки', 'print работает только с числами', 'println быстрее'], correct: 1, explain: 'ln — line: после вывода курсор переходит на новую строку.' },
    ],
  },

  vars: {
    sections: [
      { h: 'Объявление переменных',
        text: 'Java — язык со **статической типизацией**: тип указывается при объявлении и больше не меняется. Начиная с Java 10 можно писать `var` — тип выведется сам.',
        code: code`
public class Main {
    public static void main(String[] args) {
        String name = "Аружан";
        int age = 19;
        double height = 1.68;
        boolean isStudent = true;
        var city = "Алматы";   // тип String выведен автоматически
        System.out.println(name + " " + age + " " + height + " " + isStudent + " " + city);
    }
}
` },
      { h: 'Примитивные типы',
        text: '• `int` — целое до ~2·10⁹\n• `long` — большое целое (суффикс L: 9000000000L)\n• `double` — дробное\n• `char` — символ в одинарных кавычках\n• `boolean` — true / false\n\n`String` — не примитив, а **класс** (поэтому с большой буквы).',
        code: code`
public class Main {
    public static void main(String[] args) {
        int max = Integer.MAX_VALUE;
        long huge = 9000000000L;
        char letter = 'J';
        System.out.println(max + " " + huge + " " + letter);
        System.out.println(max + 1);   // переполнение!
    }
}
` },
      { h: 'Приведение типов',
        text: 'Из меньшего типа в больший — автоматически (int → long → double). Обратно — явно: `(int) 3.9` даёт 3. Строка → число: `Integer.parseInt("42")`, число → строка: `String.valueOf(42)`.',
        code: code`
public class Main {
    public static void main(String[] args) {
        double d = 3.9;
        int i = (int) d;
        System.out.println(i);
        int x = Integer.parseInt("40") + 2;
        String s = String.valueOf(7) + "7";
        System.out.println(x + " " + s);
        System.out.println(7 / 2 + " " + 7 / 2.0);
    }
}
` },
    ],
    quiz: [
      { q: 'Что выведет код?', code: code`
int x = (int) 7.99;
System.out.println(x);
`, options: ['8', '7', '7.99', 'Ошибка'], correct: 1, explain: 'Приведение к int просто отбрасывает дробную часть.' },
      { q: 'Почему String пишется с большой буквы?', options: ['Опечатка', 'Это класс, а не примитивный тип', 'Так красивее', 'Это ключевое слово'], correct: 1, explain: 'Примитивы (int, double) — с маленькой буквы, классы — с большой.' },
      { q: 'Что выведет System.out.println(Integer.MAX_VALUE + 1)?', options: ['2147483648', '-2147483648', 'Ошибка', '0'], correct: 1, explain: 'Переполнение int: значение «перескакивает» на минимальное.' },
    ],
  },

  input: {
    sections: [
      { h: 'Scanner',
        text: 'Для ввода используется класс `Scanner` из `java.util`. `nextInt()` читает целое, `nextDouble()` — дробное, `next()` — одно слово, `nextLine()` — строку целиком.',
        code: code`
import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner in = new Scanner(System.in);
        String name = in.next();
        int age = in.nextInt();
        System.out.println("Привет, " + name);
        System.out.println("Через год тебе будет " + (age + 1));
    }
}
`, input: 'Данияр 18' },
      { h: 'Ловушка с nextLine',
        text: 'После `nextInt()` в потоке остаётся конец строки, и следующий `nextLine()` вернёт **пустую строку**. Решение: вызвать лишний `nextLine()` перед чтением строки.',
        code: code`
import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner in = new Scanner(System.in);
        int n = in.nextInt();
        in.nextLine();                 // «съедаем» конец строки
        String line = in.nextLine();
        System.out.println("n = " + n + ", строка: [" + line + "]");
    }
}
`, input: '3\nNever odd or even' },
      { h: 'Чтение n чисел',
        text: 'Scanner сам пропускает пробелы и переводы строк, поэтому числа можно читать в цикле. `hasNextInt()` проверяет, есть ли ещё число.',
        code: code`
import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner in = new Scanner(System.in);
        int n = in.nextInt();
        long sum = 0;
        for (int i = 0; i < n; i++) sum += in.nextInt();
        System.out.println("Сумма: " + sum);
    }
}
`, input: '4\n10 20 30 40' },
    ],
    quiz: [
      { q: 'Какой метод Scanner читает строку целиком?', options: ['next()', 'nextLine()', 'readLine()', 'nextString()'], correct: 1, explain: 'next() читает до пробела, nextLine() — до конца строки.' },
      { q: 'Ввод "5\\nAli". Что будет в s?', code: code`
int n = in.nextInt();
String s = in.nextLine();
`, options: ['"Ali"', '"" (пустая строка)', '"5"', 'Ошибка'], correct: 1, explain: 'nextLine() дочитывает остаток строки после 5 — а там пусто.' },
      { q: 'Из какого пакета класс Scanner?', options: ['java.io', 'java.util', 'java.lang', 'java.scanner'], correct: 1, explain: 'import java.util.Scanner;' },
    ],
  },

  math: {
    sections: [
      { h: 'Деление и остаток',
        text: 'Как и в C++, деление двух `int` — **целочисленное**: 7 / 2 = 3. Для дробного результата нужен хотя бы один double. `%` — остаток.',
        code: code`
public class Main {
    public static void main(String[] args) {
        System.out.println(7 / 2);
        System.out.println(7 / 2.0);
        System.out.println(7 % 2);
        int a = 7, b = 2;
        System.out.println((double) a / b);
    }
}
` },
      { h: 'Сокращённые операторы',
        text: '`+=`, `-=`, `*=`, `/=`, `%=`, а также `++` и `--`.',
        code: code`
public class Main {
    public static void main(String[] args) {
        int x = 10;
        x += 5;  System.out.println(x);
        x *= 2;  System.out.println(x);
        x %= 7;  System.out.println(x);
        x++;     System.out.println(x);
    }
}
` },
      { h: 'Класс Math',
        text: '`Math.sqrt`, `Math.pow`, `Math.abs`, `Math.max`, `Math.min`, `Math.round` — подключать ничего не нужно. Для вывода с 2 знаками: `String.format("%.2f", x)`.',
        code: code`
public class Main {
    public static void main(String[] args) {
        System.out.println(Math.sqrt(16) + " " + Math.pow(2, 10) + " " + Math.abs(-5));
        System.out.println(Math.max(3, 9) + " " + Math.round(2.5));
        System.out.println(String.format(java.util.Locale.US, "%.2f", 3.14159));
        System.out.println(2 + 3 * 4);
    }
}
` },
    ],
    quiz: [
      { q: 'Что выведет код?', code: code`
System.out.println(9 / 4 + " " + 9 % 4);
`, options: ['2.25 1', '2 1', '2 2', '2.25 0'], correct: 1, explain: 'Целочисленное деление: 9 / 4 = 2, остаток 1.' },
      { q: 'Что вернёт Math.pow(2, 3)?', options: ['8', '8.0', '6', '9'], correct: 1, explain: 'Math.pow всегда возвращает double.' },
      { q: 'Что выведет код?', code: code`
int a = 5, b = 2;
double r = a / b;
System.out.println(r);
`, options: ['2.5', '2.0', '2', '3.0'], correct: 1, explain: 'Сначала целочисленное 5 / 2 = 2, затем оно превращается в 2.0.' },
    ],
  },

  if: {
    sections: [
      { h: 'if / else',
        text: 'Условие — в круглых скобках, блок — в фигурных. Условие обязано быть типа `boolean`: `if (x)` для числа в Java **не компилируется**.',
        code: code`
import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        int age = new Scanner(System.in).nextInt();
        if (age >= 18) {
            System.out.println("Доступ разрешён");
        } else {
            System.out.println("Доступ запрещён");
        }
    }
}
`, input: '20' },
      { h: 'else if',
        text: 'Цепочка условий проверяется сверху вниз.',
        code: code`
import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        int score = new Scanner(System.in).nextInt();
        if (score >= 90) System.out.println("Отлично");
        else if (score >= 70) System.out.println("Хорошо");
        else if (score >= 50) System.out.println("Удовлетворительно");
        else System.out.println("Нужно подтянуть");
    }
}
`, input: '75' },
      { h: 'Сравнение строк: equals, а не ==',
        text: 'Для строк `==` сравнивает **ссылки** (тот же ли это объект), а не текст! Строки, прочитанные из ввода, — новые объекты, поэтому `==` даст false. Всегда используй `a.equals(b)` или `a.equalsIgnoreCase(b)`.',
        code: code`
import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        String cmd = new Scanner(System.in).next();
        System.out.println(cmd == "start");        // false!
        System.out.println(cmd.equals("start"));   // true
    }
}
`, input: 'start' },
    ],
    quiz: [
      { q: 'Как правильно сравнить строки s и t?', options: ['s == t', 's.equals(t)', 's = t', 's.compare(t)'], correct: 1, explain: '== сравнивает ссылки на объекты, equals — содержимое.' },
      { q: 'Скомпилируется ли if (1) { ... } в Java?', options: ['Да', 'Нет, условие должно быть boolean', 'Да, но с предупреждением', 'Только в Java 21'], correct: 1, explain: 'В Java нет неявного превращения числа в boolean.' },
      { q: 'Что выведет код?', code: code`
int x = 7;
if (x > 5) System.out.print("A");
if (x > 3) System.out.print("B");
`, options: ['A', 'B', 'AB', 'Ничего'], correct: 2, explain: 'Это два независимых if (без else), оба условия истинны.' },
    ],
  },

  logic: {
    sections: [
      { h: '&&, ||, !',
        text: '`&&` — И, `||` — ИЛИ, `!` — НЕ. Цепочку `1 <= x <= 10` писать нельзя: `1 <= x && x <= 10`.',
        code: code`
public class Main {
    public static void main(String[] args) {
        int age = 20;
        boolean hasTicket = true;
        System.out.println(age >= 18 && hasTicket);
        System.out.println(age < 12 || age > 60);
        System.out.println(!hasTicket);
    }
}
` },
      { h: 'Тернарный оператор и switch',
        text: '`условие ? A : B`. В современном Java есть удобный `switch` со стрелками — без `break` и без «проваливания».',
        code: code`
import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        int day = new Scanner(System.in).nextInt();
        System.out.println(day >= 6 ? "Выходной" : "Будний");
        String name = switch (day) {
            case 1 -> "Понедельник";
            case 5 -> "Пятница";
            default -> "Другой день";
        };
        System.out.println(name);
    }
}
`, input: '5' },
      { h: 'Короткое вычисление',
        text: 'В `a && b` правая часть не вычисляется, если левая ложна. Так защищаются от ошибок: `s != null && s.length() > 0`.',
        code: code`
public class Main {
    public static void main(String[] args) {
        int a = 10, b = 0;
        if (b != 0 && a / b > 2) System.out.println("больше");
        else System.out.println("деления не было — безопасно");
    }
}
` },
    ],
    quiz: [
      { q: 'Что выведет код?', code: code`
System.out.println(5 > 3 && 2 > 4);
`, options: ['true', 'false', '1', '0'], correct: 1, explain: 'Вторая часть ложна, поэтому && даёт false. Java печатает boolean словом.' },
      { q: 'Когда (a || b) равно false?', options: ['Когда a ложно', 'Когда оба ложны', 'Когда b ложно', 'Никогда'], correct: 1, explain: 'ИЛИ ложно, только если ложны оба операнда.' },
      { q: 'Что выведет код?', code: code`
int x = 4;
System.out.println(x % 2 == 0 ? "even" : "odd");
`, options: ['even', 'odd', 'true', 'Ошибка'], correct: 0, explain: '4 % 2 == 0 — истина, выбирается первое значение.' },
    ],
  },

  while: {
    sections: [
      { h: 'Цикл while',
        text: 'Повторяет блок, пока условие истинно. `do { } while (...)` выполнится хотя бы раз.',
        code: code`
public class Main {
    public static void main(String[] args) {
        int i = 1;
        while (i <= 5) {
            System.out.println("шаг " + i);
            i++;
        }
        System.out.println("готово");
    }
}
` },
      { h: 'Цифры числа',
        text: 'Последняя цифра — `n % 10`, отрезать её — `n /= 10`.',
        code: code`
import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        int n = new Scanner(System.in).nextInt();
        int sum = 0;
        while (n > 0) {
            sum += n % 10;
            n /= 10;
        }
        System.out.println("сумма цифр: " + sum);
    }
}
`, input: '2026' },
      { h: 'Чтение до конца ввода, break и continue',
        text: '`while (in.hasNextInt())` — читаем, пока есть числа. `break` выходит из цикла, `continue` — переходит к следующей итерации.',
        code: code`
import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner in = new Scanner(System.in);
        int count = 0, sum = 0;
        while (in.hasNextInt()) {
            int x = in.nextInt();
            if (x < 0) continue;
            sum += x;
            count++;
        }
        System.out.println(count + " чисел, сумма " + sum);
    }
}
`, input: '5 -2 7 -1 3' },
    ],
    quiz: [
      { q: 'Сколько раз выполнится тело?', code: code`
int i = 0;
while (i < 3) i++;
`, options: ['2', '3', '4', 'Бесконечно'], correct: 1, explain: 'i = 0, 1, 2 → три итерации.' },
      { q: 'Чем do-while отличается от while?', options: ['Ничем', 'Выполняется хотя бы один раз', 'Работает только с числами', 'Не поддерживает break'], correct: 1, explain: 'Условие проверяется после тела цикла.' },
      { q: 'Что делает continue?', options: ['Выходит из цикла', 'Переходит к следующей итерации', 'Завершает программу', 'Ничего'], correct: 1, explain: 'Остаток тела пропускается, цикл продолжается.' },
    ],
  },

  for: {
    sections: [
      { h: 'Цикл for',
        text: '`for (int i = 0; i < n; i++)` — классический цикл со счётчиком.',
        code: code`
public class Main {
    public static void main(String[] args) {
        for (int i = 0; i < 5; i++) System.out.print(i + " ");
        System.out.println();
        for (int i = 1; i <= 10; i += 3) System.out.print(i + " ");
        System.out.println();
        for (int i = 10; i > 0; i -= 2) System.out.print(i + " ");
        System.out.println();
    }
}
` },
      { h: 'Накопление',
        text: 'Сумму храним в переменной, объявленной до цикла. Для больших сумм — `long`.',
        code: code`
import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        int n = new Scanner(System.in).nextInt();
        long total = 0;
        int evens = 0;
        for (int i = 1; i <= n; i++) {
            total += i;
            if (i % 2 == 0) evens++;
        }
        System.out.println("сумма: " + total + ", чётных: " + evens);
    }
}
`, input: '10' },
      { h: 'Вложенные циклы',
        text: 'Цикл в цикле — для таблиц и фигур. `"*".repeat(i)` повторяет строку i раз.',
        code: code`
public class Main {
    public static void main(String[] args) {
        for (int i = 1; i <= 3; i++) {
            for (int j = 1; j <= 3; j++) System.out.print(i * j + "\t");
            System.out.println();
        }
        for (int i = 1; i <= 4; i++) System.out.println("*".repeat(i));
    }
}
` },
    ],
    quiz: [
      { q: 'Что выведет код?', code: code`
for (int i = 3; i > 0; i--) System.out.print(i);
`, options: ['321', '3210', '123', '210'], correct: 0, explain: 'i = 3, 2, 1; при i = 0 условие ложно.' },
      { q: 'Чему равно s?', code: code`
int s = 0;
for (int i = 0; i < 5; i += 2) s += i;
`, options: ['6', '10', '4', '9'], correct: 0, explain: 'i = 0, 2, 4 → 0 + 2 + 4 = 6.' },
      { q: 'Сколько звёздочек будет напечатано?', code: code`
for (int i = 0; i < 2; i++)
    for (int j = 0; j < 3; j++)
        System.out.print("*");
`, options: ['5', '6', '3', '2'], correct: 1, explain: '2 · 3 = 6.' },
    ],
  },

  strings: {
    sections: [
      { h: 'Класс String',
        text: '`s.charAt(i)` — символ, `s.length()` — длина (с **скобками**, это метод!), `+` — склейка. Строки в Java **неизменяемы**: любой метод возвращает новую строку.',
        code: code`
public class Main {
    public static void main(String[] args) {
        String s = "CodeBattle";
        System.out.println(s.charAt(0) + " " + s.charAt(s.length() - 1) + " " + s.length());
        System.out.println(s.substring(0, 4) + " | " + s.substring(4));
        System.out.println(s.toUpperCase() + " " + s.toLowerCase());
    }
}
` },
      { h: 'Полезные методы',
        text: '• `indexOf(x)` — позиция или -1\n• `contains`, `startsWith`, `endsWith`\n• `replace(a, b)`, `trim()`, `split(" ")`\n• `String.join("-", parts)`\n• `new StringBuilder(s).reverse()` — разворот',
        code: code`
public class Main {
    public static void main(String[] args) {
        String s = "Hello World";
        System.out.println(s.indexOf("World") + " " + s.indexOf("xyz"));
        System.out.println(s.replace("World", "Java"));
        String[] words = s.split(" ");
        System.out.println(words.length + " " + String.join("-", words));
        System.out.println(new StringBuilder(s).reverse());
    }
}
` },
      { h: 'StringBuilder и перебор символов',
        text: 'Склеивать строки в цикле через `+` медленно. Используй `StringBuilder.append()`. Символы перебирают через `s.toCharArray()`; `Character.isDigit` / `isLetter` проверяют вид символа.',
        code: code`
import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        String s = new Scanner(System.in).nextLine();
        int letters = 0, digits = 0;
        StringBuilder onlyDigits = new StringBuilder();
        for (char c : s.toCharArray()) {
            if (Character.isDigit(c)) { digits++; onlyDigits.append(c); }
            else if (Character.isLetter(c)) letters++;
        }
        System.out.println("букв: " + letters + ", цифр: " + digits + " (" + onlyDigits + ")");
    }
}
`, input: 'Java 21 rocks' },
    ],
    quiz: [
      { q: 'Что выведет код?', code: code`
String s = "hello";
System.out.println(s.substring(1, 3));
`, options: ['el', 'ell', 'hel', 'll'], correct: 0, explain: 'substring(1, 3) — символы с индексами 1 и 2 (конец не включается).' },
      { q: 'Что выведет код?', code: code`
String s = "abc";
s.toUpperCase();
System.out.println(s);
`, options: ['ABC', 'abc', 'Abc', 'Ошибка'], correct: 1, explain: 'Строки неизменяемы — результат toUpperCase() не сохранили.' },
      { q: 'Как узнать длину строки s?', options: ['s.length', 's.length()', 's.size()', 'len(s)'], correct: 1, explain: 'У String это метод length(). А у массива — поле length без скобок.' },
    ],
  },

  arrays: {
    sections: [
      { h: 'Массивы',
        text: '`int[] a = new int[n]` создаёт массив из n нулей. Размер фиксирован: `a.length` (без скобок). Выход за границы — `ArrayIndexOutOfBoundsException`.',
        code: code`
import java.util.Arrays;

public class Main {
    public static void main(String[] args) {
        int[] a = {5, 3, 8, 1};
        System.out.println(a[0] + " " + a[a.length - 1] + " " + a.length);
        a[1] = 100;
        System.out.println(Arrays.toString(a));
        Arrays.sort(a);
        System.out.println(Arrays.toString(a));
    }
}
` },
      { h: 'ArrayList — список переменной длины',
        text: '`ArrayList<Integer>` растёт сам: `add`, `get(i)`, `set(i, x)`, `size()`, `remove`. В угловых скобках — класс-обёртка: `Integer`, а не `int`.',
        code: code`
import java.util.ArrayList;
import java.util.Collections;

public class Main {
    public static void main(String[] args) {
        ArrayList<Integer> list = new ArrayList<>();
        list.add(4); list.add(1); list.add(3);
        list.set(0, 10);
        System.out.println(list + " size=" + list.size() + " first=" + list.get(0));
        Collections.sort(list);
        System.out.println(list + " max=" + Collections.max(list));
    }
}
` },
      { h: 'Чтение массива и for-each',
        text: 'Читаем n, создаём массив и заполняем в цикле. Цикл `for (int x : a)` перебирает элементы.',
        code: code`
import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner in = new Scanner(System.in);
        int n = in.nextInt();
        int[] a = new int[n];
        for (int i = 0; i < n; i++) a[i] = in.nextInt();
        int sum = 0;
        for (int x : a) sum += x;
        System.out.println("сумма " + sum + ", среднее " + (double) sum / n);
    }
}
`, input: '4\n2 4 6 9' },
    ],
    quiz: [
      { q: 'Как узнать длину массива int[] a?', options: ['a.length()', 'a.length', 'a.size()', 'len(a)'], correct: 1, explain: 'У массива length — поле, без скобок.' },
      { q: 'Что выведет код?', code: code`
int[] a = new int[3];
System.out.println(a[1]);
`, options: ['null', '0', 'Ошибка', '1'], correct: 1, explain: 'Новый массив int заполнен нулями.' },
      { q: 'Почему пишут ArrayList<Integer>, а не ArrayList<int>?', options: ['Опечатка', 'Коллекции хранят только объекты, Integer — обёртка над int', 'int медленнее', 'Так короче'], correct: 1, explain: 'Generic-типы работают только с классами.' },
    ],
  },

  funcs: {
    sections: [
      { h: 'Статические методы',
        text: 'Функции в Java называются **методами** и живут внутри класса. Пока мы не создаём объекты, пишем `static`. Тип результата указывается перед именем, `void` — ничего не возвращает.',
        code: code`
public class Main {
    static int square(int x) {
        return x * x;
    }

    static void greet(String name) {
        System.out.println("Привет, " + name);
    }

    public static void main(String[] args) {
        System.out.println(square(7));
        greet("Алихан");
    }
}
` },
      { h: 'Передача аргументов',
        text: 'Примитивы (int, double) передаются **копией**. Массивы и объекты передаются ссылкой на тот же объект — изменения внутри метода видны снаружи.',
        code: code`
import java.util.Arrays;

public class Main {
    static void change(int x, int[] arr) {
        x = 100;
        arr[0] = 100;
    }

    public static void main(String[] args) {
        int a = 1;
        int[] b = {1, 2};
        change(a, b);
        System.out.println(a + " " + Arrays.toString(b));
    }
}
` },
      { h: 'Перегрузка',
        text: 'Несколько методов с одним именем, но разными параметрами — **перегрузка**. Java выбирает подходящий по типам аргументов.',
        code: code`
public class Main {
    static int maxOf(int a, int b) { return a > b ? a : b; }
    static double maxOf(double a, double b) { return a > b ? a : b; }
    static int maxOf(int a, int b, int c) { return maxOf(maxOf(a, b), c); }

    public static void main(String[] args) {
        System.out.println(maxOf(3, 9) + " " + maxOf(2.5, 1.5) + " " + maxOf(4, 8, 6));
    }
}
` },
    ],
    quiz: [
      { q: 'Что выведет код?', code: code`
static void inc(int x) { x++; }
// int a = 5; inc(a); System.out.println(a);
`, options: ['5', '6', '0', 'Ошибка'], correct: 0, explain: 'int передаётся копией — оригинал не меняется.' },
      { q: 'Зачем слово static у методов в Main?', options: ['Чтобы вызывать без создания объекта', 'Чтобы метод был быстрее', 'Чтобы метод нельзя было менять', 'Это обязательное слово для всех методов'], correct: 0, explain: 'static-метод принадлежит классу, а не объекту.' },
      { q: 'Что такое перегрузка методов?', options: ['Слишком длинный метод', 'Методы с одним именем и разными параметрами', 'Рекурсия', 'Переопределение в наследнике'], correct: 1, explain: 'Overloading — разные сигнатуры у одного имени.' },
    ],
  },

  maps: {
    sections: [
      { h: 'HashMap',
        text: '`HashMap<K, V>` хранит пары ключ → значение. `put`, `get`, `containsKey`, `getOrDefault`, `size`. Если ключа нет, `get` вернёт `null`.',
        code: code`
import java.util.HashMap;

public class Main {
    public static void main(String[] args) {
        HashMap<String, String> phones = new HashMap<>();
        phones.put("alice", "123");
        phones.put("bob", "456");
        System.out.println(phones.get("alice") + " " + phones.size());
        System.out.println(phones.get("zoe"));
        System.out.println(phones.getOrDefault("zoe", "NOT FOUND"));
    }
}
` },
      { h: 'Подсчёт частот',
        text: 'Классический приём: `map.put(key, map.getOrDefault(key, 0) + 1)` или `map.merge(key, 1, Integer::sum)`.',
        code: code`
import java.util.HashMap;
import java.util.Map;

public class Main {
    public static void main(String[] args) {
        HashMap<Character, Integer> counts = new HashMap<>();
        for (char c : "hello".toCharArray())
            counts.put(c, counts.getOrDefault(c, 0) + 1);
        for (Map.Entry<Character, Integer> e : counts.entrySet())
            System.out.println(e.getKey() + ": " + e.getValue());
    }
}
` },
      { h: 'TreeMap и HashSet',
        text: '`HashMap` не гарантирует порядок ключей! Если нужен алфавитный порядок — `TreeMap`. `HashSet` / `TreeSet` — множества уникальных значений.',
        code: code`
import java.util.*;

public class Main {
    public static void main(String[] args) {
        TreeMap<String, Integer> scores = new TreeMap<>();
        scores.put("Dana", 90); scores.put("Arman", 75); scores.put("Bek", 82);
        System.out.println(scores);
        TreeSet<Integer> set = new TreeSet<>(List.of(5, 1, 5, 3, 1));
        System.out.println(set + " (" + set.size() + " уникальных)");
    }
}
` },
    ],
    quiz: [
      { q: 'Что вернёт map.get(key), если ключа нет?', options: ['0', 'null', 'Исключение', 'Пустую строку'], correct: 1, explain: 'HashMap.get возвращает null для отсутствующего ключа.' },
      { q: 'Какой класс хранит ключи по алфавиту?', options: ['HashMap', 'TreeMap', 'ArrayList', 'HashSet'], correct: 1, explain: 'TreeMap — сортированный словарь.' },
      { q: 'Что выведет код?', code: code`
HashMap<String, Integer> m = new HashMap<>();
m.put("a", 1);
m.put("a", 2);
System.out.println(m.size() + " " + m.get("a"));
`, options: ['2 1', '1 2', '2 2', '1 1'], correct: 1, explain: 'Ключ один, второе put перезаписывает значение.' },
    ],
  },

  recursion: {
    sections: [
      { h: 'Рекурсия',
        text: 'Метод вызывает сам себя для меньшей задачи. Обязателен **базовый случай**, иначе JVM выбросит `StackOverflowError`.',
        code: code`
public class Main {
    static void countdown(int n) {
        if (n == 0) {
            System.out.println("Старт!");
            return;
        }
        System.out.println(n);
        countdown(n - 1);
    }

    public static void main(String[] args) {
        countdown(3);
    }
}
` },
      { h: 'Факториал и Фибоначчи',
        text: 'Для больших результатов используй `long`, а для огромных — `java.math.BigInteger`.',
        code: code`
public class Main {
    static long fact(int n) {
        if (n == 0) return 1;
        return n * fact(n - 1);
    }

    static int fib(int n) {
        if (n < 2) return n;
        return fib(n - 1) + fib(n - 2);
    }

    public static void main(String[] args) {
        System.out.println(fact(20) + " " + fib(15));
    }
}
` },
      { h: 'Рекурсия со строками',
        text: 'Двоичная запись: toBin(n) = toBin(n / 2) + (n % 2). Сумма цифр: последняя цифра + сумма цифр остального.',
        code: code`
public class Main {
    static String toBin(int n) {
        if (n < 2) return String.valueOf(n);
        return toBin(n / 2) + (n % 2);
    }

    static int digitsSum(int n) {
        return n < 10 ? n : n % 10 + digitsSum(n / 10);
    }

    public static void main(String[] args) {
        System.out.println(toBin(13) + " " + digitsSum(98765));
    }
}
` },
    ],
    quiz: [
      { q: 'Какую ошибку выдаст Java при бесконечной рекурсии?', options: ['OutOfMemoryError', 'StackOverflowError', 'RecursionError', 'NullPointerException'], correct: 1, explain: 'Стек вызовов переполняется.' },
      { q: 'Что вернёт f(3)?', code: code`
static int f(int n) {
    if (n == 1) return 1;
    return n * f(n - 1);
}
`, options: ['3', '6', '9', 'StackOverflowError'], correct: 1, explain: '3 · 2 · 1 = 6.' },
      { q: 'Что вернёт f(0) из предыдущего вопроса?', options: ['0', '1', 'StackOverflowError', '-1'], correct: 2, explain: 'Базовый случай n == 1 никогда не наступит: 0, -1, -2, …' },
    ],
  },

  oop: {
    sections: [
      { h: 'Класс и объект',
        text: 'Класс — чертёж, объект — экземпляр, созданный через `new`. **Конструктор** называется как класс, `this` — ссылка на текущий объект.',
        code: code`
class Dog {
    String name;
    int age;

    Dog(String name, int age) {
        this.name = name;
        this.age = age;
    }

    String bark() {
        return name + ": Гав!";
    }
}

public class Main {
    public static void main(String[] args) {
        Dog rex = new Dog("Рекс", 3);
        System.out.println(rex.name + " " + rex.age);
        System.out.println(rex.bark());
    }
}
` },
      { h: 'Инкапсуляция: private + геттеры',
        text: 'Поля делают `private`, а доступ дают через методы (геттеры/сеттеры). Объект сам контролирует корректность своих данных.',
        code: code`
class Counter {
    private int value = 0;

    void inc(int step) { value += step; }
    void inc() { inc(1); }
    int getValue() { return value; }
}

public class Main {
    public static void main(String[] args) {
        Counter a = new Counter(), b = new Counter();
        a.inc(); a.inc(); b.inc(10);
        System.out.println(a.getValue() + " " + b.getValue());
    }
}
` },
      { h: 'Наследование и полиморфизм',
        text: '`extends` — наследование. Метод можно переопределить с аннотацией `@Override`. Переменная типа родителя может хранить объект-наследник — вызовется его версия метода.',
        code: code`
class Animal {
    String name;
    Animal(String name) { this.name = name; }
    String speak() { return "..."; }
}

class Cat extends Animal {
    Cat(String name) { super(name); }
    @Override
    String speak() { return "Мяу"; }
}

public class Main {
    public static void main(String[] args) {
        Animal[] zoo = { new Animal("Некто"), new Cat("Барсик") };
        for (Animal a : zoo) System.out.println(a.name + " говорит " + a.speak());
    }
}
` },
    ],
    quiz: [
      { q: 'Каким словом создаётся объект?', options: ['create', 'new', 'make', 'object'], correct: 1, explain: 'Dog d = new Dog(...);' },
      { q: 'Что означает this.name = name;?', options: ['Ошибку', 'Поле объекта получает значение параметра', 'Создание новой переменной', 'Сравнение'], correct: 1, explain: 'this.name — поле объекта, name — параметр конструктора.' },
      { q: 'Каким словом класс наследует другой?', options: ['implements', 'extends', 'inherits', ':'], correct: 1, explain: 'class Cat extends Animal.' },
    ],
  },
};
