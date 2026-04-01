const STORAGE_KEY = 'associationhub.workspace.v1';
const THEME_KEY = 'associationhub.theme';

const sampleData = {
  settings: {
    orgName: 'Campus Innovation Club',
    meetingDuration: '60 min',
    schoolYear: '2025-2026',
    goal: 'Launch 4 high-impact campus events and build a reliable volunteer system.'
  },
  members: [
    { id: uid(), name: 'Amina El Idrissi', role: 'President', committee: 'Executive Board', email: 'amina@example.com', createdAt: nowISO() },
    { id: uid(), name: 'Youssef Benali', role: 'Events Lead', committee: 'Events', email: 'youssef@example.com', createdAt: nowISO() },
    { id: uid(), name: 'Salma Tahiri', role: 'Communication Lead', committee: 'Communication', email: 'salma@example.com', createdAt: nowISO() },
    { id: uid(), name: 'Noura El Fassi', role: 'Treasurer', committee: 'Finance', email: 'noura@example.com', createdAt: nowISO() }
  ],
  meetings: [],
  tasks: [],
  activity: []
};

const today = new Date();
sampleData.meetings = [
  {
    id: uid(),
    title: 'Flagship Event Strategy Meeting',
    committee: 'Events',
    date: addDays(today, 2),
    time: '17:00',
    location: 'Room B12',
    type: 'Event Prep',
    agenda: 'Finalize concept\nAssign sponsors outreach\nLock logistics owners',
    createdAt: nowISO()
  },
  {
    id: uid(),
    title: 'Board Weekly Sync',
    committee: 'Executive Board',
    date: addDays(today, 5),
    time: '18:30',
    location: 'Library coworking space',
    type: 'Board',
    agenda: 'Progress check\nBudget\nRecruitment',
    createdAt: nowISO()
  }
];
sampleData.tasks = [
  {
    id: uid(),
    title: 'Prepare sponsor outreach list',
    assignee: sampleData.members[0].id,
    committee: 'Events',
    dueDate: addDays(today, 3),
    priority: 'High',
    status: 'Doing',
    description: 'List 20 local businesses and alumni contacts for outreach.',
    createdAt: nowISO()
  },
  {
    id: uid(),
    title: 'Design registration poster',
    assignee: sampleData.members[2].id,
    committee: 'Communication',
    dueDate: addDays(today, 1),
    priority: 'Critical',
    status: 'To Do',
    description: 'Poster for social media and campus boards.',
    createdAt: nowISO()
  },
  {
    id: uid(),
    title: 'Update projected budget',
    assignee: sampleData.members[3].id,
    committee: 'Finance',
    dueDate: addDays(today, 6),
    priority: 'Medium',
    status: 'Blocked',
    description: 'Need quotations from suppliers before final update.',
    createdAt: nowISO()
  }
];
sampleData.activity = [
  makeActivity('Workspace created with sample data'),
  makeActivity('Flagship Event Strategy Meeting scheduled'),
  makeActivity('Design registration poster marked as critical')
];

let state = loadState();
let calendarCursor = new Date();
calendarCursor.setDate(1);

const els = {
  sections: document.querySelectorAll('.page-section'),
  navLinks: document.querySelectorAll('.nav-link'),
  orgTitle: document.getElementById('orgTitle'),
  statsGrid: document.getElementById('statsGrid'),
  upcomingMeetings: document.getElementById('upcomingMeetings'),
  priorityTasks: document.getElementById('priorityTasks'),
  committeeOverview: document.getElementById('committeeOverview'),
  activityFeed: document.getElementById('activityFeed'),
  meetingList: document.getElementById('meetingList'),
  kanbanBoard: document.getElementById('kanbanBoard'),
  memberList: document.getElementById('memberList'),
  insightsList: document.getElementById('insightsList'),
  toast: document.getElementById('toast'),
  calendarGrid: document.getElementById('calendarGrid'),
  calendarLabel: document.getElementById('calendarLabel'),
  assigneeSelect: document.getElementById('assigneeSelect'),
  meetingCountBadge: document.getElementById('meetingCountBadge'),
  taskCountBadge: document.getElementById('taskCountBadge'),
  meetingSearch: document.getElementById('meetingSearch'),
  meetingFilterType: document.getElementById('meetingFilterType'),
  taskSearch: document.getElementById('taskSearch'),
  taskFilterStatus: document.getElementById('taskFilterStatus'),
  memberSearch: document.getElementById('memberSearch')
};

init();

function init() {
  applySavedTheme();
  bindNavigation();
  bindForms();
  bindButtons();
  registerServiceWorker();
  renderAll();
  seedAssigneeOptions();
  smartNotifications();
}

function bindNavigation() {
  els.navLinks.forEach((button) => {
    button.addEventListener('click', () => setActiveSection(button.dataset.section));
  });

  document.querySelectorAll('[data-jump]').forEach((btn) => {
    btn.addEventListener('click', () => setActiveSection(btn.dataset.jump));
  });
}

function bindForms() {
  document.getElementById('meetingForm').addEventListener('submit', (event) => {
    event.preventDefault();
    const formData = new FormData(event.target);
    const meeting = Object.fromEntries(formData.entries());
    const item = { id: uid(), ...meeting, createdAt: nowISO() };
    state.meetings.unshift(item);
    pushActivity(`Meeting created: ${item.title}`);
    persist();
    event.target.reset();
    renderAll();
    toast('Meeting saved.');
  });

  document.getElementById('taskForm').addEventListener('submit', (event) => {
    event.preventDefault();
    const formData = new FormData(event.target);
    const task = Object.fromEntries(formData.entries());
    const item = { id: uid(), ...task, createdAt: nowISO() };
    state.tasks.unshift(item);
    pushActivity(`Task added: ${item.title}`);
    persist();
    event.target.reset();
    seedAssigneeOptions();
    renderAll();
    toast('Task saved.');
  });

  document.getElementById('memberForm').addEventListener('submit', (event) => {
    event.preventDefault();
    const formData = new FormData(event.target);
    const member = Object.fromEntries(formData.entries());
    const item = { id: uid(), ...member, createdAt: nowISO() };
    state.members.unshift(item);
    pushActivity(`Member added: ${item.name}`);
    persist();
    event.target.reset();
    seedAssigneeOptions();
    renderAll();
    toast('Member saved.');
  });

  document.getElementById('settingsForm').addEventListener('submit', (event) => {
    event.preventDefault();
    const formData = new FormData(event.target);
    state.settings = { ...state.settings, ...Object.fromEntries(formData.entries()) };
    pushActivity('Workspace settings updated');
    persist();
    renderAll();
    toast('Settings updated.');
  });

  document.getElementById('importJsonInput').addEventListener('change', async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!parsed.settings || !Array.isArray(parsed.members) || !Array.isArray(parsed.meetings) || !Array.isArray(parsed.tasks)) {
        throw new Error('Invalid backup');
      }
      state = parsed;
      pushActivity('Workspace imported from backup');
      persist();
      renderAll();
      seedAssigneeOptions();
      toast('Backup imported successfully.');
    } catch (error) {
      toast('Import failed. Please select a valid backup file.');
    } finally {
      event.target.value = '';
    }
  });

  ['meetingSearch', 'meetingFilterType', 'taskSearch', 'taskFilterStatus', 'memberSearch'].forEach((id) => {
    document.getElementById(id).addEventListener('input', renderAll);
    document.getElementById(id).addEventListener('change', renderAll);
  });
}

function bindButtons() {
  document.getElementById('themeBtn').addEventListener('click', toggleTheme);
  document.getElementById('seedBtn').addEventListener('click', () => {
    state = structuredClone(sampleData);
    persist();
    renderAll();
    seedAssigneeOptions();
    toast('Sample workspace loaded.');
  });

  document.getElementById('notifyBtn').addEventListener('click', async () => {
    if (!('Notification' in window)) {
      toast('This browser does not support notifications.');
      return;
    }
    const permission = await Notification.requestPermission();
    if (permission === 'granted') {
      toast('Reminders enabled.');
      smartNotifications(true);
    } else {
      toast('Notification permission was not granted.');
    }
  });

  document.getElementById('exportJsonBtn').addEventListener('click', exportJson);
  document.getElementById('exportCsvBtn').addEventListener('click', exportTasksCsv);
  document.getElementById('prevMonth').addEventListener('click', () => shiftCalendar(-1));
  document.getElementById('nextMonth').addEventListener('click', () => shiftCalendar(1));
}

function renderAll() {
  renderHeader();
  renderStats();
  renderMeetings();
  renderTasks();
  renderMembers();
  renderCommitteeOverview();
  renderActivity();
  renderInsights();
  renderCalendar();
  populateSettingsForm();
}

function renderHeader() {
  els.orgTitle.textContent = state.settings.orgName || 'AssociationHub';
}

function renderStats() {
  const totalTasks = state.tasks.length;
  const doneTasks = state.tasks.filter((task) => task.status === 'Done').length;
  const overdueTasks = state.tasks.filter((task) => isOverdue(task)).length;
  const upcomingMeetings = futureMeetings().length;

  const stats = [
    { label: 'Active members', value: state.members.length, hint: 'People in the directory' },
    { label: 'Upcoming meetings', value: upcomingMeetings, hint: 'Next 30 days' },
    { label: 'Tasks completed', value: `${doneTasks}/${totalTasks || 0}`, hint: 'Current workspace progress' },
    { label: 'Overdue tasks', value: overdueTasks, hint: 'Needs follow-up now' }
  ];

  els.statsGrid.innerHTML = stats.map((item) => `
    <article class="stat-card glass">
      <h3>${escapeHTML(item.label)}</h3>
      <div class="stat-value">${escapeHTML(String(item.value))}</div>
      <p>${escapeHTML(item.hint)}</p>
    </article>
  `).join('');
}

function renderMeetings() {
  const search = els.meetingSearch.value.trim().toLowerCase();
  const typeFilter = els.meetingFilterType.value;

  const meetings = [...state.meetings]
    .sort((a, b) => meetingDateTime(a) - meetingDateTime(b))
    .filter((meeting) => {
      const matchesSearch = [meeting.title, meeting.committee, meeting.location, meeting.agenda].join(' ').toLowerCase().includes(search);
      const matchesType = typeFilter === 'all' || meeting.type === typeFilter;
      return matchesSearch && matchesType;
    });

  els.meetingCountBadge.textContent = futureMeetings().length;
  els.meetingList.innerHTML = meetings.length ? meetings.map((meeting) => meetingCard(meeting)).join('') : emptyState('No meetings found.');

  const upcoming = futureMeetings().slice(0, 4);
  els.upcomingMeetings.innerHTML = upcoming.length ? upcoming.map((meeting) => `
    <div class="item-card">
      <h4>${escapeHTML(meeting.title)}</h4>
      <p>${formatDate(meeting.date)} at ${escapeHTML(meeting.time)} · ${escapeHTML(meeting.location || 'TBD')}</p>
      <div class="pill-row"><span class="pill">${escapeHTML(meeting.committee || 'General')}</span><span class="pill">${escapeHTML(meeting.type)}</span></div>
    </div>
  `).join('') : emptyState('No upcoming meetings yet.');

  attachMeetingActions();
}

function renderTasks() {
  const search = els.taskSearch.value.trim().toLowerCase();
  const statusFilter = els.taskFilterStatus.value;
  const filtered = [...state.tasks].filter((task) => {
    const assigneeName = getMemberName(task.assignee);
    const text = [task.title, task.committee, task.description, assigneeName].join(' ').toLowerCase();
    const matchesSearch = text.includes(search);
    const matchesStatus = statusFilter === 'all' || task.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  els.taskCountBadge.textContent = state.tasks.filter((task) => task.priority === 'High' || task.priority === 'Critical').length;

  const columns = ['To Do', 'Doing', 'Blocked', 'Done'];
  els.kanbanBoard.innerHTML = columns.map((status) => {
    const tasks = filtered
      .filter((task) => task.status === status)
      .sort((a, b) => priorityRank(b.priority) - priorityRank(a.priority) || new Date(a.dueDate) - new Date(b.dueDate));
    return `
      <article class="kanban-column glass">
        <div class="column-title"><strong>${escapeHTML(status)}</strong><span class="badge">${tasks.length}</span></div>
        <div class="stack">
          ${tasks.length ? tasks.map((task) => taskCard(task)).join('') : emptyState('No tasks here.')}
        </div>
      </article>
    `;
  }).join('');

  const priority = [...state.tasks]
    .filter((task) => task.priority === 'High' || task.priority === 'Critical')
    .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
    .slice(0, 4);

  els.priorityTasks.innerHTML = priority.length ? priority.map((task) => `
    <div class="item-card">
      <h4>${escapeHTML(task.title)}</h4>
      <p>${escapeHTML(getMemberName(task.assignee))} · Due ${formatDate(task.dueDate)}</p>
      <div class="pill-row"><span class="priority-pill ${priorityClass(task.priority)}">${escapeHTML(task.priority)}</span><span class="status-pill ${statusClass(task.status)}">${escapeHTML(task.status)}</span></div>
    </div>
  `).join('') : emptyState('No high-priority tasks yet.');

  attachTaskActions();
}

function renderMembers() {
  const search = els.memberSearch.value.trim().toLowerCase();
  const members = [...state.members].filter((member) => [member.name, member.role, member.committee, member.email].join(' ').toLowerCase().includes(search));
  els.memberList.innerHTML = members.length ? members.map((member) => `
    <div class="member-card">
      <div class="member-top">
        <div>
          <h4>${escapeHTML(member.name)}</h4>
          <p>${escapeHTML(member.role || 'Member')}</p>
          <p>${escapeHTML(member.committee || 'General committee')}</p>
          <p>${escapeHTML(member.email || 'No email added')}</p>
        </div>
        <button class="secondary-btn member-delete" data-member-id="${member.id}">Delete</button>
      </div>
    </div>
  `).join('') : emptyState('No members found.');

  document.querySelectorAll('.member-delete').forEach((button) => {
    button.addEventListener('click', () => {
      const memberId = button.dataset.memberId;
      const member = state.members.find((item) => item.id === memberId);
      state.members = state.members.filter((item) => item.id !== memberId);
      state.tasks = state.tasks.map((task) => task.assignee === memberId ? { ...task, assignee: '' } : task);
      pushActivity(`Member removed: ${member?.name || 'Unknown member'}`);
      persist();
      seedAssigneeOptions();
      renderAll();
      toast('Member deleted.');
    });
  });
}

function renderCommitteeOverview() {
  const groups = new Map();
  state.tasks.forEach((task) => {
    const key = task.committee || 'General';
    groups.set(key, (groups.get(key) || 0) + 1);
  });
  state.meetings.forEach((meeting) => {
    const key = meeting.committee || 'General';
    if (!groups.has(key)) groups.set(key, 0);
  });
  const rows = [...groups.entries()].sort((a, b) => b[1] - a[1]);
  els.committeeOverview.innerHTML = rows.length ? rows.map(([committee, taskCount]) => {
    const meetingCount = state.meetings.filter((meeting) => (meeting.committee || 'General') === committee).length;
    return `
      <div class="activity-item">
        <strong>${escapeHTML(committee)}</strong>
        <p class="muted">${taskCount} task(s) · ${meetingCount} meeting(s)</p>
      </div>
    `;
  }).join('') : emptyState('Committees will appear when you add work.');
}

function renderActivity() {
  els.activityFeed.innerHTML = state.activity?.length ? state.activity.slice(0, 8).map((entry) => `
    <div class="activity-item">
      <strong>${escapeHTML(entry.message)}</strong>
      <p class="muted">${formatDateTime(entry.timestamp)}</p>
    </div>
  `).join('') : emptyState('Recent activity will appear here.');
}

function renderInsights() {
  const insights = [];
  const overdue = state.tasks.filter((task) => isOverdue(task));
  const blocked = state.tasks.filter((task) => task.status === 'Blocked');
  const meetingsNoAgenda = state.meetings.filter((meeting) => !meeting.agenda?.trim()).length;
  const noAssignee = state.tasks.filter((task) => !task.assignee).length;
  const nextMeeting = futureMeetings()[0];

  if (overdue.length) insights.push(`${overdue.length} task(s) are overdue. Consider a recovery sprint this week.`);
  if (blocked.length) insights.push(`${blocked.length} task(s) are blocked. Use your next meeting to remove blockers.`);
  if (meetingsNoAgenda) insights.push(`${meetingsNoAgenda} meeting(s) have no agenda yet. Add an agenda to make meetings shorter and clearer.`);
  if (noAssignee) insights.push(`${noAssignee} task(s) do not have owners. Assign them to avoid silent delays.`);
  if (nextMeeting) insights.push(`Next meeting: ${nextMeeting.title} on ${formatDate(nextMeeting.date)} at ${nextMeeting.time}. Share the agenda 24 hours before.`);
  if (!insights.length) insights.push('Your workspace looks healthy. A strong next step is adding attendance and post-meeting notes.');

  els.insightsList.innerHTML = insights.map((text) => `<div class="insight-card">${escapeHTML(text)}</div>`).join('');
}

function renderCalendar() {
  const year = calendarCursor.getFullYear();
  const month = calendarCursor.getMonth();
  const first = new Date(year, month, 1);
  const firstDayIndex = (first.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const prevMonthDays = new Date(year, month, 0).getDate();
  const cells = [];
  const labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  els.calendarLabel.textContent = new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric' }).format(first);
  labels.forEach((label) => cells.push(`<div class="calendar-header">${label}</div>`));

  for (let i = 0; i < firstDayIndex; i += 1) {
    const day = prevMonthDays - firstDayIndex + i + 1;
    const dateObj = new Date(year, month - 1, day);
    cells.push(calendarDay(dateObj, true));
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    const dateObj = new Date(year, month, day);
    cells.push(calendarDay(dateObj, false));
  }

  const remainder = (7 - ((firstDayIndex + daysInMonth) % 7)) % 7;
  for (let i = 1; i <= remainder; i += 1) {
    const dateObj = new Date(year, month + 1, i);
    cells.push(calendarDay(dateObj, true));
  }

  els.calendarGrid.innerHTML = cells.join('');
}

function calendarDay(dateObj, otherMonth) {
  const iso = formatDateInput(dateObj);
  const todayIso = formatDateInput(new Date());
  const meetings = state.meetings.filter((meeting) => meeting.date === iso).slice(0, 2);
  const tasks = state.tasks.filter((task) => task.dueDate === iso).slice(0, 2);
  return `
    <div class="calendar-day ${otherMonth ? 'other-month' : ''} ${iso === todayIso ? 'today' : ''}">
      <div class="day-number">${dateObj.getDate()}</div>
      ${meetings.map((meeting) => `<span class="calendar-event">📅 ${escapeHTML(trimLabel(meeting.title, 18))}</span>`).join('')}
      ${tasks.map((task) => `<span class="calendar-event task">✅ ${escapeHTML(trimLabel(task.title, 18))}</span>`).join('')}
    </div>
  `;
}

function attachMeetingActions() {
  document.querySelectorAll('.meeting-delete').forEach((button) => {
    button.addEventListener('click', () => {
      const id = button.dataset.meetingId;
      const meeting = state.meetings.find((item) => item.id === id);
      state.meetings = state.meetings.filter((item) => item.id !== id);
      pushActivity(`Meeting removed: ${meeting?.title || 'Unknown meeting'}`);
      persist();
      renderAll();
      toast('Meeting deleted.');
    });
  });

  document.querySelectorAll('.meeting-to-task').forEach((button) => {
    button.addEventListener('click', () => {
      const id = button.dataset.meetingId;
      const meeting = state.meetings.find((item) => item.id === id);
      if (!meeting) return;
      state.tasks.unshift({
        id: uid(),
        title: `Action items from: ${meeting.title}`,
        assignee: '',
        committee: meeting.committee,
        dueDate: meeting.date,
        priority: 'Medium',
        status: 'To Do',
        description: meeting.agenda || 'Follow-up task generated from meeting.',
        createdAt: nowISO()
      });
      pushActivity(`Task generated from meeting: ${meeting.title}`);
      persist();
      renderAll();
      toast('Follow-up task created.');
    });
  });
}

function attachTaskActions() {
  document.querySelectorAll('.task-next-status').forEach((button) => {
    button.addEventListener('click', () => {
      const id = button.dataset.taskId;
      const task = state.tasks.find((item) => item.id === id);
      if (!task) return;
      task.status = nextStatus(task.status);
      pushActivity(`Task moved to ${task.status}: ${task.title}`);
      persist();
      renderAll();
      toast('Task status updated.');
    });
  });

  document.querySelectorAll('.task-delete').forEach((button) => {
    button.addEventListener('click', () => {
      const id = button.dataset.taskId;
      const task = state.tasks.find((item) => item.id === id);
      state.tasks = state.tasks.filter((item) => item.id !== id);
      pushActivity(`Task deleted: ${task?.title || 'Unknown task'}`);
      persist();
      renderAll();
      toast('Task deleted.');
    });
  });
}

function seedAssigneeOptions() {
  els.assigneeSelect.innerHTML = [`<option value="">Unassigned</option>`].concat(
    state.members.map((member) => `<option value="${member.id}">${escapeHTML(member.name)}</option>`)
  ).join('');
}

function futureMeetings() {
  return [...state.meetings]
    .filter((meeting) => meetingDateTime(meeting) >= new Date())
    .sort((a, b) => meetingDateTime(a) - meetingDateTime(b));
}

function meetingCard(meeting) {
  return `
    <article class="item-card">
      <div class="item-top">
        <div>
          <h4>${escapeHTML(meeting.title)}</h4>
          <p>${formatDate(meeting.date)} at ${escapeHTML(meeting.time)} · ${escapeHTML(meeting.location || 'TBD')}</p>
          <p>${escapeHTML(meeting.committee || 'General')} · ${escapeHTML(meeting.type)}</p>
        </div>
        <span class="badge">${timeUntilMeeting(meeting)}</span>
      </div>
      <p>${escapeHTML(meeting.agenda || 'No agenda added yet.')}</p>
      <div class="item-actions">
        <button class="secondary-btn meeting-to-task" data-meeting-id="${meeting.id}">Create follow-up task</button>
        <button class="secondary-btn meeting-delete" data-meeting-id="${meeting.id}">Delete</button>
      </div>
    </article>
  `;
}

function taskCard(task) {
  return `
    <article class="item-card">
      <div class="item-top">
        <div>
          <h4>${escapeHTML(task.title)}</h4>
          <p>${escapeHTML(getMemberName(task.assignee))} · ${escapeHTML(task.committee || 'General')}</p>
          <p>Due ${formatDate(task.dueDate)}</p>
        </div>
        <span class="priority-pill ${priorityClass(task.priority)}">${escapeHTML(task.priority)}</span>
      </div>
      <p>${escapeHTML(task.description || 'No description.')}</p>
      <div class="pill-row"><span class="status-pill ${statusClass(task.status)}">${escapeHTML(task.status)}</span>${isOverdue(task) ? '<span class="pill">Overdue</span>' : ''}</div>
      <div class="item-actions">
        <button class="secondary-btn task-next-status" data-task-id="${task.id}">Move to next stage</button>
        <button class="secondary-btn task-delete" data-task-id="${task.id}">Delete</button>
      </div>
    </article>
  `;
}

function setActiveSection(id) {
  els.sections.forEach((section) => section.classList.toggle('active', section.id === id));
  els.navLinks.forEach((button) => button.classList.toggle('active', button.dataset.section === id));
}

function pushActivity(message) {
  state.activity = state.activity || [];
  state.activity.unshift(makeActivity(message));
  state.activity = state.activity.slice(0, 25);
}

function persist() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function loadState() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return structuredClone(sampleData);
  try {
    const parsed = JSON.parse(raw);
    return {
      settings: parsed.settings || structuredClone(sampleData.settings),
      members: Array.isArray(parsed.members) ? parsed.members : [],
      meetings: Array.isArray(parsed.meetings) ? parsed.meetings : [],
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
      activity: Array.isArray(parsed.activity) ? parsed.activity : []
    };
  } catch {
    return structuredClone(sampleData);
  }
}

function exportJson() {
  downloadFile(JSON.stringify(state, null, 2), `${slugify(state.settings.orgName || 'associationhub')}-backup.json`, 'application/json');
  toast('JSON backup downloaded.');
}

function exportTasksCsv() {
  const rows = [
    ['Title', 'Assignee', 'Committee', 'Due Date', 'Priority', 'Status', 'Description'],
    ...state.tasks.map((task) => [task.title, getMemberName(task.assignee), task.committee, task.dueDate, task.priority, task.status, task.description])
  ];
  const csv = rows.map((row) => row.map(csvEscape).join(',')).join('\n');
  downloadFile(csv, `${slugify(state.settings.orgName || 'associationhub')}-tasks.csv`, 'text/csv;charset=utf-8');
  toast('CSV export downloaded.');
}

function smartNotifications(force = false) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;

  const upcomingMeeting = futureMeetings().find((meeting) => {
    const diffHours = (meetingDateTime(meeting) - new Date()) / (1000 * 60 * 60);
    return diffHours >= 0 && diffHours <= 12;
  });

  const urgentTask = state.tasks.find((task) => {
    const diffDays = (new Date(task.dueDate) - new Date()) / (1000 * 60 * 60 * 24);
    return task.status !== 'Done' && diffDays >= 0 && diffDays <= 1;
  });

  if (upcomingMeeting && (force || sessionStorage.getItem('meeting-alert') !== upcomingMeeting.id)) {
    new Notification('Upcoming meeting', { body: `${upcomingMeeting.title} starts on ${formatDate(upcomingMeeting.date)} at ${upcomingMeeting.time}.` });
    sessionStorage.setItem('meeting-alert', upcomingMeeting.id);
  }

  if (urgentTask && (force || sessionStorage.getItem('task-alert') !== urgentTask.id)) {
    new Notification('Task deadline reminder', { body: `${urgentTask.title} is due on ${formatDate(urgentTask.dueDate)}.` });
    sessionStorage.setItem('task-alert', urgentTask.id);
  }
}

function populateSettingsForm() {
  const form = document.getElementById('settingsForm');
  form.orgName.value = state.settings.orgName || '';
  form.meetingDuration.value = state.settings.meetingDuration || '60 min';
  form.schoolYear.value = state.settings.schoolYear || '';
  form.goal.value = state.settings.goal || '';
}

function shiftCalendar(delta) {
  calendarCursor.setMonth(calendarCursor.getMonth() + delta);
  renderCalendar();
}

function toggleTheme() {
  document.body.classList.toggle('light');
  localStorage.setItem(THEME_KEY, document.body.classList.contains('light') ? 'light' : 'dark');
}

function applySavedTheme() {
  if (localStorage.getItem(THEME_KEY) === 'light') {
    document.body.classList.add('light');
  }
}

function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

function priorityClass(priority) {
  return `priority-${priority.toLowerCase()}`;
}

function statusClass(status) {
  return `status-${status.toLowerCase().replace(/\s+/g, '-')}`;
}

function getMemberName(id) {
  return state.members.find((member) => member.id === id)?.name || 'Unassigned';
}

function nextStatus(status) {
  const flow = ['To Do', 'Doing', 'Blocked', 'Done'];
  const index = flow.indexOf(status);
  if (index === -1 || index === flow.length - 1) return 'Done';
  return flow[index + 1];
}

function meetingDateTime(meeting) {
  return new Date(`${meeting.date}T${meeting.time || '00:00'}`);
}

function timeUntilMeeting(meeting) {
  const diff = meetingDateTime(meeting) - new Date();
  const days = Math.round(diff / (1000 * 60 * 60 * 24));
  if (days < 0) return 'Past';
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  return `${days} days`;
}

function isOverdue(task) {
  return task.status !== 'Done' && new Date(`${task.dueDate}T23:59`) < new Date();
}

function priorityRank(priority) {
  return { Low: 1, Medium: 2, High: 3, Critical: 4 }[priority] || 0;
}

function trimLabel(text, max) {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

function downloadFile(content, filename, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function emptyState(message) {
  return `<div class="empty-state">${escapeHTML(message)}</div>`;
}

function toast(message) {
  els.toast.textContent = message;
  els.toast.classList.add('show');
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => els.toast.classList.remove('show'), 2600);
}

function csvEscape(value = '') {
  const text = String(value ?? '').replace(/"/g, '""');
  return `"${text}"`;
}

function nowISO() {
  return new Date().toISOString();
}

function uid() {
  return Math.random().toString(36).slice(2, 10);
}

function slugify(value) {
  return String(value).toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

function formatDate(value) {
  return new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(`${value}T12:00`));
}

function formatDateTime(value) {
  return new Intl.DateTimeFormat('en', {
    day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
  }).format(new Date(value));
}

function formatDateInput(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function addDays(baseDate, days) {
  const date = new Date(baseDate);
  date.setDate(date.getDate() + days);
  return formatDateInput(date);
}

function makeActivity(message) {
  return { message, timestamp: nowISO() };
}

function escapeHTML(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
