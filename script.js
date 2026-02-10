// 任务管理应用
class TaskManager {
    constructor() {
        this.tasks = JSON.parse(localStorage.getItem('tasks')) || [];
        this.currentFilter = 'all';
        this.init();
    }

    init() {
        this.bindEvents();
        this.updateCurrentTime();
        this.renderTasks();
        this.startTaskChecker();
        
        // 设置默认日期为今天
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('taskDate').value = today;
    }

    bindEvents() {
        // 表单提交
        document.getElementById('taskForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addTask();
        });

        // 编辑表单提交
        document.getElementById('editForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveEdit();
        });

        // 模态框关闭
        document.getElementById('modalClose').addEventListener('click', () => {
            this.closeModal();
        });

        document.getElementById('cancelEdit').addEventListener('click', () => {
            this.closeModal();
        });

        // 点击模态框背景关闭
        document.getElementById('editModal').addEventListener('click', (e) => {
            if (e.target.id === 'editModal') {
                this.closeModal();
            }
        });

        // 过滤器切换
        document.querySelectorAll('.filter-tab').forEach(tab => {
            tab.addEventListener('click', (e) => {
                this.setFilter(e.target.dataset.filter);
            });
        });

        // 键盘快捷键
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.closeModal();
            }
        });
    }

    updateCurrentTime() {
        const updateTime = () => {
            const now = new Date();
            const options = { 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric',
                hour: '2-digit', 
                minute: '2-digit', 
                second: '2-digit',
                weekday: 'long'
            };
            document.getElementById('currentTime').textContent = 
                now.toLocaleDateString('zh-CN', options);
        };

        updateTime();
        setInterval(updateTime, 1000);
    }

    addTask() {
        const title = document.getElementById('taskTitle').value.trim();
        const description = document.getElementById('taskDescription').value.trim();
        const date = document.getElementById('taskDate').value;
        const time = document.getElementById('taskTime').value;
        const priority = document.getElementById('priority').value;

        if (!title || !date || !time) {
            this.showNotification('请填写所有必填字段', 'error');
            return;
        }

        const task = {
            id: Date.now().toString(),
            title,
            description,
            datetime: new Date(`${date}T${time}`).getTime(),
            priority,
            completed: false,
            createdAt: Date.now()
        };

        this.tasks.unshift(task);
        this.saveTasks();
        this.renderTasks();
        this.resetForm();
        this.showNotification('任务添加成功！', 'success');
    }

    resetForm() {
        document.getElementById('taskForm').reset();
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('taskDate').value = today;
    }

    editTask(taskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (!task) return;

        const datetime = new Date(task.datetime);
        
        document.getElementById('editTaskId').value = task.id;
        document.getElementById('editTaskTitle').value = task.title;
        document.getElementById('editTaskDescription').value = task.description;
        document.getElementById('editTaskDate').value = datetime.toISOString().split('T')[0];
        document.getElementById('editTaskTime').value = datetime.toTimeString().slice(0, 5);
        document.getElementById('editPriority').value = task.priority;

        this.openModal();
    }

    saveEdit() {
        const taskId = document.getElementById('editTaskId').value;
        const taskIndex = this.tasks.findIndex(t => t.id === taskId);
        
        if (taskIndex === -1) return;

        const title = document.getElementById('editTaskTitle').value.trim();
        const description = document.getElementById('editTaskDescription').value.trim();
        const date = document.getElementById('editTaskDate').value;
        const time = document.getElementById('editTaskTime').value;
        const priority = document.getElementById('editPriority').value;

        if (!title || !date || !time) {
            this.showNotification('请填写所有必填字段', 'error');
            return;
        }

        this.tasks[taskIndex] = {
            ...this.tasks[taskIndex],
            title,
            description,
            datetime: new Date(`${date}T${time}`).getTime(),
            priority
        };

        this.saveTasks();
        this.renderTasks();
        this.closeModal();
        this.showNotification('任务更新成功！', 'success');
    }

    deleteTask(taskId) {
        if (confirm('确定要删除这个任务吗？')) {
            this.tasks = this.tasks.filter(t => t.id !== taskId);
            this.saveTasks();
            this.renderTasks();
            this.showNotification('任务已删除', 'info');
        }
    }

    toggleTask(taskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (task) {
            task.completed = !task.completed;
            this.saveTasks();
            this.renderTasks();
            
            const message = task.completed ? '任务已完成！' : '任务已重新标记为待完成';
            this.showNotification(message, 'success');
        }
    }

    setFilter(filter) {
        this.currentFilter = filter;
        
        // 更新激活状态
        document.querySelectorAll('.filter-tab').forEach(tab => {
            tab.classList.remove('active');
        });
        document.querySelector(`[data-filter="${filter}"]`).classList.add('active');
        
        this.renderTasks();
    }

    getFilteredTasks() {
        switch (this.currentFilter) {
            case 'pending':
                return this.tasks.filter(task => !task.completed);
            case 'completed':
                return this.tasks.filter(task => task.completed);
            default:
                return this.tasks;
        }
    }

    renderTasks() {
        const container = document.getElementById('tasksContainer');
        const filteredTasks = this.getFilteredTasks();

        if (filteredTasks.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">📝</div>
                    <h3>暂无任务</h3>
                    <p>${this.currentFilter === 'all' ? '点击"添加任务"开始记录您的重要事务' : 
                       this.currentFilter === 'pending' ? '没有待完成的任务' : 
                       '没有已完成的任务'}</p>
                </div>
            `;
            return;
        }

        container.innerHTML = filteredTasks.map(task => this.createTaskHTML(task)).join('');
        
        // 绑定事件
        filteredTasks.forEach(task => {
            const taskElement = document.querySelector(`[data-task-id="${task.id}"]`);
            if (taskElement) {
                taskElement.querySelector('.task-action.edit').addEventListener('click', () => {
                    this.editTask(task.id);
                });
                taskElement.querySelector('.task-action.delete').addEventListener('click', () => {
                    this.deleteTask(task.id);
                });
                taskElement.querySelector('.task-checkbox').addEventListener('change', () => {
                    this.toggleTask(task.id);
                });
            }
        });
    }

    createTaskHTML(task) {
        const datetime = new Date(task.datetime);
        const now = new Date();
        const timeDiff = task.datetime - now.getTime();
        const isOverdue = !task.completed && timeDiff < 0;
        
        const priorityText = {
            'high': '高',
            'medium': '中', 
            'low': '低'
        }[task.priority];

        const priorityClass = `priority-${task.priority}`;

        return `
            <div class="task-item ${task.completed ? 'completed' : ''} ${isOverdue ? 'overdue' : ''}" data-task-id="${task.id}">
                <div class="task-header">
                    <div class="task-info">
                        <div class="task-title">
                            <input type="checkbox" class="task-checkbox" ${task.completed ? 'checked' : ''}>
                            ${task.title}
                        </div>
                        <span class="task-priority ${priorityClass}">${priorityText}</span>
                    </div>
                </div>
                ${task.description ? `<div class="task-description">${task.description}</div>` : ''}
                <div class="task-meta">
                    <div class="task-datetime">
                        <span>📅 ${datetime.toLocaleDateString('zh-CN')}</span>
                        <span>🕐 ${datetime.toLocaleTimeString('zh-CN', {hour: '2-digit', minute:'2-digit'})}</span>
                        ${isOverdue ? '<span style="color: #e53e3e;">⏰ 已过期</span>' : 
                         timeDiff < 3600000 && !task.completed ? '<span style="color: #d69e2e;">⚠️ 即将到期</span>' : ''}
                    </div>
                    <div class="task-actions">
                        <button class="task-action edit" title="编辑">✏️</button>
                        <button class="task-action delete" title="删除">🗑️</button>
                    </div>
                </div>
            </div>
        `;
    }

    openModal() {
        document.getElementById('editModal').classList.add('active');
        document.getElementById('editTaskTitle').focus();
    }

    closeModal() {
        document.getElementById('editModal').classList.remove('active');
        document.getElementById('editForm').reset();
    }

    showNotification(message, type = 'info') {
        const notification = document.getElementById('notification');
        const text = document.getElementById('notificationText');
        
        // 设置通知样式
        const styles = {
            'success': { background: '#48bb78', icon: '✅' },
            'error': { background: '#f56565', icon: '❌' },
            'info': { background: '#667eea', icon: 'ℹ️' }
        }[type] || styles.info;

        notification.style.background = styles.background;
        text.textContent = message;
        document.querySelector('.notification-icon').textContent = styles.icon;
        
        notification.classList.add('active');
        
        setTimeout(() => {
            notification.classList.remove('active');
        }, 3000);
    }

    startTaskChecker() {
        setInterval(() => {
            const now = new Date().getTime();
            this.tasks.forEach(task => {
                if (!task.completed && !task.notified) {
                    const timeDiff = task.datetime - now;
                    
                    // 提前5分钟提醒
                    if (timeDiff > 0 && timeDiff <= 300000) { // 5分钟
                        this.showNotification(`"${task.title}" 即将在5分钟内到期！`, 'info');
                        task.notified = true;
                        this.saveTasks();
                    }
                    
                    // 到期提醒
                    if (timeDiff <= 0) {
                        this.showNotification(`"${task.title}" 已到期！`, 'error');
                        task.notified = true;
                        this.saveTasks();
                    }
                }
            });
        }, 60000); // 每分钟检查一次
    }

    saveTasks() {
        localStorage.setItem('tasks', JSON.stringify(this.tasks));
    }

    // 统计功能
    getStats() {
        const total = this.tasks.length;
        const completed = this.tasks.filter(t => t.completed).length;
        const pending = total - completed;
        const overdue = this.tasks.filter(t => 
            !t.completed && new Date(t.datetime).getTime() < Date.now()
        ).length;

        return { total, completed, pending, overdue };
    }
}

// 初始化应用
document.addEventListener('DOMContentLoaded', () => {
    new TaskManager();
});

// 导出到全局作用域（用于调试）
window.TaskManager = TaskManager;