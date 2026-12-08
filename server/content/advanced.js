/**
 * Продвинутый уровень Академии: темы 15–20 (после 14 базовых).
 * Те же правила, что у базовых тем: теория с запускаемыми примерами → квиз → 2 задачи на скрытых тестах.
 * Открываются по порядку, после темы 14 «ООП».
 *
 * Формат совпадает с lessons-<lang>.js и practice.js, а tasks.js просто присоединяет эти темы к курсу.
 * `npm run verify` проверяет каждый пример и каждый эталон на трёх языках.
 */
const T = (input, expected, hidden) => (hidden ? { input, expected, hidden: true } : { input, expected });
const s = (str) => (str.raw ? str.raw[0] : str).replace(/^\n/, '');

// Обёртки, чтобы в примерах был виден только смысл
const C = (body, inc = '') => `#include <iostream>\n${inc}using namespace std;\n\nint main() {\n${body.replace(/^\n/, '').replace(/\s+$/, '')}\n    return 0;\n}\n`;
const J = (body, extra = '', imports = 'import java.util.*;\n\n') => `${imports}public class Main {\n${extra}    public static void main(String[] args) {\n${body.replace(/^\n/, '').replace(/\s+$/, '')}\n    }\n}\n`;

const TOPICS = [
  { id: 'sort',      n: 15, level: 'advanced', icon: 'fa-arrow-down-wide-short', title: 'Сортировка',             goal: 'Упорядочиваем данные: встроенная сортировка, свой порядок, пузырёк' },
  { id: 'matrix',    n: 16, level: 'advanced', icon: 'fa-table',                 title: 'Двумерные массивы',      goal: 'Таблицы и матрицы: строки, столбцы, обход' },
  { id: 'stack',     n: 17, level: 'advanced', icon: 'fa-layer-group',           title: 'Стек и очередь',         goal: 'LIFO и FIFO: скобки, очереди, отмена действий' },
  { id: 'binsearch', n: 18, level: 'advanced', icon: 'fa-magnifying-glass',      title: 'Бинарный поиск',         goal: 'Поиск за log n в отсортированных данных' },
  { id: 'sets',      n: 19, level: 'advanced', icon: 'fa-circle-nodes',          title: 'Множества',              goal: 'Уникальные значения, пересечение и объединение' },
  { id: 'prefix',    n: 20, level: 'advanced', icon: 'fa-chart-area',           title: 'Префиксные суммы и окно', goal: 'Быстрые суммы на отрезках и скользящее окно' },
];

// ======================================================================= уроки
const L = {
  sort: {
    sections: [
      { h: 'Встроенная сортировка',
        text: 'Почти во всех языках есть готовая сортировка, и она быстрее самописной: O(n log n).\n\n• Python: `sorted(a)` возвращает новый список, `a.sort()` сортирует на месте.\n• C++: `sort(a.begin(), a.end())`.\n• Java: `Arrays.sort(a)` или `Collections.sort(list)`.',
        code: {
          python: s`
a = [5, 2, 9, 1, 7]
print(sorted(a))
a.sort(reverse=True)
print(a)
`,
          cpp: C(`
    vector<int> a = {5, 2, 9, 1, 7};
    sort(a.begin(), a.end());
    for (int x : a) cout << x << " ";
    cout << endl;
    sort(a.rbegin(), a.rend());
    for (int x : a) cout << x << " ";
    cout << endl;`, '#include <vector>\n#include <algorithm>\n'),
          java: J(`
        int[] a = {5, 2, 9, 1, 7};
        Arrays.sort(a);
        System.out.println(Arrays.toString(a));`),
        } },
      { h: 'Свой порядок: ключ сортировки',
        text: 'Часто сортируют не по самому значению, а по признаку: по длине слова, по второй цифре, по убыванию. Для этого задают **ключ** или **компаратор**.',
        code: {
          python: s`
words = ["арбуз", "кот", "яблоко", "ёж"]
print(sorted(words, key=len))
print(sorted(words, key=lambda w: -len(w)))
`,
          cpp: C(`
    vector<string> w = {"apple", "cat", "banana", "ox"};
    sort(w.begin(), w.end(), [](const string& a, const string& b) { return a.size() < b.size(); });
    for (auto& x : w) cout << x << " ";
    cout << endl;`, '#include <vector>\n#include <string>\n#include <algorithm>\n'),
          java: J(`
        List<String> w = new ArrayList<>(List.of("apple", "cat", "banana", "ox"));
        w.sort((a, b) -> a.length() - b.length());
        System.out.println(w);`),
        } },
      { h: 'Как это работает: пузырёк',
        text: 'Самый простой алгоритм: проходим массив и меняем местами соседей, стоящих не по порядку. После каждого прохода самый большой элемент «всплывает» в конец. Это O(n²), на практике используют встроенную сортировку, но идею полезно понять.',
        code: {
          python: s`
a = [4, 3, 1, 2]
n = len(a)
for i in range(n):
    for j in range(n - 1 - i):
        if a[j] > a[j + 1]:
            a[j], a[j + 1] = a[j + 1], a[j]
    print("проход", i + 1, a)
`,
          cpp: C(`
    int a[] = {4, 3, 1, 2};
    int n = 4;
    for (int i = 0; i < n; i++) {
        for (int j = 0; j < n - 1 - i; j++)
            if (a[j] > a[j + 1]) swap(a[j], a[j + 1]);
        cout << "pass " << i + 1 << ": ";
        for (int k = 0; k < n; k++) cout << a[k] << " ";
        cout << endl;
    }`),
          java: J(`
        int[] a = {4, 3, 1, 2};
        int n = a.length;
        for (int i = 0; i < n; i++) {
            for (int j = 0; j < n - 1 - i; j++)
                if (a[j] > a[j + 1]) { int t = a[j]; a[j] = a[j + 1]; a[j + 1] = t; }
            System.out.println("pass " + (i + 1) + ": " + Arrays.toString(a));
        }`),
        } },
    ],
    quiz: [
      { q: 'Какая сложность у встроенной сортировки в большинстве языков?', options: ['O(n)', 'O(n log n)', 'O(n²)', 'O(log n)'], correct: 1, explain: 'Встроенные сортировки (Timsort, introsort, dual-pivot quicksort) работают за O(n log n).' },
      { q: 'Что делает один проход пузырьковой сортировки?', options: ['Ставит наименьший элемент в начало', 'Ставит наибольший элемент в конец', 'Сортирует половину массива', 'Удаляет повторы'], correct: 1, explain: 'Сравниваем соседей и меняем их местами, поэтому максимум «всплывает» в конец.' },
      { q: 'Нужно отсортировать слова по длине. Что задать?', options: ['Обратный порядок', 'Ключ / компаратор по длине', 'Сортировку пузырьком', 'Ничего, это порядок по умолчанию'], correct: 1, explain: 'По умолчанию строки сортируются по алфавиту. Чтобы сортировать по длине, задают ключ len или компаратор.' },
    ],
  },

  matrix: {
    sections: [
      { h: 'Таблица = массив массивов',
        text: 'Двумерный массив — это список строк, где каждая строка тоже массив. Элемент берут по двум индексам: `a[строка][столбец]`, оба с нуля.',
        code: {
          python: s`
a = [[1, 2, 3],
     [4, 5, 6]]
print(a[0][2], a[1][0])
print("строк:", len(a), "столбцов:", len(a[0]))
`,
          cpp: C(`
    int a[2][3] = {{1, 2, 3}, {4, 5, 6}};
    cout << a[0][2] << " " << a[1][0] << endl;`),
          java: J(`
        int[][] a = {{1, 2, 3}, {4, 5, 6}};
        System.out.println(a[0][2] + " " + a[1][0]);
        System.out.println("rows: " + a.length + ", cols: " + a[0].length);`),
        } },
      { h: 'Обход: цикл в цикле',
        text: 'Внешний цикл идёт по строкам, внутренний — по столбцам. Так печатают таблицу и считают суммы.',
        code: {
          python: s`
a = [[1, 2, 3], [4, 5, 6]]
for row in a:
    print(" ".join(str(x) for x in row), "| сумма", sum(row))
`,
          cpp: C(`
    int a[2][3] = {{1, 2, 3}, {4, 5, 6}};
    for (int i = 0; i < 2; i++) {
        int sum = 0;
        for (int j = 0; j < 3; j++) { cout << a[i][j] << " "; sum += a[i][j]; }
        cout << "| sum " << sum << endl;
    }`),
          java: J(`
        int[][] a = {{1, 2, 3}, {4, 5, 6}};
        for (int[] row : a) {
            int sum = 0;
            for (int x : row) { System.out.print(x + " "); sum += x; }
            System.out.println("| sum " + sum);
        }`),
        } },
      { h: 'Чтение матрицы',
        text: 'Обычно сначала вводят размеры r и c, затем r строк по c чисел.',
        input: '2 3\n1 2 3\n4 5 6',
        code: {
          python: s`
r, c = map(int, input().split())
a = [list(map(int, input().split())) for _ in range(r)]
print("последний элемент:", a[r - 1][c - 1])
`,
          cpp: C(`
    int r, c;
    cin >> r >> c;
    vector<vector<int>> a(r, vector<int>(c));
    for (int i = 0; i < r; i++)
        for (int j = 0; j < c; j++) cin >> a[i][j];
    cout << "last: " << a[r - 1][c - 1] << endl;`, '#include <vector>\n'),
          java: J(`
        Scanner in = new Scanner(System.in);
        int r = in.nextInt(), c = in.nextInt();
        int[][] a = new int[r][c];
        for (int i = 0; i < r; i++)
            for (int j = 0; j < c; j++) a[i][j] = in.nextInt();
        System.out.println("last: " + a[r - 1][c - 1]);`),
        } },
    ],
    quiz: [
      { q: 'Как обратиться к элементу во 2-й строке и 3-м столбце (счёт с 1)?', options: ['a[2][3]', 'a[1][2]', 'a[3][2]', 'a[2][1]'], correct: 1, explain: 'Индексы начинаются с нуля: строка 2 → 1, столбец 3 → 2.' },
      { q: 'Сколько раз выполнится тело внутреннего цикла при обходе матрицы 4 × 5?', options: ['9', '20', '5', '4'], correct: 1, explain: 'Для каждой из 4 строк внутренний цикл проходит 5 столбцов: 4 · 5 = 20.' },
      { q: 'Что такое транспонирование матрицы?', options: ['Сортировка строк', 'Строки становятся столбцами', 'Разворот каждой строки', 'Сумма по диагонали'], correct: 1, explain: 'При транспонировании элемент a[i][j] переходит в позицию [j][i].' },
    ],
  },

  stack: {
    sections: [
      { h: 'Стек: последним пришёл — первым ушёл',
        text: 'Стек похож на стопку тарелок: кладём сверху (push) и снимаем сверху (pop). Так работает кнопка «Отменить» и проверка скобок.',
        code: {
          python: s`
stack = []
stack.append(1)
stack.append(2)
stack.append(3)
print(stack.pop(), stack.pop())
print("осталось:", stack)
`,
          cpp: C(`
    stack<int> st;
    st.push(1); st.push(2); st.push(3);
    cout << st.top() << " "; st.pop();
    cout << st.top() << endl; st.pop();
    cout << "size: " << st.size() << endl;`, '#include <stack>\n'),
          java: J(`
        Deque<Integer> st = new ArrayDeque<>();
        st.push(1); st.push(2); st.push(3);
        System.out.println(st.pop() + " " + st.pop());
        System.out.println("left: " + st);`),
        } },
      { h: 'Очередь: первым пришёл — первым ушёл',
        text: 'Очередь как в столовой: встаём в конец, обслуживают из начала. В Python для этого есть `deque`: у списка `pop(0)` работает медленно.',
        code: {
          python: s`
from collections import deque
q = deque()
q.append("Аня")
q.append("Бек")
q.append("Вика")
print(q.popleft(), "обслужена, дальше", q[0])
`,
          cpp: C(`
    queue<string> q;
    q.push("Anna"); q.push("Bek"); q.push("Vika");
    cout << q.front() << " served, next " ; q.pop();
    cout << q.front() << endl;`, '#include <queue>\n#include <string>\n'),
          java: J(`
        Queue<String> q = new ArrayDeque<>();
        q.add("Anna"); q.add("Bek"); q.add("Vika");
        System.out.println(q.poll() + " served, next " + q.peek());`),
        } },
      { h: 'Классика: правильные скобки',
        text: 'Открывающую скобку кладём в стек. Встретив закрывающую, проверяем, что на вершине стека парная открывающая. В конце стек должен быть пуст.',
        code: {
          python: s`
s = "([]{})"
pair = {")": "(", "]": "[", "}": "{"}
st = []
ok = True
for ch in s:
    if ch in "([{":
        st.append(ch)
    elif not st or st.pop() != pair[ch]:
        ok = False
print("YES" if ok and not st else "NO")
`,
          cpp: C(`
    string s = "([]{})";
    stack<char> st;
    bool ok = true;
    for (char ch : s) {
        if (ch == '(' || ch == '[' || ch == '{') st.push(ch);
        else {
            char need = ch == ')' ? '(' : ch == ']' ? '[' : '{';
            if (st.empty() || st.top() != need) { ok = false; break; }
            st.pop();
        }
    }
    cout << (ok && st.empty() ? "YES" : "NO") << endl;`, '#include <stack>\n#include <string>\n'),
          java: J(`
        String s = "([]{})";
        Deque<Character> st = new ArrayDeque<>();
        boolean ok = true;
        for (char ch : s.toCharArray()) {
            if ("([{".indexOf(ch) >= 0) st.push(ch);
            else {
                char need = ch == ')' ? '(' : ch == ']' ? '[' : '{';
                if (st.isEmpty() || st.pop() != need) { ok = false; break; }
            }
        }
        System.out.println(ok && st.isEmpty() ? "YES" : "NO");`),
        } },
    ],
    quiz: [
      { q: 'В стек положили 1, 2, 3. Что вернёт pop()?', options: ['1', '3', '2', 'Ошибка'], correct: 1, explain: 'Стек — LIFO: снимается последний положенный элемент.' },
      { q: 'Какая структура подходит для очереди печати документов?', options: ['Стек', 'Очередь', 'Множество', 'Словарь'], correct: 1, explain: 'Документы печатаются в порядке поступления: FIFO, то есть очередь.' },
      { q: 'Строка «(]» — правильная скобочная последовательность?', options: ['Да', 'Нет', 'Да, если длина чётная', 'Зависит от языка'], correct: 1, explain: 'Закрывающая ] не парная открывающей ( на вершине стека.' },
    ],
  },

  binsearch: {
    sections: [
      { h: 'Идея: делим пополам',
        text: 'В **отсортированном** массиве смотрим на середину. Если искомое больше, отбрасываем левую половину, иначе правую. На каждом шаге остаётся вдвое меньше, поэтому для миллиона элементов хватит 20 шагов: O(log n).',
        code: {
          python: s`
a = [1, 3, 5, 7, 9, 11, 13]
x = 9
lo, hi = 0, len(a) - 1
steps = 0
while lo <= hi:
    mid = (lo + hi) // 2
    steps += 1
    if a[mid] == x:
        break
    if a[mid] < x:
        lo = mid + 1
    else:
        hi = mid - 1
print("нашли на позиции", mid, "за", steps, "шага")
`,
          cpp: C(`
    int a[] = {1, 3, 5, 7, 9, 11, 13};
    int x = 9, lo = 0, hi = 6, mid = -1, steps = 0;
    while (lo <= hi) {
        mid = (lo + hi) / 2; steps++;
        if (a[mid] == x) break;
        if (a[mid] < x) lo = mid + 1; else hi = mid - 1;
    }
    cout << "found at " << mid << " in " << steps << " steps" << endl;`),
          java: J(`
        int[] a = {1, 3, 5, 7, 9, 11, 13};
        int x = 9, lo = 0, hi = a.length - 1, mid = -1, steps = 0;
        while (lo <= hi) {
            mid = (lo + hi) / 2; steps++;
            if (a[mid] == x) break;
            if (a[mid] < x) lo = mid + 1; else hi = mid - 1;
        }
        System.out.println("found at " + mid + " in " + steps + " steps");`),
        } },
      { h: 'Готовые функции',
        text: 'Python: модуль `bisect`. C++: `lower_bound`. Java: `Arrays.binarySearch`. Они возвращают позицию, куда можно вставить элемент, или его индекс.',
        code: {
          python: s`
from bisect import bisect_left
a = [2, 4, 4, 8, 10]
print(bisect_left(a, 4))
print(bisect_left(a, 5))
`,
          cpp: C(`
    vector<int> a = {2, 4, 4, 8, 10};
    cout << lower_bound(a.begin(), a.end(), 4) - a.begin() << endl;
    cout << lower_bound(a.begin(), a.end(), 5) - a.begin() << endl;`, '#include <vector>\n#include <algorithm>\n'),
          java: J(`
        int[] a = {2, 4, 6, 8, 10};
        System.out.println(Arrays.binarySearch(a, 8));
        System.out.println(Arrays.binarySearch(a, 5));`),
        } },
      { h: 'Поиск по ответу',
        text: 'Бинарный поиск работает не только по массиву. Если условие «ответ ≤ m?» монотонно, можно искать сам ответ. Например, целую часть корня: ищем наибольшее m, для которого m·m ≤ n.',
        input: '50',
        code: {
          python: s`
n = int(input())
lo, hi = 0, n
while lo < hi:
    mid = (lo + hi + 1) // 2
    if mid * mid <= n:
        lo = mid
    else:
        hi = mid - 1
print(lo)
`,
          cpp: C(`
    long long n;
    cin >> n;
    long long lo = 0, hi = n;
    while (lo < hi) {
        long long mid = (lo + hi + 1) / 2;
        if (mid <= n / mid) lo = mid; else hi = mid - 1;
    }
    cout << lo << endl;`),
          java: J(`
        long n = new Scanner(System.in).nextLong();
        long lo = 0, hi = n;
        while (lo < hi) {
            long mid = (lo + hi + 1) / 2;
            if (mid <= n / mid) lo = mid; else hi = mid - 1;
        }
        System.out.println(lo);`),
        } },
    ],
    quiz: [
      { q: 'Главное условие для бинарного поиска по массиву:', options: ['Массив не пуст', 'Массив отсортирован', 'В массиве нет повторов', 'Длина — степень двойки'], correct: 1, explain: 'Отбрасывать половину можно, только если массив упорядочен.' },
      { q: 'Сколько шагов примерно нужно, чтобы найти элемент среди 1 000 000?', options: ['1 000 000', '1000', 'около 20', '2'], correct: 2, explain: '2²⁰ ≈ 1 000 000, поэтому хватит около 20 делений пополам.' },
      { q: 'a[mid] < x. Куда сдвигаем границы?', options: ['hi = mid − 1', 'lo = mid + 1', 'lo = 0', 'Останавливаемся'], correct: 1, explain: 'Искомое правее середины, поэтому левую часть вместе с mid отбрасываем.' },
    ],
  },

  sets: {
    sections: [
      { h: 'Множество хранит только уникальные значения',
        text: 'Множество (set) автоматически убирает повторы и быстро проверяет «есть ли элемент?».',
        code: {
          python: s`
nums = [3, 1, 3, 2, 1]
s = set(nums)
print(len(s), sorted(s))
print(2 in s, 5 in s)
`,
          cpp: C(`
    vector<int> nums = {3, 1, 3, 2, 1};
    set<int> s(nums.begin(), nums.end());
    cout << s.size() << ": ";
    for (int x : s) cout << x << " ";
    cout << endl << s.count(2) << " " << s.count(5) << endl;`, '#include <set>\n#include <vector>\n'),
          java: J(`
        TreeSet<Integer> s = new TreeSet<>(List.of(3, 1, 3, 2, 1).stream().toList());
        System.out.println(s.size() + " " + s);
        System.out.println(s.contains(2) + " " + s.contains(5));`),
        } },
      { h: 'Пересечение и объединение',
        text: 'Пересечение — общие элементы, объединение — все элементы без повторов, разность — элементы первого множества, которых нет во втором.',
        code: {
          python: s`
a = {1, 2, 3, 4}
b = {3, 4, 5}
print(sorted(a & b), sorted(a | b), sorted(a - b))
`,
          cpp: C(`
    set<int> a = {1, 2, 3, 4}, b = {3, 4, 5};
    for (int x : a) if (b.count(x)) cout << x << " ";
    cout << endl;`, '#include <set>\n'),
          java: J(`
        Set<Integer> a = new TreeSet<>(List.of(1, 2, 3, 4));
        Set<Integer> b = new TreeSet<>(List.of(3, 4, 5));
        Set<Integer> both = new TreeSet<>(a);
        both.retainAll(b);
        System.out.println(both);`),
        } },
      { h: 'Зачем это нужно',
        text: 'Проверка «видели ли мы уже это значение?» во множестве идёт мгновенно, а в списке приходится просматривать все элементы. Так ищут повторы, считают разных посетителей и т. п.',
        input: '5 1 5 3 1',
        code: {
          python: s`
seen = set()
for x in input().split():
    if x in seen:
        print("повтор:", x)
    seen.add(x)
`,
          cpp: C(`
    set<int> seen;
    int x;
    while (cin >> x) {
        if (seen.count(x)) cout << "repeat: " << x << endl;
        seen.insert(x);
    }`, '#include <set>\n'),
          java: J(`
        Scanner in = new Scanner(System.in);
        Set<Integer> seen = new HashSet<>();
        while (in.hasNextInt()) {
            int x = in.nextInt();
            if (!seen.add(x)) System.out.println("repeat: " + x);
        }`),
        } },
    ],
    quiz: [
      { q: 'Сколько элементов в множестве из списка [1, 1, 2, 2, 2, 3]?', options: ['6', '3', '2', '1'], correct: 1, explain: 'Множество хранит уникальные значения: 1, 2, 3.' },
      { q: 'Как называется операция «элементы, которые есть в обоих множествах»?', options: ['Объединение', 'Пересечение', 'Разность', 'Сортировка'], correct: 1, explain: 'Пересечение: в Python a & b, в Java retainAll.' },
      { q: 'Почему для проверки «видели ли уже?» берут множество, а не список?', options: ['Множество занимает меньше памяти', 'Проверка во множестве быстрая, а в списке — перебор', 'Список не умеет хранить числа', 'Так короче писать'], correct: 1, explain: 'Поиск в хеш-множестве в среднем O(1), а в списке O(n).' },
    ],
  },

  prefix: {
    sections: [
      { h: 'Префиксные суммы',
        text: 'Заранее считаем `p[i]` — сумму первых i элементов. Тогда сумма на отрезке [l, r] равна `p[r] − p[l−1]` и считается за одно действие, без цикла.',
        code: {
          python: s`
a = [3, 1, 4, 1, 5, 9]
p = [0]
for x in a:
    p.append(p[-1] + x)
print(p)
print("сумма элементов 2..4:", p[4] - p[1])
`,
          cpp: C(`
    int a[] = {3, 1, 4, 1, 5, 9};
    long long p[7] = {0};
    for (int i = 0; i < 6; i++) p[i + 1] = p[i] + a[i];
    cout << "sum 2..4: " << p[4] - p[1] << endl;`),
          java: J(`
        int[] a = {3, 1, 4, 1, 5, 9};
        long[] p = new long[a.length + 1];
        for (int i = 0; i < a.length; i++) p[i + 1] = p[i] + a[i];
        System.out.println(Arrays.toString(p));
        System.out.println("sum 2..4: " + (p[4] - p[1]));`),
        } },
      { h: 'Скользящее окно',
        text: 'Нужна сумма каждых k подряд идущих элементов? Не пересчитываем всё заново: при сдвиге окна прибавляем новый элемент и вычитаем ушедший.',
        code: {
          python: s`
a = [2, 5, 1, 8, 3]
k = 2
window = sum(a[:k])
best = window
for i in range(k, len(a)):
    window += a[i] - a[i - k]
    best = max(best, window)
print("лучшая сумма из", k, "подряд:", best)
`,
          cpp: C(`
    int a[] = {2, 5, 1, 8, 3};
    int n = 5, k = 2;
    int window = a[0] + a[1], best = window;
    for (int i = k; i < n; i++) { window += a[i] - a[i - k]; best = max(best, window); }
    cout << "best: " << best << endl;`, '#include <algorithm>\n'),
          java: J(`
        int[] a = {2, 5, 1, 8, 3};
        int k = 2, window = a[0] + a[1], best = window;
        for (int i = k; i < a.length; i++) { window += a[i] - a[i - k]; best = Math.max(best, window); }
        System.out.println("best: " + best);`),
        } },
      { h: 'Почему это быстро',
        text: 'Для массива из 100 000 чисел и 100 000 запросов наивный способ делает до 10¹⁰ сложений, а префиксные суммы — 200 000. Подготовка за O(n) окупается сразу.',
        input: '5\n1 2 3 4 5',
        code: {
          python: s`
n = int(input())
a = list(map(int, input().split()))
p = [0] * (n + 1)
for i in range(n):
    p[i + 1] = p[i] + a[i]
print("всего:", p[n], "без первого:", p[n] - p[1])
`,
          cpp: C(`
    int n;
    cin >> n;
    vector<long long> p(n + 1, 0);
    for (int i = 0; i < n; i++) { long long x; cin >> x; p[i + 1] = p[i] + x; }
    cout << "total: " << p[n] << ", without first: " << p[n] - p[1] << endl;`, '#include <vector>\n'),
          java: J(`
        Scanner in = new Scanner(System.in);
        int n = in.nextInt();
        long[] p = new long[n + 1];
        for (int i = 0; i < n; i++) p[i + 1] = p[i] + in.nextInt();
        System.out.println("total: " + p[n] + ", without first: " + (p[n] - p[1]));`),
        } },
    ],
    quiz: [
      { q: 'p — префиксные суммы (p[0] = 0). Чему равна сумма элементов с l по r (с 1)?', options: ['p[r] + p[l]', 'p[r] − p[l−1]', 'p[r] − p[l]', 'p[l] − p[r]'], correct: 1, explain: 'p[r] — сумма первых r элементов, вычитаем первые l−1.' },
      { q: 'Что происходит при сдвиге скользящего окна на 1?', options: ['Сумму считаем заново', 'Прибавляем новый элемент и вычитаем ушедший', 'Сортируем окно', 'Удваиваем сумму'], correct: 1, explain: 'Так каждый сдвиг стоит O(1).' },
      { q: 'Какая сложность ответа на один запрос суммы после подготовки?', options: ['O(n)', 'O(1)', 'O(n²)', 'O(log n)'], correct: 1, explain: 'Одно вычитание: O(1).' },
    ],
  },
};

// ======================================================================= задачи (по 2 на тему)
const PRACTICE = {
  sort: [
    { id: 'p-sortnums', title: 'Расставь по порядку', xp: 60,
      description: 'В первой строке n, во второй — n целых чисел. Выведи их по возрастанию через пробел.',
      tests: [T('5\n3 1 4 1 5', '1 1 3 4 5'), T('1\n7', '7'), T('4\n-2 10 0 -5', '-5 -2 0 10', true), T('6\n9 8 7 6 5 4', '4 5 6 7 8 9', true)],
      hints: ['Прочитай все числа в массив.', 'Используй встроенную сортировку, а потом выведи элементы через пробел.'],
      solutions: {
        python: 'n = int(input())\na = sorted(map(int, input().split()))\nprint(" ".join(map(str, a)))\n',
        cpp: '#include <iostream>\n#include <vector>\n#include <algorithm>\nusing namespace std;\n\nint main() {\n    int n;\n    cin >> n;\n    vector<int> a(n);\n    for (int& x : a) cin >> x;\n    sort(a.begin(), a.end());\n    for (int i = 0; i < n; i++) cout << a[i] << (i + 1 < n ? " " : "\\n");\n    return 0;\n}\n',
        java: 'import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner in = new Scanner(System.in);\n        int n = in.nextInt();\n        int[] a = new int[n];\n        for (int i = 0; i < n; i++) a[i] = in.nextInt();\n        Arrays.sort(a);\n        StringBuilder sb = new StringBuilder();\n        for (int i = 0; i < n; i++) sb.append(a[i]).append(i + 1 < n ? " " : "");\n        System.out.println(sb);\n    }\n}\n',
      } },
    { id: 'p-top3', title: 'Тройка лидеров', xp: 60,
      description: 'В первой строке n (n ≥ 3), во второй — n баллов. Выведи три самых больших балла по убыванию через пробел.',
      tests: [T('5\n70 95 80 60 99', '99 95 80'), T('3\n1 2 3', '3 2 1'), T('6\n50 50 40 90 50 10', '90 50 50', true), T('4\n-1 -5 -3 -2', '-1 -2 -3', true)],
      hints: ['Отсортируй по убыванию.', 'Возьми первые три элемента.'],
      solutions: {
        python: 'n = int(input())\na = sorted(map(int, input().split()), reverse=True)\nprint(a[0], a[1], a[2])\n',
        cpp: '#include <iostream>\n#include <vector>\n#include <algorithm>\nusing namespace std;\n\nint main() {\n    int n;\n    cin >> n;\n    vector<int> a(n);\n    for (int& x : a) cin >> x;\n    sort(a.rbegin(), a.rend());\n    cout << a[0] << " " << a[1] << " " << a[2] << endl;\n    return 0;\n}\n',
        java: 'import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner in = new Scanner(System.in);\n        int n = in.nextInt();\n        int[] a = new int[n];\n        for (int i = 0; i < n; i++) a[i] = in.nextInt();\n        Arrays.sort(a);\n        System.out.println(a[n - 1] + " " + a[n - 2] + " " + a[n - 3]);\n    }\n}\n',
      } },
  ],
  matrix: [
    { id: 'p-rowsums', title: 'Суммы по строкам', xp: 60,
      description: 'Даны r и c, затем матрица r × c. Для каждой строки выведи сумму её элементов (по одной в строке).',
      tests: [T('2 3\n1 2 3\n4 5 6', '6\n15'), T('1 1\n-7', '-7'), T('3 2\n1 1\n0 0\n5 -5', '2\n0\n0', true)],
      hints: ['Внешний цикл по строкам.', 'Перед каждой строкой обнуляй сумму.'],
      solutions: {
        python: 'r, c = map(int, input().split())\nfor _ in range(r):\n    print(sum(map(int, input().split())))\n',
        cpp: '#include <iostream>\nusing namespace std;\n\nint main() {\n    int r, c;\n    cin >> r >> c;\n    for (int i = 0; i < r; i++) {\n        long long s = 0;\n        for (int j = 0; j < c; j++) { long long x; cin >> x; s += x; }\n        cout << s << endl;\n    }\n    return 0;\n}\n',
        java: 'import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner in = new Scanner(System.in);\n        int r = in.nextInt(), c = in.nextInt();\n        for (int i = 0; i < r; i++) {\n            long s = 0;\n            for (int j = 0; j < c; j++) s += in.nextInt();\n            System.out.println(s);\n        }\n    }\n}\n',
      } },
    { id: 'p-transpose', title: 'Поверни таблицу', xp: 65,
      description: 'Даны r и c, затем матрица r × c. Выведи транспонированную матрицу: c строк по r чисел через пробел.',
      tests: [T('2 3\n1 2 3\n4 5 6', '1 4\n2 5\n3 6'), T('1 2\n7 8', '7\n8'), T('3 1\n1\n2\n3', '1 2 3', true)],
      hints: ['Сначала прочитай всю матрицу.', 'Выводи a[i][j], где внешний цикл по j, а внутренний по i.'],
      solutions: {
        python: 'r, c = map(int, input().split())\na = [input().split() for _ in range(r)]\nfor j in range(c):\n    print(" ".join(a[i][j] for i in range(r)))\n',
        cpp: '#include <iostream>\n#include <vector>\nusing namespace std;\n\nint main() {\n    int r, c;\n    cin >> r >> c;\n    vector<vector<int>> a(r, vector<int>(c));\n    for (auto& row : a) for (int& x : row) cin >> x;\n    for (int j = 0; j < c; j++) {\n        for (int i = 0; i < r; i++) cout << a[i][j] << (i + 1 < r ? " " : "");\n        cout << endl;\n    }\n    return 0;\n}\n',
        java: 'import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner in = new Scanner(System.in);\n        int r = in.nextInt(), c = in.nextInt();\n        int[][] a = new int[r][c];\n        for (int i = 0; i < r; i++) for (int j = 0; j < c; j++) a[i][j] = in.nextInt();\n        for (int j = 0; j < c; j++) {\n            StringBuilder sb = new StringBuilder();\n            for (int i = 0; i < r; i++) sb.append(a[i][j]).append(i + 1 < r ? " " : "");\n            System.out.println(sb);\n        }\n    }\n}\n',
      } },
  ],
  stack: [
    { id: 'p-brackets', title: 'Правильные скобки', xp: 70,
      description: 'Дана строка из скобок ()[]{}. Выведи YES, если скобки расставлены правильно, иначе NO.',
      tests: [T('([]{})', 'YES'), T('(]', 'NO'), T('((', 'NO', true), T('{[()()]}', 'YES', true), T('())(', 'NO', true)],
      hints: ['Открывающие скобки клади в стек.', 'Для закрывающей проверь вершину стека. В конце стек должен быть пуст.'],
      solutions: {
        python: 's = input().strip()\npair = {")": "(", "]": "[", "}": "{"}\nst = []\nok = True\nfor ch in s:\n    if ch in "([{":\n        st.append(ch)\n    elif not st or st.pop() != pair[ch]:\n        ok = False\n        break\nprint("YES" if ok and not st else "NO")\n',
        cpp: '#include <iostream>\n#include <stack>\n#include <string>\nusing namespace std;\n\nint main() {\n    string s;\n    cin >> s;\n    stack<char> st;\n    bool ok = true;\n    for (char ch : s) {\n        if (ch == \'(\' || ch == \'[\' || ch == \'{\') st.push(ch);\n        else {\n            char need = ch == \')\' ? \'(\' : ch == \']\' ? \'[\' : \'{\';\n            if (st.empty() || st.top() != need) { ok = false; break; }\n            st.pop();\n        }\n    }\n    cout << (ok && st.empty() ? "YES" : "NO") << endl;\n    return 0;\n}\n',
        java: 'import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        String s = new Scanner(System.in).next();\n        Deque<Character> st = new ArrayDeque<>();\n        boolean ok = true;\n        for (char ch : s.toCharArray()) {\n            if ("([{".indexOf(ch) >= 0) st.push(ch);\n            else {\n                char need = ch == \')\' ? \'(\' : ch == \']\' ? \'[\' : \'{\';\n                if (st.isEmpty() || st.pop() != need) { ok = false; break; }\n            }\n        }\n        System.out.println(ok && st.isEmpty() ? "YES" : "NO");\n    }\n}\n',
      } },
    { id: 'p-canteen', title: 'Очередь в столовую', xp: 70,
      description: 'Первая строка — число команд n. Далее команды: «push имя» (встать в очередь) или «pop» (обслужить первого). На каждый pop выведи имя обслуженного или EMPTY, если очередь пуста.',
      tests: [T('4\npush Aru\npush Dan\npop\npop', 'Aru\nDan'), T('2\npop\npush X', 'EMPTY'), T('5\npush A\npop\npop\npush B\npop', 'A\nEMPTY\nB', true)],
      hints: ['Нужна очередь (FIFO), а не стек.', 'Перед pop проверь, что очередь не пуста.'],
      solutions: {
        python: 'from collections import deque\nq = deque()\nfor _ in range(int(input())):\n    cmd = input().split()\n    if cmd[0] == "push":\n        q.append(cmd[1])\n    else:\n        print(q.popleft() if q else "EMPTY")\n',
        cpp: '#include <iostream>\n#include <queue>\n#include <string>\nusing namespace std;\n\nint main() {\n    int n;\n    cin >> n;\n    queue<string> q;\n    while (n--) {\n        string cmd;\n        cin >> cmd;\n        if (cmd == "push") { string name; cin >> name; q.push(name); }\n        else if (q.empty()) cout << "EMPTY" << endl;\n        else { cout << q.front() << endl; q.pop(); }\n    }\n    return 0;\n}\n',
        java: 'import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner in = new Scanner(System.in);\n        int n = in.nextInt();\n        Queue<String> q = new ArrayDeque<>();\n        for (int i = 0; i < n; i++) {\n            String cmd = in.next();\n            if (cmd.equals("push")) q.add(in.next());\n            else System.out.println(q.isEmpty() ? "EMPTY" : q.poll());\n        }\n    }\n}\n',
      } },
  ],
  binsearch: [
    { id: 'p-findpos', title: 'Найди номер', xp: 75,
      description: 'Первая строка — n, вторая — n чисел по возрастанию (без повторов), третья — q, далее q чисел-запросов. Для каждого запроса выведи его индекс (с 0) или -1, если числа нет.',
      tests: [T('5\n1 3 5 7 9\n3\n7\n1\n4', '3\n0\n-1'), T('1\n10\n2\n10\n11', '0\n-1'), T('6\n-5 -2 0 4 8 15\n4\n15\n-5\n3\n0', '5\n0\n-1\n2', true)],
      hints: ['Массив уже отсортирован — используй бинарный поиск.', 'Если a[mid] < x, двигай левую границу: lo = mid + 1.'],
      solutions: {
        python: 'n = int(input())\na = list(map(int, input().split()))\nfor _ in range(int(input())):\n    x = int(input())\n    lo, hi, ans = 0, n - 1, -1\n    while lo <= hi:\n        mid = (lo + hi) // 2\n        if a[mid] == x:\n            ans = mid\n            break\n        if a[mid] < x:\n            lo = mid + 1\n        else:\n            hi = mid - 1\n    print(ans)\n',
        cpp: '#include <iostream>\n#include <vector>\nusing namespace std;\n\nint main() {\n    int n;\n    cin >> n;\n    vector<int> a(n);\n    for (int& x : a) cin >> x;\n    int q;\n    cin >> q;\n    while (q--) {\n        int x;\n        cin >> x;\n        int lo = 0, hi = n - 1, ans = -1;\n        while (lo <= hi) {\n            int mid = (lo + hi) / 2;\n            if (a[mid] == x) { ans = mid; break; }\n            if (a[mid] < x) lo = mid + 1; else hi = mid - 1;\n        }\n        cout << ans << endl;\n    }\n    return 0;\n}\n',
        java: 'import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner in = new Scanner(System.in);\n        int n = in.nextInt();\n        int[] a = new int[n];\n        for (int i = 0; i < n; i++) a[i] = in.nextInt();\n        int q = in.nextInt();\n        for (int k = 0; k < q; k++) {\n            int x = in.nextInt();\n            int lo = 0, hi = n - 1, ans = -1;\n            while (lo <= hi) {\n                int mid = (lo + hi) / 2;\n                if (a[mid] == x) { ans = mid; break; }\n                if (a[mid] < x) lo = mid + 1; else hi = mid - 1;\n            }\n            System.out.println(ans);\n        }\n    }\n}\n',
      } },
    { id: 'p-isqrt', title: 'Целый корень', xp: 75,
      description: 'Дано целое n (0 ≤ n ≤ 10^12). Выведи наибольшее целое m, такое что m·m ≤ n.',
      tests: [T('50', '7'), T('49', '7'), T('0', '0', true), T('1000000000000', '1000000', true), T('999999999999', '999999', true)],
      hints: ['Ищи ответ бинарным поиском в диапазоне [0, n].', 'Числа большие: в C++ и Java бери long long / long. Проверку делай как mid <= n / mid, чтобы не переполнить.'],
      solutions: {
        python: 'n = int(input())\nlo, hi = 0, n\nwhile lo < hi:\n    mid = (lo + hi + 1) // 2\n    if mid * mid <= n:\n        lo = mid\n    else:\n        hi = mid - 1\nprint(lo)\n',
        cpp: '#include <iostream>\nusing namespace std;\n\nint main() {\n    long long n;\n    cin >> n;\n    long long lo = 0, hi = n;\n    while (lo < hi) {\n        long long mid = (lo + hi + 1) / 2;\n        if (mid <= n / mid) lo = mid; else hi = mid - 1;\n    }\n    cout << lo << endl;\n    return 0;\n}\n',
        java: 'import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        long n = new Scanner(System.in).nextLong();\n        long lo = 0, hi = n;\n        while (lo < hi) {\n            long mid = (lo + hi + 1) / 2;\n            if (mid <= n / mid) lo = mid; else hi = mid - 1;\n        }\n        System.out.println(lo);\n    }\n}\n',
      } },
  ],
  sets: [
    { id: 'p-distinct', title: 'Сколько разных', xp: 70,
      description: 'Первая строка — n, вторая — n целых чисел. Выведи, сколько среди них различных.',
      tests: [T('5\n1 2 2 3 3', '3'), T('1\n42', '1'), T('6\n-1 -1 -1 -1 -1 -1', '1', true), T('4\n4 3 2 1', '4', true)],
      hints: ['Сложи все числа во множество.', 'Ответ — размер множества.'],
      solutions: {
        python: 'n = int(input())\nprint(len(set(input().split())))\n',
        cpp: '#include <iostream>\n#include <set>\nusing namespace std;\n\nint main() {\n    int n;\n    cin >> n;\n    set<int> s;\n    for (int i = 0; i < n; i++) { int x; cin >> x; s.insert(x); }\n    cout << s.size() << endl;\n    return 0;\n}\n',
        java: 'import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner in = new Scanner(System.in);\n        int n = in.nextInt();\n        Set<Integer> s = new HashSet<>();\n        for (int i = 0; i < n; i++) s.add(in.nextInt());\n        System.out.println(s.size());\n    }\n}\n',
      } },
    { id: 'p-common', title: 'Общие числа', xp: 75,
      description: 'Даны две строки с целыми числами. Выведи числа, которые встречаются в обеих строках, по возрастанию через пробел без повторов. Если общих нет, выведи NONE.',
      tests: [T('1 2 3 4\n3 4 5', '3 4'), T('1 2\n3 4', 'NONE'), T('5 5 1\n5 1 1 7', '1 5', true), T('-3 0 9\n9 -3 2', '-3 9', true)],
      hints: ['Сделай из каждой строки множество.', 'Возьми пересечение и отсортируй.'],
      solutions: {
        python: 'a = set(map(int, input().split()))\nb = set(map(int, input().split()))\nc = sorted(a & b)\nprint(" ".join(map(str, c)) if c else "NONE")\n',
        cpp: '#include <iostream>\n#include <set>\n#include <sstream>\n#include <string>\nusing namespace std;\n\nset<int> readLine() {\n    string line;\n    getline(cin, line);\n    stringstream ss(line);\n    set<int> s;\n    int x;\n    while (ss >> x) s.insert(x);\n    return s;\n}\n\nint main() {\n    set<int> a = readLine(), b = readLine();\n    string out;\n    for (int x : a) if (b.count(x)) out += (out.empty() ? "" : " ") + to_string(x);\n    cout << (out.empty() ? "NONE" : out) << endl;\n    return 0;\n}\n',
        java: 'import java.util.*;\n\npublic class Main {\n    static TreeSet<Integer> read(String line) {\n        TreeSet<Integer> s = new TreeSet<>();\n        for (String t : line.trim().split("\\\\s+")) if (!t.isEmpty()) s.add(Integer.parseInt(t));\n        return s;\n    }\n\n    public static void main(String[] args) {\n        Scanner in = new Scanner(System.in);\n        TreeSet<Integer> a = read(in.nextLine()), b = read(in.nextLine());\n        a.retainAll(b);\n        StringBuilder sb = new StringBuilder();\n        for (int x : a) sb.append(sb.length() > 0 ? " " : "").append(x);\n        System.out.println(a.isEmpty() ? "NONE" : sb.toString());\n    }\n}\n',
      } },
  ],
  prefix: [
    { id: 'p-rangesum', title: 'Сумма на отрезке', xp: 80,
      description: 'Первая строка — n, вторая — n чисел, третья — q, далее q строк «l r» (с 1). Для каждого запроса выведи сумму элементов с l по r включительно.',
      tests: [T('5\n1 2 3 4 5\n3\n1 5\n2 3\n4 4', '15\n5\n4'), T('1\n-7\n1\n1 1', '-7'), T('4\n10 -10 10 -10\n2\n1 4\n2 3', '0\n0', true)],
      hints: ['Посчитай префиксные суммы: p[i] = p[i−1] + a[i].', 'Ответ на запрос: p[r] − p[l−1].'],
      solutions: {
        python: 'n = int(input())\na = list(map(int, input().split()))\np = [0]\nfor x in a:\n    p.append(p[-1] + x)\nfor _ in range(int(input())):\n    l, r = map(int, input().split())\n    print(p[r] - p[l - 1])\n',
        cpp: '#include <iostream>\n#include <vector>\nusing namespace std;\n\nint main() {\n    int n;\n    cin >> n;\n    vector<long long> p(n + 1, 0);\n    for (int i = 1; i <= n; i++) { long long x; cin >> x; p[i] = p[i - 1] + x; }\n    int q;\n    cin >> q;\n    while (q--) {\n        int l, r;\n        cin >> l >> r;\n        cout << p[r] - p[l - 1] << endl;\n    }\n    return 0;\n}\n',
        java: 'import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner in = new Scanner(System.in);\n        int n = in.nextInt();\n        long[] p = new long[n + 1];\n        for (int i = 1; i <= n; i++) p[i] = p[i - 1] + in.nextInt();\n        int q = in.nextInt();\n        for (int k = 0; k < q; k++) {\n            int l = in.nextInt(), r = in.nextInt();\n            System.out.println(p[r] - p[l - 1]);\n        }\n    }\n}\n',
      } },
    { id: 'p-bestweek', title: 'Лучшая неделя', xp: 80,
      description: 'Первая строка — n и k (k ≤ n), вторая — n чисел: сколько задач решено в каждый день. Выведи наибольшее число задач за k дней подряд.',
      tests: [T('7 3\n1 4 2 0 5 6 1', '12'), T('3 3\n1 1 1', '3'), T('5 1\n-1 -3 -2 -5 -4', '-1', true), T('6 2\n5 5 0 0 9 1', '10', true)],
      hints: ['Посчитай сумму первых k дней.', 'Сдвигай окно: прибавь новый день, вычти ушедший, запоминай максимум.'],
      solutions: {
        python: 'n, k = map(int, input().split())\na = list(map(int, input().split()))\nw = sum(a[:k])\nbest = w\nfor i in range(k, n):\n    w += a[i] - a[i - k]\n    best = max(best, w)\nprint(best)\n',
        cpp: '#include <iostream>\n#include <vector>\n#include <algorithm>\nusing namespace std;\n\nint main() {\n    int n, k;\n    cin >> n >> k;\n    vector<long long> a(n);\n    for (auto& x : a) cin >> x;\n    long long w = 0;\n    for (int i = 0; i < k; i++) w += a[i];\n    long long best = w;\n    for (int i = k; i < n; i++) { w += a[i] - a[i - k]; best = max(best, w); }\n    cout << best << endl;\n    return 0;\n}\n',
        java: 'import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner in = new Scanner(System.in);\n        int n = in.nextInt(), k = in.nextInt();\n        long[] a = new long[n];\n        for (int i = 0; i < n; i++) a[i] = in.nextInt();\n        long w = 0;\n        for (int i = 0; i < k; i++) w += a[i];\n        long best = w;\n        for (int i = k; i < n; i++) { w += a[i] - a[i - k]; best = Math.max(best, w); }\n        System.out.println(best);\n    }\n}\n',
      } },
  ],
};

/** Уроки в формате lessons-<lang>.js: { topicId: { sections: [{h, text, code, input}], quiz } } */
function lessonsFor(lang) {
  const out = {};
  for (const [id, les] of Object.entries(L)) {
    out[id] = {
      sections: les.sections.map((x) => ({ h: x.h, text: x.text, code: x.code[lang], ...(x.input ? { input: x.input } : {}) })),
      quiz: les.quiz,
    };
  }
  return out;
}

module.exports = { TOPICS, PRACTICE, lessonsFor };
