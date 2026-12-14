
// ToDoの追加・完了・削除・日付管理
// 保存先は、このブラウザ内のlocalStorageです。

const STORAGE_KEY = 'class-todo-items-v1';

const SUBJECTS = [
  '国語',
  '数学',
  '英語',
  '理科',
  '社会',
  'その他'
];

const form = document.getElementById('todo-form');
const input = document.getElementById('todo-input');
const subjectInput = document.getElementById('todo-subject');
const dateInput = document.getElementById('todo-date');
const list = document.getElementById('todo-list');
const emptyMessage = document.getElementById('empty-message');

const calendarGrid = document.getElementById('calendar-grid');
const calendarMonth = document.getElementById('calendar-month');
const prevMonthButton = document.getElementById('prev-month');
const nextMonthButton = document.getElementById('next-month');

const today = getTodayString();

let todos = loadTodos();

let currentMonth = new Date();
currentMonth.setDate(1);

dateInput.value = today;

render();

// 日付をYYYY-MM-DD形式で取得
function getTodayString() {
  const now = new Date();

  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

// 日付文字列を検証
function isValidDateString(value) {
  if (typeof value !== 'string') return false;

  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);

  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  const date = new Date(year, month - 1, day);

  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

// 日付文字列からDateを作成
function parseDate(value) {
  const [year, month, day] = value.split('-').map(Number);

  return new Date(year, month - 1, day);
}

// DateからYYYY-MM-DD形式を作成
function formatDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

// 保存データの読み込み
function loadTodos() {
  try {
    const stored = JSON.parse(
      localStorage.getItem(STORAGE_KEY) || '[]'
    );

    if (!Array.isArray(stored)) return [];

    return stored
      .filter(todo => todo && typeof todo.text === 'string')
      .map(todo => ({
        ...todo,
        id: todo.id || crypto.randomUUID(),
        subject: SUBJECTS.includes(todo.subject)
          ? todo.subject
          : 'その他',
        date: isValidDateString(todo.date)
          ? todo.date
          : today,
        completed: Boolean(todo.completed)
      }));

  } catch {
    return [];
  }
}

// ToDoの追加
form.addEventListener('submit', (event) => {
  event.preventDefault();

  const text = input.value.trim();
  const subject = subjectInput.value;
  const date = dateInput.value;

  if (!text) return;

  if (!SUBJECTS.includes(subject)) return;

  if (!isValidDateString(date)) return;

  todos.push({
    id: crypto.randomUUID(),
    text,
    subject,
    date,
    completed: false
  });

  // 登録した日付の月を表示
  currentMonth = parseDate(date);
  currentMonth.setDate(1);

  input.value = '';
  subjectInput.value = '';

  saveAndRender();

  input.focus();
});

// 日付を変更したとき
dateInput.addEventListener('change', () => {
  if (!isValidDateString(dateInput.value)) return;

  currentMonth = parseDate(dateInput.value);
  currentMonth.setDate(1);

  renderCalendar();
});

// 前の月へ
prevMonthButton.addEventListener('click', () => {
  currentMonth.setMonth(currentMonth.getMonth() - 1);

  renderCalendar();
});

// 次の月へ
nextMonthButton.addEventListener('click', () => {
  currentMonth.setMonth(currentMonth.getMonth() + 1);

  renderCalendar();
});

// データ保存と画面更新
function saveAndRender() {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(todos)
  );

  render();
}

// 全体の画面更新
function render() {
  renderTodos();
  renderCalendar();
}

// ToDo一覧の表示
function renderTodos() {
  list.replaceChildren();

  for (const subject of SUBJECTS) {

    const subjectTodos = todos.filter(todo => {
      return todo.subject === subject;
    });

    if (subjectTodos.length === 0) {
      continue;
    }

    // 教科の見出し
    const heading = document.createElement('li');

    heading.className = 'subject-heading';
    heading.textContent = subject;

    list.append(heading);

    // ToDoの表示
    for (const todo of subjectTodos) {

      const item = document.createElement('li');

      item.className =
        'todo-item' + (todo.completed ? ' completed' : '');

      // 完了チェックボックス
      const check = document.createElement('input');

      check.type = 'checkbox';
      check.checked = Boolean(todo.completed);

      check.setAttribute(
        'aria-label',
        todo.text + 'を完了にする'
      );

      check.addEventListener('change', () => {
        todo.completed = check.checked;
        saveAndRender();
      });

      // ToDoの内容
      const text = document.createElement('span');

      text.className = 'todo-text';
      text.textContent = todo.text;

      // 日付
      const dateLabel = document.createElement('span');

      dateLabel.className = 'todo-date-label';
      dateLabel.textContent = todo.date;

      // 削除ボタン
      const deleteButton = document.createElement('button');

      deleteButton.type = 'button';
      deleteButton.className = 'delete-button';
      deleteButton.textContent = '削除';

      deleteButton.setAttribute(
        'aria-label',
        todo.text + 'を削除'
      );

      deleteButton.addEventListener('click', () => {
        todos = todos.filter(
          item => item.id !== todo.id
        );

        saveAndRender();
      });

      item.append(
        check,
        text,
        dateLabel,
        deleteButton
      );

      list.append(item);
    }
  }

  emptyMessage.hidden = todos.length > 0;
}

// カレンダーの表示
function renderCalendar() {
  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();

  // 年月の表示
  calendarMonth.textContent = `${year}年${month + 1}月`;

  // 曜日見出し以外を削除
  while (calendarGrid.children.length > 7) {
    calendarGrid.removeChild(calendarGrid.lastChild);
  }

  // 月初めの曜日（月曜日を0とする）
  const firstDay = new Date(year, month, 1).getDay();
  const startOffset = (firstDay + 6) % 7;

  // 今月の日数
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  // カレンダーの行数に合わせてセル数を決定
  const totalCells = Math.ceil(
    (startOffset + daysInMonth) / 7
  ) * 7;

  for (let i = 0; i < totalCells; i++) {

    // 表示する日付
    const day = i - startOffset + 1;

    const cellDate = new Date(year, month, day);
    const dateString = formatDate(cellDate);

    const isCurrentMonth = cellDate.getMonth() === month;

    // 日付のマス目
    const cell = document.createElement('div');

    cell.className = 'calendar-day';

    if (!isCurrentMonth) {
      cell.classList.add('other-month');
    }

    if (dateString === today) {
      cell.classList.add('today');
    }

    if (dateString === dateInput.value) {
      cell.classList.add('selected');
    }

    // 日付をクリックすると入力欄に反映
    cell.addEventListener('click', () => {
      dateInput.value = dateString;

      currentMonth = new Date(
        cellDate.getFullYear(),
        cellDate.getMonth(),
        1
      );

      renderCalendar();
    });

    // 日付の数字
    const dateLabel = document.createElement('div');

    dateLabel.className = 'calendar-date';
    dateLabel.textContent = cellDate.getDate();

    cell.append(dateLabel);

    // 該当する日付のToDoを取得
    const dayTodos = todos.filter(todo => {
      return todo.date === dateString;
    });

    // ToDoをカレンダーに表示
    const maxDisplay = 3;

    dayTodos.slice(0, maxDisplay).forEach(todo => {

      const todoLabel = document.createElement('div');

      todoLabel.className = 'calendar-todo';

      if (todo.completed) {
        todoLabel.classList.add('completed');
      }

      // 教科名とToDoの全文を表示対象にする
      todoLabel.textContent =
        `${todo.subject}：${todo.text}`;

      // マウスを合わせると全文を表示
      todoLabel.title =
        `${todo.subject}：${todo.text}`;

      cell.append(todoLabel);
    });

    // 4件以上の場合は残りの件数を表示
    if (dayTodos.length > maxDisplay) {
      const moreLabel = document.createElement('div');

      moreLabel.className = 'calendar-more';

      moreLabel.textContent =
        `ほか ${dayTodos.length - maxDisplay}件`;

      cell.append(moreLabel);
    }

    calendarGrid.append(cell);
  }
}
