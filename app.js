const form = document.getElementById('topic-form');
const queueList = document.getElementById('queue-list');
const clearAllBtn = document.getElementById('clear-all');

let topics = JSON.parse(localStorage.getItem('examflow_topics')) || [];

function saveTopics() {
  localStorage.setItem('examflow_topics', JSON.stringify(topics));
}

function daysUntil(dateString) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(dateString + 'T00:00:00');
  const diff = Math.ceil((target - today) / (1000 * 60 * 60 * 24));
  return diff;
}

function calculatePriority(topic) {
  const days = daysUntil(topic.examDate);
  const urgencyScore = days <= 2 ? 50 : days <= 5 ? 35 : days <= 10 ? 20 : 10;
  const confidenceWeight = topic.confidence === 'low' ? 40 : topic.confidence === 'medium' ? 25 : 10;
  return urgencyScore + confidenceWeight;
}

function render() {
  // Sort unfinished topics by highest priority score first
  const sorted = [...topics].sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1;
    return calculatePriority(b) - calculatePriority(a);
  });

  // Update stats
  document.getElementById('total-chapters').textContent = topics.length;
  const mastered = topics.filter(t => t.done).length;
  const pct = topics.length ? Math.round((mastered / topics.length) * 100) : 0;
  document.getElementById('mastered-count').textContent = `${pct}%`;

  const upcomingDates = topics
    .filter(t => !t.done)
    .map(t => daysUntil(t.examDate))
    .filter(d => d >= 0);

  document.getElementById('next-exam-days').textContent =
    upcomingDates.length ? `${Math.min(...upcomingDates)}d` : '—';

  if (sorted.length === 0) {
    queueList.innerHTML = `<div class="empty-state">No chapters queued yet. Add your first topic above to generate your priority schedule.</div>`;
    return;
  }

  queueList.innerHTML = sorted.map(topic => {
    const score = calculatePriority(topic);
    const days = daysUntil(topic.examDate);
    const dayLabel = days < 0 ? 'Exam passed' : days === 0 ? 'Exam TODAY' : `${days} day(s) left`;

    let badgeClass = 'prio-low';
    let badgeText = 'Light Review';
    if (score >= 70) { badgeClass = 'prio-high'; badgeText = 'Urgent Focus'; }
    else if (score >= 45) { badgeClass = 'prio-med'; badgeText = 'High Priority'; }

    return `
      <div class="topic-item ${topic.done ? 'done' : ''}">
        <div>
          <div class="topic-meta">
            <span class="subject-tag">${topic.subject}</span>
            <span class="priority-pill ${badgeClass}">${badgeText}</span>
          </div>
          <div class="topic-title">${topic.chapter}</div>
          <div class="topic-sub">${dayLabel} • Confidence: ${topic.confidence.toUpperCase()}</div>
        </div>
        <div class="actions">
          <button class="btn-action" onclick="toggleDone('${topic.id}')">${topic.done ? 'Undo' : '✓ Mastered'}</button>
          <button class="btn-action" onclick="deleteTopic('${topic.id}')">Delete</button>
        </div>
      </div>
    `;
  }).join('');
}

form.addEventListener('submit', e => {
  e.preventDefault();
  const newTopic = {
    id: Date.now().toString(),
    subject: document.getElementById('subject').value.trim(),
    chapter: document.getElementById('chapter').value.trim(),
    examDate: document.getElementById('exam-date').value,
    confidence: document.getElementById('confidence').value,
    done: false
  };
  topics.push(newTopic);
  saveTopics();
  render();
  form.reset();
});

window.toggleDone = function(id) {
  topics = topics.map(t => t.id === id ? { ...t, done: !t.done } : t);
  saveTopics();
  render();
};

window.deleteTopic = function(id) {
  topics = topics.filter(t => t.id !== id);
  saveTopics();
  render();
};

clearAllBtn.addEventListener('click', () => {
  if (confirm('Clear all saved chapters?')) {
    topics = [];
    saveTopics();
    render();
  }
});

render();
