/**
 * Банк заданий Арены (битвы и дуэли) на трёх языках.
 *
 *   debug — программа с багом. Условие и тесты общие, а код с ошибкой, строки с багом,
 *           подсказки и исправление — свои для каждого языка (variants).
 *   race  — написать программу на скорость (условие общее, эталоны на 3 языках).
 *   boss  — финальная сложная задача.
 *   quiz  — общие вопросы по теории + «что выведет код?» для Python
 *           (вопросы из уроков курса тоже попадают в квиз Арены — см. tasks.js).
 *
 * Все задачи — ввод/вывод (stdin/stdout). `npm run verify` проверяет:
 * баг ломает тесты, исправление и эталоны их проходят.
 */
const code = (s) => s.raw[0].replace(/^\n/, '');
const T = (input, expected, hidden) => (hidden ? { input, expected, hidden: true } : { input, expected });

// ======================================================================= DEBUG
const debug = [
  {
    id: 'd-last', title: 'Последний элемент', difficulty: 1,
    description: 'В первой строке n (n ≥ 1), во второй — n чисел. Программа должна вывести последнее число.',
    tests: [T('3\n1 2 3', '3'), T('1\n7', '7'), T('2\n-5 9', '9', true)],
    variants: {
      python: {
        code: code`
n = int(input())
nums = list(map(int, input().split()))
print(nums[n])
`,
        bugLines: [3],
        hints: ['Запусти дебаггер и посмотри, чему равно n и какие индексы есть у списка.', 'Индексы начинаются с 0. У списка из 3 элементов последний индекс — 2.', 'Используй nums[n - 1] или nums[-1].'],
        explain: 'Ошибка «на единицу» (off-by-one): индекс n всегда за пределами списка из n элементов.',
        fix: code`
n = int(input())
nums = list(map(int, input().split()))
print(nums[-1])
`,
      },
      cpp: {
        code: code`
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<int> a(n);
    for (int i = 0; i < n; i++) cin >> a[i];
    cout << a[n] << endl;
    return 0;
}
`,
        bugLines: [10],
        hints: ['Какие индексы есть у vector из n элементов?', 'Индексы — от 0 до n - 1.', 'Последний элемент: a[n - 1] или a.back().'],
        explain: 'a[n] — выход за границы массива. В обычной сборке это «мусор» или падение, здесь включена проверка и видно ошибку.',
        fix: code`
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<int> a(n);
    for (int i = 0; i < n; i++) cin >> a[i];
    cout << a[n - 1] << endl;
    return 0;
}
`,
      },
      java: {
        code: code`
import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner in = new Scanner(System.in);
        int n = in.nextInt();
        int[] a = new int[n];
        for (int i = 0; i < n; i++) a[i] = in.nextInt();
        System.out.println(a[n]);
    }
}
`,
        bugLines: [9],
        hints: ['Прочитай текст исключения: какой индекс и какая длина?', 'Индексы массива — от 0 до a.length - 1.', 'Используй a[n - 1].'],
        explain: 'ArrayIndexOutOfBoundsException: индекс n равен длине массива — это уже за его концом.',
        fix: code`
import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner in = new Scanner(System.in);
        int n = in.nextInt();
        int[] a = new int[n];
        for (int i = 0; i < n; i++) a[i] = in.nextInt();
        System.out.println(a[n - 1]);
    }
}
`,
      },
    },
  },
  {
    id: 'd-evens', title: 'Сумма чётных', difficulty: 1,
    description: 'Дано n. Выведи сумму всех чётных чисел от 1 до n ВКЛЮЧИТЕЛЬНО.',
    tests: [T('10', '30'), T('4', '6'), T('1', '0', true), T('7', '12', true)],
    variants: {
      python: {
        code: code`
n = int(input())
total = 0
for i in range(1, n):
    if i % 2 == 0:
        total += i
print(total)
`,
        bugLines: [3],
        hints: ['Пройди тест с n = 4 по шагам: какие значения принимает i?', 'range(a, b) НЕ включает b.', 'Нужно range(1, n + 1).'],
        explain: 'range(1, n) останавливается на n − 1, поэтому само n не попадает в сумму.',
        fix: code`
n = int(input())
total = 0
for i in range(1, n + 1):
    if i % 2 == 0:
        total += i
print(total)
`,
      },
      cpp: {
        code: code`
#include <iostream>
using namespace std;

int main() {
    int n;
    cin >> n;
    int total = 0;
    for (int i = 1; i < n; i++) {
        if (i % 2 == 0) total += i;
    }
    cout << total << endl;
    return 0;
}
`,
        bugLines: [8],
        hints: ['При n = 4 должно получиться 2 + 4 = 6. Что получается?', 'Условие i < n не пускает в цикл само n.', 'Замени на i <= n.'],
        explain: 'Условие цикла i < n пропускает последнее значение — классическая ошибка на единицу.',
        fix: code`
#include <iostream>
using namespace std;

int main() {
    int n;
    cin >> n;
    int total = 0;
    for (int i = 1; i <= n; i++) {
        if (i % 2 == 0) total += i;
    }
    cout << total << endl;
    return 0;
}
`,
      },
      java: {
        code: code`
import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        int n = new Scanner(System.in).nextInt();
        int total = 0;
        for (int i = 1; i < n; i++) {
            if (i % 2 == 0) total += i;
        }
        System.out.println(total);
    }
}
`,
        bugLines: [7],
        hints: ['При n = 4 должно получиться 6.', 'Цикл не доходит до самого n.', 'Условие должно быть i <= n.'],
        explain: 'Условие i < n пропускает само n.',
        fix: code`
import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        int n = new Scanner(System.in).nextInt();
        int total = 0;
        for (int i = 1; i <= n; i++) {
            if (i % 2 == 0) total += i;
        }
        System.out.println(total);
    }
}
`,
      },
    },
  },
  {
    id: 'd-prime', title: 'Проверка на простоту', difficulty: 2,
    description: 'Выведи YES, если n — простое число, иначе NO. Напоминание: 0 и 1 — НЕ простые.',
    tests: [T('7', 'YES'), T('10', 'NO'), T('1', 'NO'), T('0', 'NO', true), T('2', 'YES', true)],
    variants: {
      python: {
        code: code`
n = int(input())
prime = True
for d in range(2, n):
    if n % d == 0:
        prime = False
print("YES" if prime else "NO")
`,
        bugLines: [2],
        hints: ['Запусти программу с вводом 1 в дебаггере. Сколько раз выполнится цикл?', 'range(2, 1) пустой — цикл не выполнится, prime останется True.', 'Начальное значение: prime = n >= 2'],
        explain: 'Граничный случай: для n < 2 цикл пустой, и программа ошибочно считает число простым.',
        fix: code`
n = int(input())
prime = n >= 2
for d in range(2, n):
    if n % d == 0:
        prime = False
print("YES" if prime else "NO")
`,
      },
      cpp: {
        code: code`
#include <iostream>
using namespace std;

int main() {
    int n;
    cin >> n;
    bool prime = true;
    for (int d = 2; d < n; d++) {
        if (n % d == 0) prime = false;
    }
    cout << (prime ? "YES" : "NO") << endl;
    return 0;
}
`,
        bugLines: [7],
        hints: ['Что будет при n = 1? Выполнится ли цикл хоть раз?', 'При n < 2 цикл пустой, prime остаётся true.', 'Инициализируй: bool prime = n >= 2;'],
        explain: 'Для n = 0 и n = 1 цикл не выполняется, а начальное значение true — неверно.',
        fix: code`
#include <iostream>
using namespace std;

int main() {
    int n;
    cin >> n;
    bool prime = n >= 2;
    for (int d = 2; d < n; d++) {
        if (n % d == 0) prime = false;
    }
    cout << (prime ? "YES" : "NO") << endl;
    return 0;
}
`,
      },
      java: {
        code: code`
import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        int n = new Scanner(System.in).nextInt();
        boolean prime = true;
        for (int d = 2; d < n; d++) {
            if (n % d == 0) prime = false;
        }
        System.out.println(prime ? "YES" : "NO");
    }
}
`,
        bugLines: [6],
        hints: ['Проверь n = 1: выполнится ли цикл?', 'Для n < 2 цикл пустой.', 'boolean prime = n >= 2;'],
        explain: 'Граничный случай n < 2 не обработан.',
        fix: code`
import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        int n = new Scanner(System.in).nextInt();
        boolean prime = n >= 2;
        for (int d = 2; d < n; d++) {
            if (n % d == 0) prime = false;
        }
        System.out.println(prime ? "YES" : "NO");
    }
}
`,
      },
    },
  },
  {
    id: 'd-avg', title: 'Среднее значение', difficulty: 2,
    description: 'В первой строке n, во второй — n целых чисел. Выведи их среднее арифметическое (дробное число). Если n = 0, выведи 0.',
    tests: [T('3\n2 4 6', '4'), T('2\n1 2', '1.5'), T('0\n\n', '0'), T('4\n1 1 1 2', '1.25', true)],
    variants: {
      python: {
        code: code`
n = int(input())
nums = list(map(int, input().split()))
total = 0
for x in nums:
    total += x
print(total / len(nums))
`,
        bugLines: [6],
        hints: ['Какая ошибка появляется на тесте с n = 0?', 'Делить на длину пустого списка — значит делить на 0.', 'Перед делением: if not nums: print(0), иначе среднее.'],
        explain: 'ZeroDivisionError: пустой список не обработан отдельно.',
        fix: code`
n = int(input())
nums = list(map(int, input().split()))
total = 0
for x in nums:
    total += x
print(total / len(nums) if nums else 0)
`,
      },
      cpp: {
        code: code`
#include <iostream>
using namespace std;

int main() {
    int n;
    cin >> n;
    int sum = 0;
    for (int i = 0; i < n; i++) {
        int x;
        cin >> x;
        sum += x;
    }
    if (n == 0) cout << 0 << endl;
    else cout << sum / n << endl;
    return 0;
}
`,
        bugLines: [14],
        hints: ['Тест 1 2 должен дать 1.5. Что выводится?', 'sum и n — целые, значит деление целочисленное.', 'Приведи к double: (double)sum / n.'],
        explain: 'Целочисленное деление: int / int в C++ отбрасывает дробную часть.',
        fix: code`
#include <iostream>
using namespace std;

int main() {
    int n;
    cin >> n;
    int sum = 0;
    for (int i = 0; i < n; i++) {
        int x;
        cin >> x;
        sum += x;
    }
    if (n == 0) cout << 0 << endl;
    else cout << (double)sum / n << endl;
    return 0;
}
`,
      },
      java: {
        code: code`
import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner in = new Scanner(System.in);
        int n = in.nextInt();
        int sum = 0;
        for (int i = 0; i < n; i++) sum += in.nextInt();
        if (n == 0) System.out.println(0);
        else System.out.println(sum / n);
    }
}
`,
        bugLines: [10],
        hints: ['Тест 1 2 должен дать 1.5.', 'int / int в Java — целочисленное деление.', 'Используй (double) sum / n.'],
        explain: 'sum / n — деление двух int, дробная часть теряется.',
        fix: code`
import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner in = new Scanner(System.in);
        int n = in.nextInt();
        int sum = 0;
        for (int i = 0; i < n; i++) sum += in.nextInt();
        if (n == 0) System.out.println(0);
        else System.out.println((double) sum / n);
    }
}
`,
      },
    },
  },
  {
    id: 'd-vowels', title: 'Подсчёт гласных', difficulty: 1,
    description: 'Дана строка. Посчитай количество гласных латинских букв (a, e, i, o, u) без учёта регистра.',
    tests: [T('hello', '2'), T('AEIOU', '5'), T('Python Battle', '3', true)],
    variants: {
      python: {
        code: code`
s = input()
count = 0
for ch in s:
    if ch in "aeiou":
        count += 1
print(count)
`,
        bugLines: [4],
        hints: ['Пройди тест "AEIOU" по шагам — чему равно ch?', '"A" и "a" — разные символы.', 'Сравнивай ch.lower() in "aeiou".'],
        explain: 'Проверка учитывает только строчные буквы — заглавные гласные пропускаются.',
        fix: code`
s = input()
count = 0
for ch in s:
    if ch.lower() in "aeiou":
        count += 1
print(count)
`,
      },
      cpp: {
        code: code`
#include <iostream>
#include <string>
using namespace std;

int main() {
    string s;
    getline(cin, s);
    int count = 0;
    string vowels = "aeiou";
    for (char c : s) {
        if (vowels.find(c) != string::npos) count++;
    }
    cout << count << endl;
    return 0;
}
`,
        bugLines: [11],
        hints: ['На каком тесте ошибка? Что особенного в "AEIOU"?', 'Заглавные буквы не входят в строку "aeiou".', 'Ищи tolower(c) (нужен <cctype>).'],
        explain: 'Регистр не учитывается: заглавные гласные не находятся в "aeiou".',
        fix: code`
#include <iostream>
#include <string>
#include <cctype>
using namespace std;

int main() {
    string s;
    getline(cin, s);
    int count = 0;
    string vowels = "aeiou";
    for (char c : s) {
        if (vowels.find((char)tolower(c)) != string::npos) count++;
    }
    cout << count << endl;
    return 0;
}
`,
      },
      java: {
        code: code`
import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        String s = new Scanner(System.in).nextLine();
        int count = 0;
        for (char c : s.toCharArray()) {
            if ("aeiou".indexOf(c) >= 0) count++;
        }
        System.out.println(count);
    }
}
`,
        bugLines: [8],
        hints: ['Что особенного в тесте "AEIOU"?', 'indexOf чувствителен к регистру.', 'Используй Character.toLowerCase(c).'],
        explain: 'Заглавные гласные не находятся в строке "aeiou".',
        fix: code`
import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        String s = new Scanner(System.in).nextLine();
        int count = 0;
        for (char c : s.toCharArray()) {
            if ("aeiou".indexOf(Character.toLowerCase(c)) >= 0) count++;
        }
        System.out.println(count);
    }
}
`,
      },
    },
  },
  {
    id: 'd-fib', title: 'Числа Фибоначчи', difficulty: 2,
    description: 'Выведи n-е число Фибоначчи: F(0)=0, F(1)=1, F(2)=1, F(5)=5.',
    tests: [T('1', '1'), T('2', '1'), T('5', '5'), T('10', '55', true)],
    variants: {
      python: {
        code: code`
n = int(input())
a, b = 0, 1
for _ in range(n):
    a = b
    b = a + b
print(a)
`,
        bugLines: [4, 5],
        hints: ['Пройди n = 2 по шагам и следи за a и b после строки 4.', 'В строке 5 используется уже НОВОЕ значение a, а нужно старое.', 'Обнови обе переменные одновременно: a, b = b, a + b'],
        explain: 'Последовательное присваивание портит состояние: к моменту b = a + b значение a уже перезаписано.',
        fix: code`
n = int(input())
a, b = 0, 1
for _ in range(n):
    a, b = b, a + b
print(a)
`,
      },
      cpp: {
        code: code`
#include <iostream>
using namespace std;

int main() {
    int n;
    cin >> n;
    long long a = 0, b = 1;
    for (int i = 0; i < n; i++) {
        a = b;
        b = a + b;
    }
    cout << a << endl;
    return 0;
}
`,
        bugLines: [9, 10],
        hints: ['Выпиши значения a и b на бумаге для n = 3.', 'После a = b старое значение a потеряно.', 'Используй временную переменную: long long t = a + b; a = b; b = t;'],
        explain: 'К моменту b = a + b значение a уже перезаписано — нужна временная переменная.',
        fix: code`
#include <iostream>
using namespace std;

int main() {
    int n;
    cin >> n;
    long long a = 0, b = 1;
    for (int i = 0; i < n; i++) {
        long long t = a + b;
        a = b;
        b = t;
    }
    cout << a << endl;
    return 0;
}
`,
      },
      java: {
        code: code`
import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        int n = new Scanner(System.in).nextInt();
        long a = 0, b = 1;
        for (int i = 0; i < n; i++) {
            a = b;
            b = a + b;
        }
        System.out.println(a);
    }
}
`,
        bugLines: [8, 9],
        hints: ['Проследи a и b для n = 3.', 'После a = b старое a потеряно.', 'long t = a + b; a = b; b = t;'],
        explain: 'Порядок присваиваний портит значения — нужна временная переменная.',
        fix: code`
import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        int n = new Scanner(System.in).nextInt();
        long a = 0, b = 1;
        for (int i = 0; i < n; i++) {
            long t = a + b;
            a = b;
            b = t;
        }
        System.out.println(a);
    }
}
`,
      },
    },
  },
  {
    id: 'd-bsearch', title: 'Бинарный поиск', difficulty: 3,
    description: 'Дан отсортированный массив: n, затем n чисел, затем искомое число target. Выведи индекс target (с нуля) или -1, если его нет.',
    tests: [T('5\n1 3 5 7 9\n7', '3'), T('5\n1 3 5 7 9\n10', '-1'), T('0\n\n1', '-1', true), T('2\n2 4\n2', '0', true)],
    variants: {
      python: {
        code: code`
n = int(input())
arr = list(map(int, input().split()))
target = int(input())
lo, hi = 0, len(arr)
ans = -1
while lo <= hi:
    mid = (lo + hi) // 2
    if arr[mid] == target:
        ans = mid
        break
    elif arr[mid] < target:
        lo = mid + 1
    else:
        hi = mid - 1
print(ans)
`,
        bugLines: [4],
        hints: ['Запусти тест с target = 10 и смотри на lo, hi, mid на последних шагах.', 'Когда lo == hi == len(arr), обращение arr[mid] выходит за границы.', 'Правая граница — последний ИНДЕКС: hi = len(arr) - 1.'],
        explain: 'hi = len(arr) указывает за конец списка, и при поиске большого числа mid выходит за пределы.',
        fix: code`
n = int(input())
arr = list(map(int, input().split()))
target = int(input())
lo, hi = 0, len(arr) - 1
ans = -1
while lo <= hi:
    mid = (lo + hi) // 2
    if arr[mid] == target:
        ans = mid
        break
    elif arr[mid] < target:
        lo = mid + 1
    else:
        hi = mid - 1
print(ans)
`,
      },
      cpp: {
        code: code`
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, target;
    cin >> n;
    vector<int> a(n);
    for (int i = 0; i < n; i++) cin >> a[i];
    cin >> target;
    int lo = 0, hi = n, ans = -1;
    while (lo <= hi) {
        int mid = (lo + hi) / 2;
        if (a[mid] == target) { ans = mid; break; }
        else if (a[mid] < target) lo = mid + 1;
        else hi = mid - 1;
    }
    cout << ans << endl;
    return 0;
}
`,
        bugLines: [11],
        hints: ['Что происходит при target больше всех элементов?', 'mid может стать равным n — за границей массива.', 'hi = n - 1.'],
        explain: 'Правая граница hi = n указывает за конец массива.',
        fix: code`
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, target;
    cin >> n;
    vector<int> a(n);
    for (int i = 0; i < n; i++) cin >> a[i];
    cin >> target;
    int lo = 0, hi = n - 1, ans = -1;
    while (lo <= hi) {
        int mid = (lo + hi) / 2;
        if (a[mid] == target) { ans = mid; break; }
        else if (a[mid] < target) lo = mid + 1;
        else hi = mid - 1;
    }
    cout << ans << endl;
    return 0;
}
`,
      },
      java: {
        code: code`
import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner in = new Scanner(System.in);
        int n = in.nextInt();
        int[] a = new int[n];
        for (int i = 0; i < n; i++) a[i] = in.nextInt();
        int target = in.nextInt();
        int lo = 0, hi = n, ans = -1;
        while (lo <= hi) {
            int mid = (lo + hi) / 2;
            if (a[mid] == target) { ans = mid; break; }
            else if (a[mid] < target) lo = mid + 1;
            else hi = mid - 1;
        }
        System.out.println(ans);
    }
}
`,
        bugLines: [10],
        hints: ['Какой индекс в исключении?', 'mid может стать равным n.', 'hi = n - 1.'],
        explain: 'hi = n — за концом массива, отсюда ArrayIndexOutOfBoundsException.',
        fix: code`
import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner in = new Scanner(System.in);
        int n = in.nextInt();
        int[] a = new int[n];
        for (int i = 0; i < n; i++) a[i] = in.nextInt();
        int target = in.nextInt();
        int lo = 0, hi = n - 1, ans = -1;
        while (lo <= hi) {
            int mid = (lo + hi) / 2;
            if (a[mid] == target) { ans = mid; break; }
            else if (a[mid] < target) lo = mid + 1;
            else hi = mid - 1;
        }
        System.out.println(ans);
    }
}
`,
      },
    },
  },

  // ---------------------------------------------------------------- только Python
  {
    id: 'd-py-words', title: 'Частота слов', difficulty: 2,
    description: 'Дана строка из слов. Выведи каждое слово и сколько раз оно встретилось, в алфавитном порядке.',
    tests: [T('b a b', 'a 1\nb 2'), T('go go go', 'go 3'), T('x y x z', 'x 2\ny 1\nz 1', true)],
    variants: {
      python: {
        code: code`
words = input().split()
counts = {}
for w in words:
    counts[w] += 1
for w in sorted(counts):
    print(w, counts[w])
`,
        bugLines: [4],
        hints: ['Какую ошибку выдаёт первый тест и на каком слове?', 'Нельзя прибавить 1 к ключу, которого ещё нет в словаре.', 'counts[w] = counts.get(w, 0) + 1'],
        explain: 'KeyError: при первой встрече слова ключа в словаре ещё нет.',
        fix: code`
words = input().split()
counts = {}
for w in words:
    counts[w] = counts.get(w, 0) + 1
for w in sorted(counts):
    print(w, counts[w])
`,
      },
    },
  },
  {
    id: 'd-py-palindrome', title: 'Палиндром', difficulty: 2,
    description: 'Выведи YES, если фраза читается одинаково в обе стороны (без учёта пробелов и регистра), иначе NO.',
    tests: [T('level', 'YES'), T('Never odd or even', 'YES'), T('code', 'NO')],
    variants: {
      python: {
        code: code`
s = input().lower().replace(" ", "")
if s == s.reverse():
    print("YES")
else:
    print("NO")
`,
        bugLines: [2],
        hints: ['Прочитай текст ошибки: у какого объекта нет метода?', 'reverse() есть у списков, но не у строк.', 'Разверни строку срезом: s[::-1].'],
        explain: 'AttributeError: у str нет метода reverse(). Строку разворачивают срезом s[::-1].',
        fix: code`
s = input().lower().replace(" ", "")
if s == s[::-1]:
    print("YES")
else:
    print("NO")
`,
      },
    },
  },
  {
    id: 'd-py-basket', title: 'Корзины покупателей', difficulty: 3,
    description: 'Первая строка — число покупателей n, далее для каждого строка с товарами через пробел. Для каждого покупателя выведи его товары через запятую (корзина у каждого своя!).',
    tests: [T('2\napple\nmilk bread', 'apple\nmilk,bread'), T('3\na\nb\nc', 'a\nb\nc'), T('1\nx y', 'x,y', true)],
    variants: {
      python: {
        code: code`
def fill_basket(items, basket=[]):
    for item in items:
        basket.append(item)
    return basket

n = int(input())
for _ in range(n):
    b = fill_basket(input().split())
    print(",".join(b))
`,
        bugLines: [1],
        hints: ['Посмотри в дебаггере, что лежит в basket при втором вызове.', 'Список по умолчанию создаётся ОДИН раз — при объявлении функции.', 'Используй basket=None и внутри: if basket is None: basket = []'],
        explain: 'Изменяемый аргумент по умолчанию общий для всех вызовов, поэтому товары «перетекают» между корзинами.',
        fix: code`
def fill_basket(items, basket=None):
    if basket is None:
        basket = []
    for item in items:
        basket.append(item)
    return basket

n = int(input())
for _ in range(n):
    b = fill_basket(input().split())
    print(",".join(b))
`,
      },
    },
  },

  // ---------------------------------------------------------------- только C++
  {
    id: 'd-cpp-overflow', title: 'Большая сумма', difficulty: 2,
    description: 'Дано n и n чисел (каждое до 10⁹). Выведи их сумму.',
    tests: [T('3\n1 2 3', '6'), T('3\n1000000000 1000000000 1000000000', '3000000000'), T('2\n2000000000 2000000000', '4000000000', true)],
    variants: {
      cpp: {
        code: code`
#include <iostream>
using namespace std;

int main() {
    int n;
    cin >> n;
    int sum = 0;
    for (int i = 0; i < n; i++) {
        long long x;
        cin >> x;
        sum += x;
    }
    cout << sum << endl;
    return 0;
}
`,
        bugLines: [7],
        hints: ['Сколько максимум вмещает int?', 'int хранит примерно до 2,1 миллиарда — сумма переполняется.', 'Сделай sum типа long long.'],
        explain: 'Переполнение int: сумма больше 2³¹−1 «заворачивается» в отрицательное число.',
        fix: code`
#include <iostream>
using namespace std;

int main() {
    int n;
    cin >> n;
    long long sum = 0;
    for (int i = 0; i < n; i++) {
        long long x;
        cin >> x;
        sum += x;
    }
    cout << sum << endl;
    return 0;
}
`,
      },
    },
  },
  {
    id: 'd-cpp-assign', title: 'Ноль или не ноль', difficulty: 1,
    description: 'Дано целое число x. Выведи ZERO, если x равно нулю, иначе NONZERO.',
    tests: [T('0', 'ZERO'), T('5', 'NONZERO'), T('-3', 'NONZERO', true)],
    variants: {
      cpp: {
        code: code`
#include <iostream>
using namespace std;

int main() {
    int x;
    cin >> x;
    if (x = 0) cout << "ZERO" << endl;
    else cout << "NONZERO" << endl;
    return 0;
}
`,
        bugLines: [7],
        hints: ['Внимательно посмотри на условие в if.', '= — это присваивание, а не сравнение.', 'Нужно x == 0.'],
        explain: 'if (x = 0) присваивает 0 и проверяет его — условие всегда ложно.',
        fix: code`
#include <iostream>
using namespace std;

int main() {
    int x;
    cin >> x;
    if (x == 0) cout << "ZERO" << endl;
    else cout << "NONZERO" << endl;
    return 0;
}
`,
      },
    },
  },
  {
    id: 'd-cpp-switch', title: 'Оценка словами', difficulty: 2,
    description: 'Дана оценка от 2 до 5. Выведи: 5 → excellent, 4 → good, 3 → ok, 2 → bad.',
    tests: [T('5', 'excellent'), T('4', 'good'), T('2', 'bad'), T('3', 'ok', true)],
    variants: {
      cpp: {
        code: code`
#include <iostream>
using namespace std;

int main() {
    int g;
    cin >> g;
    switch (g) {
        case 5: cout << "excellent" << endl;
        case 4: cout << "good" << endl; break;
        case 3: cout << "ok" << endl; break;
        default: cout << "bad" << endl;
    }
    return 0;
}
`,
        bugLines: [8],
        hints: ['Что печатается для оценки 5?', 'После case без break выполнение «проваливается» в следующий case.', 'Добавь break после "excellent".'],
        explain: 'Пропущен break: для 5 печатается и excellent, и good.',
        fix: code`
#include <iostream>
using namespace std;

int main() {
    int g;
    cin >> g;
    switch (g) {
        case 5: cout << "excellent" << endl; break;
        case 4: cout << "good" << endl; break;
        case 3: cout << "ok" << endl; break;
        default: cout << "bad" << endl;
    }
    return 0;
}
`,
      },
    },
  },

  // ---------------------------------------------------------------- только Java
  {
    id: 'd-java-equals', title: 'Пароль', difficulty: 2,
    description: 'Дано слово. Если это пароль secret, выведи ACCESS, иначе DENIED.',
    tests: [T('secret', 'ACCESS'), T('qwerty', 'DENIED'), T('Secret', 'DENIED', true)],
    variants: {
      java: {
        code: code`
import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        String word = new Scanner(System.in).next();
        if (word == "secret") System.out.println("ACCESS");
        else System.out.println("DENIED");
    }
}
`,
        bugLines: [6],
        hints: ['Почему даже правильный пароль не проходит?', '== сравнивает ссылки на объекты, а не текст.', 'Используй word.equals("secret").'],
        explain: 'Строка из Scanner — новый объект, поэтому == даёт false. Строки сравнивают через equals.',
        fix: code`
import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        String word = new Scanner(System.in).next();
        if (word.equals("secret")) System.out.println("ACCESS");
        else System.out.println("DENIED");
    }
}
`,
      },
    },
  },
  {
    id: 'd-java-overflow', title: 'Произведение', difficulty: 2,
    description: 'Дано n и n целых чисел (каждое до 10⁶). Выведи их произведение (результат помещается в 64 бита).',
    tests: [T('3\n2 3 4', '24'), T('2\n1000000 1000000', '1000000000000'), T('3\n1000 1000 1000', '1000000000', true)],
    variants: {
      java: {
        code: code`
import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner in = new Scanner(System.in);
        int n = in.nextInt();
        int product = 1;
        for (int i = 0; i < n; i++) product *= in.nextInt();
        System.out.println(product);
    }
}
`,
        bugLines: [7],
        hints: ['10⁶ · 10⁶ = 10¹² — а сколько вмещает int?', 'int переполняется после ~2,1·10⁹.', 'Используй long product = 1;'],
        explain: 'Переполнение int: произведение не помещается в 32 бита.',
        fix: code`
import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner in = new Scanner(System.in);
        int n = in.nextInt();
        long product = 1;
        for (int i = 0; i < n; i++) product *= in.nextInt();
        System.out.println(product);
    }
}
`,
      },
    },
  },
  {
    id: 'd-java-nextline', title: 'Повтори имя', difficulty: 3,
    description: 'В первой строке число k, во второй — имя (может содержать пробелы). Выведи имя k раз, каждое в новой строке.',
    tests: [T('2\nAli Khan', 'Ali Khan\nAli Khan'), T('1\nDana', 'Dana'), T('3\nA B', 'A B\nA B\nA B', true)],
    variants: {
      java: {
        code: code`
import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner in = new Scanner(System.in);
        int k = in.nextInt();
        String name = in.nextLine();
        for (int i = 0; i < k; i++) System.out.println(name);
    }
}
`,
        bugLines: [7],
        hints: ['Что оказывается в name? Выведи его в скобках.', 'После nextInt() конец строки остаётся в потоке, и nextLine() читает пустоту.', 'Вызови in.nextLine() один раз перед чтением имени.'],
        explain: 'Ловушка Scanner: nextLine() после nextInt() возвращает пустую строку.',
        fix: code`
import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner in = new Scanner(System.in);
        int k = in.nextInt();
        in.nextLine();
        String name = in.nextLine();
        for (int i = 0; i < k; i++) System.out.println(name);
    }
}
`,
      },
    },
  },
];

// ======================================================================= RACE
const race = [
  {
    id: 'r-fizzbuzz', title: 'FizzBuzz',
    description: 'Дано n. Для каждого числа от 1 до n выведи в отдельной строке: FizzBuzz, если оно делится на 3 и на 5; Fizz — если на 3; Buzz — если на 5; иначе само число.',
    tests: [T('5', '1\n2\nFizz\n4\nBuzz'), T('15', '1\n2\nFizz\n4\nBuzz\nFizz\n7\n8\nFizz\nBuzz\n11\nFizz\n13\n14\nFizzBuzz'), T('1', '1', true), T('3', '1\n2\nFizz', true)],
    solutions: {
      python: 'n = int(input())\nfor i in range(1, n + 1):\n    if i % 15 == 0: print("FizzBuzz")\n    elif i % 3 == 0: print("Fizz")\n    elif i % 5 == 0: print("Buzz")\n    else: print(i)\n',
      cpp: '#include <iostream>\nusing namespace std;\nint main() {\n    int n; cin >> n;\n    for (int i = 1; i <= n; i++) {\n        if (i % 15 == 0) cout << "FizzBuzz";\n        else if (i % 3 == 0) cout << "Fizz";\n        else if (i % 5 == 0) cout << "Buzz";\n        else cout << i;\n        cout << endl;\n    }\n}\n',
      java: 'import java.util.Scanner;\npublic class Main {\n    public static void main(String[] args) {\n        int n = new Scanner(System.in).nextInt();\n        for (int i = 1; i <= n; i++)\n            System.out.println(i % 15 == 0 ? "FizzBuzz" : i % 3 == 0 ? "Fizz" : i % 5 == 0 ? "Buzz" : String.valueOf(i));\n    }\n}\n',
    },
  },
  {
    id: 'r-second', title: 'Второй максимум',
    description: 'Дано n, затем n чисел. Выведи второе по величине РАЗЛИЧНОЕ число. Если такого нет — выведи NONE.',
    tests: [T('5\n3 1 4 4 2', '3'), T('2\n5 5', 'NONE'), T('2\n1 2', '1'), T('3\n-1 -5 -3', '-3', true), T('1\n9', 'NONE', true)],
    solutions: {
      python: 'n = int(input())\nu = sorted(set(map(int, input().split())))\nprint(u[-2] if len(u) >= 2 else "NONE")\n',
      cpp: '#include <iostream>\n#include <set>\nusing namespace std;\nint main() {\n    int n; cin >> n;\n    set<int> s;\n    for (int i = 0; i < n; i++) { int x; cin >> x; s.insert(x); }\n    if (s.size() < 2) cout << "NONE" << endl;\n    else cout << *next(s.rbegin()) << endl;\n}\n',
      java: 'import java.util.*;\npublic class Main {\n    public static void main(String[] args) {\n        Scanner in = new Scanner(System.in);\n        int n = in.nextInt();\n        TreeSet<Integer> s = new TreeSet<>();\n        for (int i = 0; i < n; i++) s.add(in.nextInt());\n        if (s.size() < 2) System.out.println("NONE");\n        else System.out.println(s.lower(s.last()));\n    }\n}\n',
    },
  },
  {
    id: 'r-anagram', title: 'Анаграммы',
    description: 'Даны две строки (каждая в своей строке, латиница и пробелы). Выведи YES, если они анаграммы без учёта пробелов и регистра, иначе NO.',
    tests: [T('listen\nsilent', 'YES'), T('Dormitory\ndirty room', 'YES'), T('abc\nabd', 'NO'), T('aab\nabb', 'NO', true)],
    solutions: {
      python: 'f = lambda s: sorted(s.lower().replace(" ", ""))\na = input()\nb = input()\nprint("YES" if f(a) == f(b) else "NO")\n',
      cpp: '#include <iostream>\n#include <string>\n#include <algorithm>\n#include <cctype>\nusing namespace std;\nstring norm(string s) {\n    string r;\n    for (char c : s) if (c != \' \') r += (char)tolower(c);\n    sort(r.begin(), r.end());\n    return r;\n}\nint main() {\n    string a, b;\n    getline(cin, a); getline(cin, b);\n    cout << (norm(a) == norm(b) ? "YES" : "NO") << endl;\n}\n',
      java: 'import java.util.*;\npublic class Main {\n    static String norm(String s) {\n        char[] c = s.replace(" ", "").toLowerCase().toCharArray();\n        Arrays.sort(c);\n        return new String(c);\n    }\n    public static void main(String[] args) {\n        Scanner in = new Scanner(System.in);\n        String a = in.nextLine(), b = in.nextLine();\n        System.out.println(norm(a).equals(norm(b)) ? "YES" : "NO");\n    }\n}\n',
    },
  },
  {
    id: 'r-compress', title: 'Сжатие строки',
    description: 'Сожми подряд идущие одинаковые символы: aaabcc → a3bc2 (одиночный символ — без цифры). Строка из латинских букв.',
    tests: [T('aaabcc', 'a3bc2'), T('abc', 'abc'), T('zzzzzzzzzzzz', 'z12'), T('aabaa', 'a2ba2', true), T('q', 'q', true)],
    solutions: {
      python: 's = input()\nout = []\ni = 0\nwhile i < len(s):\n    j = i\n    while j < len(s) and s[j] == s[i]:\n        j += 1\n    out.append(s[i] + (str(j - i) if j - i > 1 else ""))\n    i = j\nprint("".join(out))\n',
      cpp: '#include <iostream>\n#include <string>\nusing namespace std;\nint main() {\n    string s, out;\n    getline(cin, s);\n    for (size_t i = 0; i < s.size();) {\n        size_t j = i;\n        while (j < s.size() && s[j] == s[i]) j++;\n        out += s[i];\n        if (j - i > 1) out += to_string(j - i);\n        i = j;\n    }\n    cout << out << endl;\n}\n',
      java: 'import java.util.Scanner;\npublic class Main {\n    public static void main(String[] args) {\n        String s = new Scanner(System.in).nextLine();\n        StringBuilder out = new StringBuilder();\n        int i = 0;\n        while (i < s.length()) {\n            int j = i;\n            while (j < s.length() && s.charAt(j) == s.charAt(i)) j++;\n            out.append(s.charAt(i));\n            if (j - i > 1) out.append(j - i);\n            i = j;\n        }\n        System.out.println(out);\n    }\n}\n',
    },
  },
  {
    id: 'r-digroot', title: 'Цифровой корень',
    description: 'Складывай цифры числа, пока не останется одна цифра: 493 → 4+9+3=16 → 1+6=7. Выведи эту цифру.',
    tests: [T('493', '7'), T('5', '5'), T('0', '0'), T('999999', '9', true), T('1000000000', '1', true)],
    solutions: {
      python: 'n = int(input())\nwhile n >= 10:\n    n = sum(int(c) for c in str(n))\nprint(n)\n',
      cpp: '#include <iostream>\nusing namespace std;\nint main() {\n    long long n; cin >> n;\n    while (n >= 10) {\n        long long s = 0;\n        while (n > 0) { s += n % 10; n /= 10; }\n        n = s;\n    }\n    cout << n << endl;\n}\n',
      java: 'import java.util.Scanner;\npublic class Main {\n    public static void main(String[] args) {\n        long n = new Scanner(System.in).nextLong();\n        while (n >= 10) {\n            long s = 0;\n            while (n > 0) { s += n % 10; n /= 10; }\n            n = s;\n        }\n        System.out.println(n);\n    }\n}\n',
    },
  },
];

// ======================================================================= BOSS
const boss = [
  {
    id: 'b-brackets', title: 'Скобочный щит',
    description: 'Дана строка. Выведи YES, если все скобки ()[]{} в ней правильно сбалансированы, иначе NO. Остальные символы игнорируй.',
    tests: [T('([]{})', 'YES'), T('([)]', 'NO'), T('print(a[0])', 'YES'), T('((', 'NO', true), T('}{', 'NO', true), T('{[()()]}x', 'YES', true)],
    solutions: {
      python: 's = input()\npairs = {")": "(", "]": "[", "}": "{"}\nst = []\nok = True\nfor ch in s:\n    if ch in "([{":\n        st.append(ch)\n    elif ch in pairs:\n        if not st or st.pop() != pairs[ch]:\n            ok = False\n            break\nprint("YES" if ok and not st else "NO")\n',
      cpp: '#include <iostream>\n#include <string>\n#include <stack>\nusing namespace std;\nint main() {\n    string s; getline(cin, s);\n    stack<char> st;\n    bool ok = true;\n    for (char c : s) {\n        if (c == \'(\' || c == \'[\' || c == \'{\') st.push(c);\n        else if (c == \')\' || c == \']\' || c == \'}\') {\n            char need = c == \')\' ? \'(\' : c == \']\' ? \'[\' : \'{\';\n            if (st.empty() || st.top() != need) { ok = false; break; }\n            st.pop();\n        }\n    }\n    cout << (ok && st.empty() ? "YES" : "NO") << endl;\n}\n',
      java: 'import java.util.*;\npublic class Main {\n    public static void main(String[] args) {\n        String s = new Scanner(System.in).nextLine();\n        ArrayDeque<Character> st = new ArrayDeque<>();\n        boolean ok = true;\n        for (char c : s.toCharArray()) {\n            if ("([{".indexOf(c) >= 0) st.push(c);\n            else if (")]}".indexOf(c) >= 0) {\n                char need = "([{".charAt(")]}".indexOf(c));\n                if (st.isEmpty() || st.pop() != need) { ok = false; break; }\n            }\n        }\n        System.out.println(ok && st.isEmpty() ? "YES" : "NO");\n    }\n}\n',
    },
  },
  {
    id: 'b-unique', title: 'Самая длинная уникальная подстрока',
    description: 'Дана строка из латинских букв. Выведи длину самой длинной подстроки без повторяющихся символов. abcabcbb → 3 (abc).',
    tests: [T('abcabcbb', '3'), T('bbbbb', '1'), T('pwwkew', '3'), T('abba', '2', true), T('dvdf', '3', true), T('z', '1', true)],
    solutions: {
      python: 's = input()\nlast = {}\nstart = best = 0\nfor i, ch in enumerate(s):\n    if ch in last and last[ch] >= start:\n        start = last[ch] + 1\n    last[ch] = i\n    best = max(best, i - start + 1)\nprint(best)\n',
      cpp: '#include <iostream>\n#include <string>\n#include <map>\nusing namespace std;\nint main() {\n    string s; getline(cin, s);\n    map<char, int> last;\n    int start = 0, best = 0;\n    for (int i = 0; i < (int)s.size(); i++) {\n        if (last.count(s[i]) && last[s[i]] >= start) start = last[s[i]] + 1;\n        last[s[i]] = i;\n        best = max(best, i - start + 1);\n    }\n    cout << best << endl;\n}\n',
      java: 'import java.util.*;\npublic class Main {\n    public static void main(String[] args) {\n        String s = new Scanner(System.in).nextLine();\n        HashMap<Character, Integer> last = new HashMap<>();\n        int start = 0, best = 0;\n        for (int i = 0; i < s.length(); i++) {\n            char c = s.charAt(i);\n            if (last.containsKey(c) && last.get(c) >= start) start = last.get(c) + 1;\n            last.put(c, i);\n            best = Math.max(best, i - start + 1);\n        }\n        System.out.println(best);\n    }\n}\n',
    },
  },
  {
    id: 'b-roman', title: 'Римский дешифратор',
    description: 'Переведи римское число в обычное: XIV → 14, MCMXCIV → 1994.',
    tests: [T('III', '3'), T('XIV', '14'), T('MCMXCIV', '1994'), T('XL', '40', true), T('MMXXVI', '2026', true)],
    solutions: {
      python: 's = input().strip()\nv = {"I": 1, "V": 5, "X": 10, "L": 50, "C": 100, "D": 500, "M": 1000}\ntotal = 0\nfor i, ch in enumerate(s):\n    if i + 1 < len(s) and v[ch] < v[s[i + 1]]:\n        total -= v[ch]\n    else:\n        total += v[ch]\nprint(total)\n',
      cpp: '#include <iostream>\n#include <string>\n#include <map>\nusing namespace std;\nint main() {\n    string s; cin >> s;\n    map<char, int> v = {{\'I\',1},{\'V\',5},{\'X\',10},{\'L\',50},{\'C\',100},{\'D\',500},{\'M\',1000}};\n    int total = 0;\n    for (size_t i = 0; i < s.size(); i++) {\n        if (i + 1 < s.size() && v[s[i]] < v[s[i + 1]]) total -= v[s[i]];\n        else total += v[s[i]];\n    }\n    cout << total << endl;\n}\n',
      java: 'import java.util.*;\npublic class Main {\n    public static void main(String[] args) {\n        String s = new Scanner(System.in).next();\n        Map<Character, Integer> v = Map.of(\'I\', 1, \'V\', 5, \'X\', 10, \'L\', 50, \'C\', 100, \'D\', 500, \'M\', 1000);\n        int total = 0;\n        for (int i = 0; i < s.length(); i++) {\n            int cur = v.get(s.charAt(i));\n            if (i + 1 < s.length() && cur < v.get(s.charAt(i + 1))) total -= cur;\n            else total += cur;\n        }\n        System.out.println(total);\n    }\n}\n',
    },
  },
  {
    id: 'b-intervals', title: 'Слияние интервалов',
    description: 'Дано n, затем n строк «a b» — отрезки [a, b]. Слей пересекающиеся (и касающиеся) отрезки и выведи результат по возрастанию, каждый отрезок в отдельной строке «a b». Вход может быть не отсортирован.',
    tests: [T('3\n1 3\n2 6\n8 10', '1 6\n8 10'), T('2\n1 4\n4 5', '1 5'), T('2\n5 6\n1 2', '1 2\n5 6'), T('3\n1 10\n2 3\n4 5', '1 10', true), T('1\n7 7', '7 7', true)],
    solutions: {
      python: 'n = int(input())\nsegs = sorted(tuple(map(int, input().split())) for _ in range(n))\nres = []\nfor a, b in segs:\n    if res and a <= res[-1][1]:\n        res[-1][1] = max(res[-1][1], b)\n    else:\n        res.append([a, b])\nfor a, b in res:\n    print(a, b)\n',
      cpp: '#include <iostream>\n#include <vector>\n#include <algorithm>\nusing namespace std;\nint main() {\n    int n; cin >> n;\n    vector<pair<int,int>> s(n);\n    for (auto& p : s) cin >> p.first >> p.second;\n    sort(s.begin(), s.end());\n    vector<pair<int,int>> res;\n    for (auto& p : s) {\n        if (!res.empty() && p.first <= res.back().second) res.back().second = max(res.back().second, p.second);\n        else res.push_back(p);\n    }\n    for (auto& p : res) cout << p.first << " " << p.second << endl;\n}\n',
      java: 'import java.util.*;\npublic class Main {\n    public static void main(String[] args) {\n        Scanner in = new Scanner(System.in);\n        int n = in.nextInt();\n        int[][] s = new int[n][2];\n        for (int i = 0; i < n; i++) { s[i][0] = in.nextInt(); s[i][1] = in.nextInt(); }\n        Arrays.sort(s, (x, y) -> x[0] != y[0] ? Integer.compare(x[0], y[0]) : Integer.compare(x[1], y[1]));\n        ArrayList<int[]> res = new ArrayList<>();\n        for (int[] p : s) {\n            if (!res.isEmpty() && p[0] <= res.get(res.size() - 1)[1]) {\n                int[] last = res.get(res.size() - 1);\n                last[1] = Math.max(last[1], p[1]);\n            } else res.add(new int[]{p[0], p[1]});\n        }\n        StringBuilder sb = new StringBuilder();\n        for (int[] p : res) sb.append(p[0]).append(" ").append(p[1]).append("\\n");\n        System.out.print(sb);\n    }\n}\n',
    },
  },
];

// ======================================================================= QUIZ
// Общие вопросы — для любого языка
const generalQuiz = [
  { id: 'q-bst', category: 'Алгоритмы', question: 'Сложность поиска в СБАЛАНСИРОВАННОМ двоичном дереве поиска в худшем случае?',
    options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'], correct: 1, explain: 'Высота сбалансированного дерева — log n, на каждом шаге отбрасываем половину.' },
  { id: 'q-binsearch', category: 'Алгоритмы', question: 'Какое условие обязательно для бинарного поиска?',
    options: ['Массив отсортирован', 'Массив без повторов', 'Длина — степень двойки', 'Только целые числа'], correct: 0, explain: 'Бинарный поиск делит отсортированный массив пополам.' },
  { id: 'q-sortcmp', category: 'Алгоритмы', question: 'Какая сложность у сортировки пузырьком?',
    options: ['O(n)', 'O(n log n)', 'O(n²)', 'O(log n)'], correct: 2, explain: 'Два вложенных цикла по n элементов.' },
  { id: 'q-https', category: 'Сети', question: 'Какой порт по умолчанию использует HTTPS?',
    options: ['80', '8080', '443', '21'], correct: 2, explain: '80 — HTTP, 443 — HTTPS, 21 — FTP.' },
  { id: 'q-singleton', category: 'Паттерны', question: 'Какой паттерн гарантирует, что у класса есть только один экземпляр?',
    options: ['Factory', 'Singleton', 'Observer', 'Strategy'], correct: 1, explain: 'Singleton («одиночка») — один экземпляр и глобальная точка доступа к нему.' },
  { id: 'q-git', category: 'Git', question: 'Какая команда создаёт новую ветку и сразу переключается на неё?',
    options: ['git branch -n feature', 'git checkout -b feature', 'git merge feature', 'git commit -b feature'], correct: 1, explain: 'git checkout -b (или git switch -c) создаёт ветку и переходит в неё.' },
  { id: 'q-404', category: 'HTTP', question: 'Какой HTTP-код означает «ресурс не найден»?',
    options: ['200', '301', '404', '500'], correct: 2, explain: '2xx — успех, 3xx — редирект, 4xx — ошибка клиента, 5xx — ошибка сервера.' },
  { id: 'q-stack', category: 'Структуры данных', question: 'По какому принципу работает стек?',
    options: ['FIFO', 'LIFO', 'Случайный доступ', 'По приоритету'], correct: 1, explain: 'LIFO — Last In, First Out: последний положенный элемент достаётся первым.' },
  { id: 'q-queue', category: 'Структуры данных', question: 'По какому принципу работает очередь?',
    options: ['FIFO', 'LIFO', 'По алфавиту', 'Случайно'], correct: 0, explain: 'FIFO — First In, First Out: кто первым пришёл, того первым обслужили.' },
  { id: 'q-sql', category: 'SQL', question: 'Какая команда удаляет таблицу целиком вместе со структурой?',
    options: ['DELETE FROM t', 'TRUNCATE t', 'DROP TABLE t', 'REMOVE t'], correct: 2, explain: 'DELETE и TRUNCATE удаляют строки, а DROP TABLE удаляет саму таблицу.' },
  { id: 'q-binary', category: 'Информатика', question: 'Чему равно двоичное число 1011 в десятичной системе?',
    options: ['9', '11', '13', '1011'], correct: 1, explain: '8 + 0 + 2 + 1 = 11.' },
  { id: 'q-compiled', category: 'Языки', question: 'Какой из языков компилируется в машинный код до запуска?',
    options: ['Python', 'C++', 'JavaScript', 'SQL'], correct: 1, explain: 'C++ компилируется в машинный код, Java — в байт-код JVM, Python интерпретируется.' },
];

// «Что выведет код?» для Python (из первой версии CodeBattle)
const pythonQuiz = [
  { id: 'q-py-floordiv', category: 'Python · операторы', question: 'Что выведет код?', code: 'print(7 // 2, 7 % 2)',
    options: ['3 1', '3.5 0', '3 1.0', '4 1'], correct: 0, explain: '// — целочисленное деление (3), % — остаток (1).' },
  { id: 'q-py-boolstr', category: 'Python · типы', question: 'Что выведет код?', code: 'print(bool("False"))',
    options: ['False', 'True', 'Ошибка', 'None'], correct: 1, explain: 'Любая непустая строка истинна — даже "False".' },
  { id: 'q-py-slice', category: 'Python · срезы', question: 'Что выведет код?', code: 's = "codebattle"\nprint(s[::-1][:4])',
    options: ['code', 'eltt', 'ttle', 'elta'], correct: 1, explain: 's[::-1] → "elttabedoc", затем [:4] — первые 4 символа.' },
  { id: 'q-py-float', category: 'Python · числа', question: 'Что выведет код?', code: 'print(0.1 + 0.2 == 0.3)',
    options: ['True', 'False', 'Ошибка', '0.3'], correct: 1, explain: '0.1 + 0.2 = 0.30000000000000004. Сравнивайте через math.isclose().' },
  { id: 'q-py-default', category: 'Python · ловушки', question: 'Что выведет код?', code: 'def f(x, lst=[]):\n    lst.append(x)\n    return lst\n\nf(1)\nprint(f(2))',
    options: ['[2]', '[1, 2]', '[]', 'Ошибка'], correct: 1, explain: 'Значение по умолчанию создаётся один раз — список «копит» значения между вызовами.' },
  { id: 'q-py-range', category: 'Python · range', question: 'Что выведет код?', code: 'print(list(range(10, 0, -3)))',
    options: ['[10, 7, 4, 1]', '[10, 7, 4, 1, -2]', '[10, 7, 4]', '[]'], correct: 0, explain: 'От 10 с шагом −3, останавливаемся ДО 0: 10, 7, 4, 1.' },
  { id: 'q-py-tuple', category: 'Python · кортежи', question: 'Что произойдёт?', code: 't = (1, 2, 3)\nt[0] = 10\nprint(t)',
    options: ['(10, 2, 3)', 'TypeError', '(1, 2, 3)', 'IndexError'], correct: 1, explain: 'Кортеж неизменяемый: присваивание по индексу вызывает TypeError.' },
];

module.exports = { debug, race, boss, generalQuiz, pythonQuiz };
