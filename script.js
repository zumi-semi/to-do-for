
// =================================
// Schedule Manager
// 予定の追加・完了・削除・表示・保存
// 保存先：ブラウザ内のlocalStorage
// =================================

const STORAGE_KEY = 'class-todo-items-v1';

const CATEGORIES = ['学校', 'プライベート'];
const TYPES = ['課題', '予定'];

const form = document.getElementById('todo-form');
const input = document.getElementById('todo-input');
const typeInput = document.getElementById('todo-type');
const categoryInput = document.getElementById('todo-category');
const detailInput = document.getElementById('todo-detail');
const dateInput = document.getElementById('todo-date');
const timeInput = document.getElementById('todo-time');

const list = document.getElementById('todo-list');
const emptyMessage = document.getElementById('empty-message');

const calendarGrid = document.getElementById('calendar-grid');
const calendarMonth = document.getElementById('calendar-month');
const prevMonthButton = document.getElementById('prev-month');
const nextMonthButton = document.getElementById('next-month');

const dailyViewButton = document.getElementById('daily-view');
const weeklyViewButton = document.getElementById('weekly-view');
const listPeriod = document.getElementById('list-period');

const progressPercent = document.getElementById('progress-percent');
const progressFill = document.getElementById('progress-fill');
const progressCaption = document.getElementById('progress-caption');
const progressBar = document.getElementById('progress-bar');

const today = getTodayString();

let todos = loadTodos();

let currentMonth = new Date();
currentMonth.setDate(1);

// daily または weekly
let currentView = 'daily';

dateInput.value = today;

render();

// =================================
// 日付関連
// =================================

// 今日の日付をYYYY-MM-DD形式で取得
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

// 時間を検証（未入力は許可）
function isValidTime(value) {
  if (value === '') return true;

  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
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

// 日付を日本語表示にする
function formatJapaneseDate(value) {
  const date = parseDate(value);

  const weekdays = [
    '日', '月', '火', '水', '木', '金', '土'
  ];

  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日（${weekdays[date.getDay()]}）`;
}

// 選択日を含む週の月曜日を取得
function getWeekStart(value) {
  const date = parseDate(value);

  const day = date.getDay();
  const offset = day === 0 ? -6 : 1 - day;

  date.setDate(date.getDate() + offset);

  return date;
}

// =================================
// データの読み込み
// =================================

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

        // 旧データは学校の課題として引き継ぐ
        category: CATEGORIES.includes(todo.category)
          ? todo.category
          : '学校',

        type: TYPES.includes(todo.type)
          ? todo.type
          : '課題',

        detail: typeof todo.detail === 'string'
          ? todo.detail
          : '',

        time: isValidTime(todo.time || '')
          ? (todo.time || '')
          : '',

        date: isValidDateString(todo.date)
          ? todo.date
          : today,

        completed: Boolean(todo.completed)
      }));

  } catch {
    return [];
  }
}

// =================================
// 予定の追加
// =================================

form.addEventListener('submit', (event) => {
  event.preventDefault();

  const text = input.value.trim();
  const type = typeInput.value;
  const category = categoryInput.value;
  const detail = detailInput.value.trim();
  const date = dateInput.value;
  const time = timeInput.value;

  if (!text) return;

  if (!TYPES.includes(type)) return;

  if (!CATEGORIES.includes(category)) return;

  if (!isValidDateString(date)) return;

  if (!isValidTime(time)) return;

  todos.push({
    id: crypto.randomUUID(),
    text,
    type,
    category,
    detail,
    date,
    time,
    completed: false
  });

  // 登録した日付の月を表示
  currentMonth = parseDate(date);
  currentMonth.setDate(1);

  // 入力欄を初期化
  input.value = '';
  detailInput.value = '';
  timeInput.value = '';

  saveAndRender();

  input.focus();
});

// =================================
// 日付の変更
// =================================

dateInput.addEventListener('change', () => {
  if (!isValidDateString(dateInput.value)) return;

  currentMonth = parseDate(dateInput.value);
  currentMonth.setDate(1);

  render();
});

// =================================
// カレンダーの月切り替え
// =================================

prevMonthButton.addEventListener('click', () => {
  currentMonth.setMonth(currentMonth.getMonth() - 1);

  renderCalendar();
});

nextMonthButton.addEventListener('click', () => {
  currentMonth.setMonth(currentMonth.getMonth() + 1);

  renderCalendar();
});

// =================================
// デイリー・ウィークリー切り替え
// =================================

dailyViewButton.addEventListener('click', () => {
  currentView = 'daily';

  updateViewButtons();
  renderTodos();
  renderProgress();
});

weeklyViewButton.addEventListener('click', () => {
  currentView = 'weekly';

  updateViewButtons();
  renderTodos();
  renderProgress();
});

// ボタンの選択状態を更新
function updateViewButtons() {
  const isDaily = currentView === 'daily';

  dailyViewButton.classList.toggle('active', isDaily);
  weeklyViewButton.classList.toggle('active', !isDaily);

  dailyViewButton.setAttribute(
    'aria-pressed',
    String(isDaily)
  );

  weeklyViewButton.setAttribute(
    'aria-pressed',
    String(!isDaily)
  );
}

// =================================
// 表示期間の取得
// =================================

function getVisiblePeriod() {
  const selectedDate = dateInput.value;

  if (!isValidDateString(selectedDate)) {
    return null;
  }

  if (currentView === 'daily') {
    return {
      start: selectedDate,
      end: selectedDate
    };
  }

  const startDate = getWeekStart(selectedDate);
  const endDate = new Date(startDate);

  endDate.setDate(endDate.getDate() + 6);

  return {
    start: formatDate(startDate),
    end: formatDate(endDate)
  };
}

// 現在の表示期間の予定を取得
function getVisibleTodos() {
  const period = getVisiblePeriod();

  if (!period) return [];

  return todos
    .filter(todo => {
      return (
        todo.date >= period.start &&
        todo.date <= period.end
      );
    })
    .sort((a, b) => {
      const dateDifference = a.date.localeCompare(b.date);

      if (dateDifference !== 0) {
        return dateDifference;
      }

      // 同じ日の場合、時間がある予定を時刻順にする
      if (a.time && b.time) {
        return a.time.localeCompare(b.time);
      }

      if (a.time) return -1;
      if (b.time) return 1;

      return 0;
    });
}

// =================================
// データ保存と画面更新
// =================================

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
  renderProgress();
}

// =================================
// 達成率の表示
// =================================

function renderProgress() {
  const visibleTodos = getVisibleTodos();

  const total = visibleTodos.length;

  const completed = visibleTodos.filter(todo => {
    return todo.completed;
  }).length;

  const percentage = total === 0
    ? 0
    : Math.round((completed / total) * 100);

  progressPercent.textContent = percentage;

  progressFill.style.width = `${percentage}%`;

  progressCaption.textContent =
    `${total}件中${completed}件完了`;

  progressBar.setAttribute(
    'aria-valuenow',
    String(percentage)
  );
}

// =================================
// 予定一覧の表示
// =================================

function renderTodos() {
  list.replaceChildren();

  const visibleTodos = getVisibleTodos();

  const period = getVisiblePeriod();

  // 表示期間
  if (period) {
    if (currentView === 'daily') {
      listPeriod.textContent =
        formatJapaneseDate(period.start);
    } else {
      listPeriod.textContent =
        `${formatJapaneseDate(period.start)} ～ ${formatJapaneseDate(period.end)}`;
    }
  }

  // 学校・プライベートの順に表示
  for (const category of CATEGORIES) {

    const categoryTodos = visibleTodos.filter(todo => {
      return todo.category === category;
    });

    if (categoryTodos.length === 0) {
      continue;
    }

    // 分類見出し
    const categoryHeading = document.createElement('li');

    categoryHeading.className =
      category === '学校'
        ? 'subject-heading school-heading'
        : 'subject-heading private-heading';

    categoryHeading.textContent = category;

    list.append(categoryHeading);

    // 課題・予定の順に表示
    for (const type of TYPES) {

      const typeTodos = categoryTodos.filter(todo => {
        return todo.type === type;
      });

      if (typeTodos.length === 0) {
        continue;
      }

      // 種類の見出し
      const typeHeading = document.createElement('li');

      typeHeading.className =
        type === '課題'
          ? 'type-heading task-heading'
          : 'type-heading event-heading';

      typeHeading.textContent = type;

      list.append(typeHeading);

      // 予定を表示
      for (const todo of typeTodos) {
        const item = createTodoItem(todo);

        list.append(item);
      }
    }
  }

  emptyMessage.hidden = visibleTodos.length > 0;
}

// 予定1件の表示を作成
function createTodoItem(todo) {
  const item = document.createElement('li');

  item.className =
    'todo-item' +
    (todo.completed ? ' completed' : '') +
    (todo.type === '予定' ? ' event-item' : '');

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

  // 内容と日付の領域
  const content = document.createElement('div');

  content.className = 'todo-content';

  // 予定の内容
  const text = document.createElement('span');

  text.className = 'todo-text';
  text.textContent = todo.text;

  content.append(text);

  // 詳細項目（入力されている場合だけ表示）
  if (todo.detail) {
    const detail = document.createElement('span');

    detail.className = 'todo-detail';
    detail.textContent = todo.detail;

    content.append(detail);
  }

  // 日付と時間
  const dateLabel = document.createElement('span');

  dateLabel.className = 'todo-date-label';

  dateLabel.textContent =
    formatJapaneseDate(todo.date) +
    (todo.time ? `　${todo.time}` : '');

  content.append(dateLabel);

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
    todos = todos.filter(item => {
      return item.id !== todo.id;
    });

    saveAndRender();
  });

  item.append(
    check,
    content,
    deleteButton
  );

  return item;
}

// =================================
// カレンダーの表示
// =================================

function renderCalendar() {
  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();

  // 年月の表示
  calendarMonth.textContent =
    `${year}年${month + 1}月`;

  // 曜日見出し以外を削除
  while (calendarGrid.children.length > 7) {
    calendarGrid.removeChild(calendarGrid.lastChild);
  }

  // 月初めの曜日（月曜日を0とする）
  const firstDay = new Date(year, month, 1).getDay();

  const startOffset = (firstDay + 6) % 7;

  // 今月の日数
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  // カレンダーの行数
  const totalCells = Math.ceil(
    (startOffset + daysInMonth) / 7
  ) * 7;

  for (let i = 0; i < totalCells; i++) {

    // 表示する日付
    const day = i - startOffset + 1;

    const cellDate = new Date(year, month, day);

    const dateString = formatDate(cellDate);

    const isCurrentMonth =
      cellDate.getMonth() === month;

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

      render();
    });

    // 日付の数字
    const dateLabel = document.createElement('div');

    dateLabel.className = 'calendar-date';
    dateLabel.textContent = cellDate.getDate();

    cell.append(dateLabel);

    // 該当する日付の予定
    const dayTodos = todos
      .filter(todo => todo.date === dateString)
      .sort((a, b) => {
        if (a.time && b.time) {
          return a.time.localeCompare(b.time);
        }

        if (a.time) return -1;
        if (b.time) return 1;

        return 0;
      });

    // 最大表示件数
    const maxDisplay = 3;

    dayTodos.slice(0, maxDisplay).forEach(todo => {
      const todoLabel = document.createElement('div');

      todoLabel.className = 'calendar-todo';

      if (todo.type === '予定') {
        todoLabel.classList.add('event');
      }

      if (todo.category === 'プライベート') {
        todoLabel.classList.add('private');
      }

      if (todo.completed) {
        todoLabel.classList.add('completed');
      }

      // 種類・時間・詳細項目を表示
      const labelText =
        `${todo.type === '課題' ? '課' : '予'} ` +
        (todo.time ? `${todo.time} ` : '') +
        (todo.detail ? `${todo.detail}：` : '') +
        todo.text;

      todoLabel.textContent = labelText;

      // マウスを合わせると全文を表示
      todoLabel.title = labelText;

      cell.append(todoLabel);
    });

    // 4件以上の場合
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
