// State Management
let tasks = JSON.parse(localStorage.getItem('todo_v5_tasks')) || [
    {
        id: '1',
        title: 'Complete TODO Brand Migration',
        desc: 'Ensure all UI elements reflect the new yellow and black identity.',
        category: 'Work',
        priority: 'high',
        completed: true,
        order: 0
    },
    {
        id: '2',
        title: 'Grocery Shopping',
        desc: 'Milk, Eggs, Bread, and Coffee beans.',
        category: 'Shopping',
        priority: 'medium',
        completed: false,
        order: 1
    },
    {
        id: '3',
        title: 'Workout session',
        desc: 'Finish the morning yoga and some light cardio.',
        category: 'Personal',
        priority: 'low',
        completed: false,
        order: 2
    }
];

let currentFilter = 'all';
let searchQuery = '';

// DOM Elements
const taskListContainer = document.getElementById('task-list-container');
const taskForm = document.getElementById('task-form');
const taskModal = document.getElementById('task-modal');
const addTaskBtn = document.getElementById('add-task-btn');
const closeModalBtns = document.querySelectorAll('.close-modal');
const taskSearch = document.getElementById('task-search');
const viewTitle = document.getElementById('view-title');
const navItems = document.querySelectorAll('.nav-item');
const confirmModal = document.getElementById('confirm-modal');
const confirmDeleteBtn = document.getElementById('confirm-delete-btn');
const cancelDeleteBtn = document.getElementById('cancel-delete-btn');

let taskIdToDelete = null;

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    renderTasks();
    setupEventListeners();
});

// Setup Event Listeners
function setupEventListeners() {
    // Modal controls
    addTaskBtn.addEventListener('click', () => {
        document.getElementById('modal-title').innerText = 'Create New Task';
        document.getElementById('edit-task-id').value = '';
        taskForm.reset();
        taskModal.classList.add('active');
    });

    closeModalBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            taskModal.classList.remove('active');
        });
    });

    // Form Submission
    taskForm.addEventListener('submit', (e) => {
        e.preventDefault();
        saveTask();
    });

    // Search
    taskSearch.addEventListener('input', (e) => {
        searchQuery = e.target.value.toLowerCase();
        renderTasks();
    });

    // Filter Navigation
    navItems.forEach(item => {
        item.addEventListener('click', () => {
            navItems.forEach(nav => nav.classList.remove('active'));
            item.classList.add('active');
            
            if (item.classList.contains('category-item')) {
                currentFilter = `category:${item.dataset.category}`;
                viewTitle.innerText = item.dataset.category;
            } else {
                currentFilter = item.dataset.filter;
                viewTitle.innerText = item.querySelector('span').innerText;
            }
            
            renderTasks();
        });
    });

    // Confirmation Modal controls
    confirmDeleteBtn.addEventListener('click', () => {
        if (taskIdToDelete) {
            tasks = tasks.filter(t => t.id !== taskIdToDelete);
            syncWithStorage();
            renderTasks();
            confirmModal.classList.remove('active');
            taskIdToDelete = null;
        }
    });

    cancelDeleteBtn.addEventListener('click', () => {
        confirmModal.classList.remove('active');
        taskIdToDelete = null;
    });

    // Close modal on outside click
    window.addEventListener('click', (e) => {
        if (e.target === taskModal) {
            taskModal.classList.remove('active');
        }
        if (e.target === confirmModal) {
            confirmModal.classList.remove('active');
            taskIdToDelete = null;
        }
    });
}

// Render Tasks
function renderTasks() {
    taskListContainer.innerHTML = '';
    
    let filteredTasks = tasks.filter(task => {
        // Search Filter
        const matchesSearch = task.title.toLowerCase().includes(searchQuery) || 
                             task.desc.toLowerCase().includes(searchQuery);
        
        if (!matchesSearch) return false;

        // View Filter
        if (currentFilter === 'all') return true;
        if (currentFilter === 'today') {
            // Simplification: just show all for now, or match a date property if added
            return true; 
        }
        if (currentFilter === 'important') return task.priority === 'high';
        if (currentFilter === 'completed') return task.completed;
        if (currentFilter.startsWith('category:')) {
            const cat = currentFilter.split(':')[1];
            return task.category === cat;
        }
        
        return true;
    });

    // Sort by order
    filteredTasks.sort((a, b) => a.order - b.order);

    if (filteredTasks.length === 0) {
        taskListContainer.innerHTML = `
            <div style="text-align: center; padding: 3rem; color: var(--on-surface-variant);">
                <i class="fa-solid fa-peace" style="font-size: 3rem; margin-bottom: 1rem; opacity: 0.5;"></i>
                <p>No tasks found. Relax or add a new one!</p>
            </div>
        `;
        return;
    }

    filteredTasks.forEach(task => {
        const taskEl = createTaskElement(task);
        taskListContainer.appendChild(taskEl);
    });

    setupDragAndDrop();
}

// Create Task DOM Element
function createTaskElement(task) {
    const div = document.createElement('div');
    div.className = `task-card ${task.completed ? 'completed' : ''}`;
    div.draggable = true;
    div.dataset.id = task.id;
    
    div.innerHTML = `
        <div class="task-check" onclick="toggleTask('${task.id}')">
            <i class="fa-solid fa-check"></i>
        </div>
        <div class="task-info">
            <span class="task-title">${task.title}</span>
            <p class="task-desc">${task.desc}</p>
            <div class="task-meta">
                <span class="meta-item"><i class="fa-solid fa-tag"></i> ${task.category}</span>
                <span class="priority-tag priority-${task.priority}">${task.priority}</span>
            </div>
        </div>
        <div class="task-actions">
            <button class="action-btn" onclick="editTask('${task.id}')"><i class="fa-solid fa-pen"></i></button>
            <button class="action-btn" onclick="deleteTask('${task.id}')"><i class="fa-solid fa-trash"></i></button>
        </div>
    `;

    return div;
}

// Actions
function saveTask() {
    const id = document.getElementById('edit-task-id').value;
    const title = document.getElementById('task-title').value;
    const desc = document.getElementById('task-desc').value;
    const category = document.getElementById('task-category').value;
    const priority = document.getElementById('task-priority').value;

    if (id) {
        // Edit existing
        const index = tasks.findIndex(t => t.id === id);
        tasks[index] = { ...tasks[index], title, desc, category, priority };
    } else {
        // Add new
        const newTask = {
            id: Date.now().toString(),
            title,
            desc,
            category,
            priority,
            completed: false,
            order: tasks.length
        };
        tasks.push(newTask);
    }

    syncWithStorage();
    renderTasks();
    taskModal.classList.remove('active');
}

function toggleTask(id) {
    const index = tasks.findIndex(t => t.id === id);
    tasks[index].completed = !tasks[index].completed;
    syncWithStorage();
    renderTasks();
}

function deleteTask(id) {
    taskIdToDelete = id;
    confirmModal.classList.add('active');
}

function editTask(id) {
    const task = tasks.find(t => t.id === id);
    if (!task) return;

    document.getElementById('modal-title').innerText = 'Edit Task';
    document.getElementById('edit-task-id').value = task.id;
    document.getElementById('task-title').value = task.title;
    document.getElementById('task-desc').value = task.desc;
    document.getElementById('task-category').value = task.category;
    document.getElementById('task-priority').value = task.priority;

    taskModal.classList.add('active');
}

function syncWithStorage() {
    localStorage.setItem('todo_v5_tasks', JSON.stringify(tasks));
}

// Drag and Drop Logic
function setupDragAndDrop() {
    const cards = document.querySelectorAll('.task-card');
    const container = document.getElementById('task-list-container');

    cards.forEach(card => {
        card.addEventListener('dragstart', () => {
            card.classList.add('dragging');
        });

        card.addEventListener('dragend', () => {
            card.classList.remove('dragging');
            
            // Update order in state
            const newOrder = Array.from(container.querySelectorAll('.task-card')).map(el => el.dataset.id);
            tasks.forEach(task => {
                task.order = newOrder.indexOf(task.id);
            });
            syncWithStorage();
        });
    });

    container.addEventListener('dragover', (e) => {
        e.preventDefault();
        const dragging = document.querySelector('.dragging');
        const afterElement = getDragAfterElement(container, e.clientY);
        if (afterElement == null) {
            container.appendChild(dragging);
        } else {
            container.insertBefore(dragging, afterElement);
        }
    });
}

function getDragAfterElement(container, y) {
    const draggableElements = [...container.querySelectorAll('.task-card:not(.dragging)')];

    return draggableElements.reduce((closest, child) => {
        const box = child.getBoundingClientRect();
        const offset = y - box.top - box.height / 2;
        if (offset < 0 && offset > closest.offset) {
            return { offset: offset, element: child };
        } else {
            return closest;
        }
    }, { offset: Number.NEGATIVE_INFINITY }).element;
}
