// Application Architecture
const App = {
    // 1. State Management
    data: {
        transactions: [],
        budget: 0,
        currency: '₹'
    },
    categories: {
        expense: ['Food', 'Transport', 'Shopping', 'Bills', 'Entertainment', 'Education', 'Healthcare', 'Travel', 'Others'],
        income: ['Salary', 'Freelance', 'Investments', 'Gifts', 'Others']
    },

    // 2. Initialization
    init() {
        this.data.transactions = JSON.parse(localStorage.getItem('nexTransactions')) || [];
        this.data.budget = parseFloat(localStorage.getItem('nexBudget')) || 0;
        
        // Setup Event Listeners
        this.bindEvents();
        
        // Setup UI
        document.getElementById('currentDate').innerText = new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
        this.ui.updateAll();
    },

    bindEvents() {
        // Navigation
        document.querySelectorAll('.nav-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.ui.switchTab(e.currentTarget.dataset.target));
        });

        // Theme
        document.getElementById('themeToggleBtn').addEventListener('click', () => this.ui.toggleTheme());

        // Form Submission
        document.getElementById('transactionForm').addEventListener('submit', (e) => this.logic.saveTransaction(e));

        // Filters
        document.getElementById('searchInput').addEventListener('input', () => this.ui.renderTransactionsList());
        document.getElementById('filterCategory').addEventListener('change', () => this.ui.renderTransactionsList());
        
        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.ctrlKey && e.key === 'e') { e.preventDefault(); this.ui.openModal('expense'); }
            if (e.ctrlKey && e.key === 'i') { e.preventDefault(); this.ui.openModal('income'); }
            if (e.key === 'Escape') { this.ui.closeModal(); }
        });
    },

    // 3. Business Logic
    logic: {
        saveTransaction(e) {
            e.preventDefault();
            const type = document.getElementById('transType').value;
            const amount = parseFloat(document.getElementById('amount').value);
            const category = document.getElementById('category').value;
            const date = document.getElementById('date').value;
            const notes = document.getElementById('notes').value;

            if (!amount || !category || !date) return App.ui.showToast('Please fill all required fields', 'error');

            const transaction = {
                id: Date.now().toString(),
                type, amount, category, date, notes
            };

            App.data.transactions.unshift(transaction);
            App.logic.persistData();
            App.ui.closeModal();
            App.ui.updateAll();
            App.ui.showToast(`${type} added successfully!`, 'success');
        },

        deleteTransaction(id) {
            if(confirm("Are you sure you want to delete this transaction?")) {
                App.data.transactions = App.data.transactions.filter(t => t.id !== id);
                App.logic.persistData();
                App.ui.updateAll();
                App.ui.showToast('Transaction deleted', 'success');
            }
        },

        setBudget() {
            const budget = parseFloat(document.getElementById('budgetInput').value);
            if (budget > 0) {
                App.data.budget = budget;
                localStorage.setItem('nexBudget', budget);
                App.ui.updateBudget();
                App.ui.showToast('Budget updated successfully!', 'success');
            }
        },

        persistData() {
            localStorage.setItem('nexTransactions', JSON.stringify(App.data.transactions));
        },

        calculateTotals() {
            const income = App.data.transactions.filter(t => t.type === 'income').reduce((acc, t) => acc + t.amount, 0);
            const expense = App.data.transactions.filter(t => t.type === 'expense').reduce((acc, t) => acc + t.amount, 0);
            return { income, expense, balance: income - expense };
        }
    },

    // 4. UI Controllers
    ui: {
        updateAll() {
            this.updateCards();
            this.renderRecent();
            this.renderTransactionsList();
            this.updateBudget();
            this.drawChart();
        },

        switchTab(targetId) {
            document.querySelectorAll('.view-section').forEach(sec => sec.classList.remove('active'));
            document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));
            
            document.getElementById(targetId).classList.add('active');
            document.querySelector(`[data-target="${targetId}"]`).classList.add('active');
        },

        toggleTheme() {
            const body = document.body;
            body.classList.toggle('dark-mode');
            const icon = document.querySelector('#themeToggleBtn i');
            icon.className = body.classList.contains('dark-mode') ? 'ri-sun-line' : 'ri-moon-line';
            this.drawChart(); // Redraw chart for new color theme
        },

        openModal(type) {
            document.getElementById('transactionModal').classList.add('active');
            document.getElementById('modalTitle').innerText = `Add ${type.charAt(0).toUpperCase() + type.slice(1)}`;
            document.getElementById('transType').value = type;
            document.getElementById('date').valueAsDate = new Date();
            
            const select = document.getElementById('category');
            select.innerHTML = '';
            App.categories[type].forEach(cat => {
                select.innerHTML += `<option value="${cat}">${cat}</option>`;
            });
        },

        closeModal() {
            document.getElementById('transactionModal').classList.remove('active');
            document.getElementById('transactionForm').reset();
        },

        updateCards() {
            const totals = App.logic.calculateTotals();
            const format = (num) => `${App.data.currency}${num.toFixed(2)}`;
            
            document.getElementById('totalBalance').innerText = format(totals.balance);
            document.getElementById('totalIncome').innerText = format(totals.income);
            document.getElementById('totalExpense').innerText = format(totals.expense);
            document.getElementById('monthlySavings').innerText = format(totals.income - totals.expense);
        },

        renderRecent() {
            const list = document.getElementById('recentList');
            list.innerHTML = '';
            const recent = App.data.transactions.slice(0, 5);
            
            if(recent.length === 0) list.innerHTML = '<p class="empty-state">No recent transactions</p>';
            
            recent.forEach(t => list.innerHTML += this.generateTransactionHTML(t));
        },

        renderTransactionsList() {
            const list = document.getElementById('fullTransactionList');
            const search = document.getElementById('searchInput').value.toLowerCase();
            const category = document.getElementById('filterCategory').value;
            
            list.innerHTML = '';
            
            let filtered = App.data.transactions.filter(t => {
                const matchSearch = t.notes.toLowerCase().includes(search) || t.category.toLowerCase().includes(search);
                const matchCat = category === 'All' || t.category === category;
                return matchSearch && matchCat;
            });

            if(filtered.length === 0) list.innerHTML = '<p class="empty-state">No transactions found</p>';
            
            filtered.forEach(t => list.innerHTML += this.generateTransactionHTML(t));
        },

        generateTransactionHTML(t) {
            const isIncome = t.type === 'income';
            return `
                <li class="transaction-item">
                    <div class="t-info">
                        <h4>${t.category}</h4>
                        <p>${t.date} ${t.notes ? `• ${t.notes}` : ''}</p>
                    </div>
                    <div class="t-amount ${t.type}">
                        ${isIncome ? '+' : '-'}${App.data.currency}${t.amount.toFixed(2)}
                        <button class="del-btn" onclick="App.logic.deleteTransaction('${t.id}')"><i class="ri-delete-bin-line"></i></button>
                    </div>
                </li>
            `;
        },

        updateBudget() {
            document.getElementById('budgetInput').value = App.data.budget;
            const expenses = App.logic.calculateTotals().expense;
            const percentage = App.data.budget > 0 ? Math.min((expenses / App.data.budget) * 100, 100) : 0;
            
            const fill = document.getElementById('budgetFill');
            fill.style.width = `${percentage}%`;
            
            if (percentage > 90) fill.style.background = 'var(--danger)';
            else if (percentage > 70) fill.style.background = '#f39c12';
            else fill.style.background = 'var(--success)';

            document.getElementById('budgetStatusText').innerText = `${percentage.toFixed(1)}% Used (${App.data.currency}${expenses.toFixed(2)} / ${App.data.currency}${App.data.budget.toFixed(2)})`;
            
            const health = document.getElementById('healthScore');
            if(percentage > 100) { health.innerText = "Over budget!"; health.style.color = "var(--danger)"; }
            else { health.innerText = "Budget on track"; health.style.color = "var(--success)"; }
        },

        drawChart() {
            const canvas = document.getElementById('expenseChart');
            const ctx = canvas.getContext('2d');
            const emptyState = document.getElementById('emptyChart');
            
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            
            const expenses = App.data.transactions.filter(t => t.type === 'expense');
            if (expenses.length === 0) {
                canvas.classList.add('hidden');
                emptyState.classList.remove('hidden');
                return;
            }
            
            canvas.classList.remove('hidden');
            emptyState.classList.add('hidden');

            const categoryTotals = {};
            expenses.forEach(t => {
                categoryTotals[t.category] = (categoryTotals[t.category] || 0) + t.amount;
            });

            const total = Object.values(categoryTotals).reduce((a, b) => a + b, 0);
            let startAngle = 0;
            const colors = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEEAD', '#D4A5A5', '#9B59B6', '#3498DB'];
            
            let colorIndex = 0;
            for (const category in categoryTotals) {
                const sliceAngle = (categoryTotals[category] / total) * 2 * Math.PI;
                ctx.beginPath();
                ctx.moveTo(150, 150);
                ctx.arc(150, 150, 130, startAngle, startAngle + sliceAngle);
                ctx.closePath();
                ctx.fillStyle = colors[colorIndex % colors.length];
                ctx.fill();
                
                // Draw Label
                const labelAngle = startAngle + (sliceAngle / 2);
                const labelX = 150 + Math.cos(labelAngle) * 90;
                const labelY = 150 + Math.sin(labelAngle) * 90;
                
                ctx.fillStyle = '#fff';
                ctx.font = '12px Inter';
                ctx.textAlign = 'center';
                const percent = Math.round((categoryTotals[category] / total) * 100);
                if (percent > 5) {
                    ctx.fillText(`${category} ${percent}%`, labelX, labelY);
                }
                
                startAngle += sliceAngle;
                colorIndex++;
            }
        },

        showToast(msg, type = 'success') {
            const container = document.getElementById('toastContainer');
            const toast = document.createElement('div');
            toast.className = 'toast';
            toast.innerText = msg;
            toast.style.background = type === 'success' ? 'var(--success)' : 'var(--danger)';
            container.appendChild(toast);
            setTimeout(() => toast.remove(), 3000);
        }
    },

    // 5. Utilities
    exportData() {
        const dataStr = JSON.stringify(this.data);
        const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
        const exportFileDefaultName = 'NexFinance_Export.json';
        
        let linkElement = document.createElement('a');
        linkElement.setAttribute('href', dataUri);
        linkElement.setAttribute('download', exportFileDefaultName);
        linkElement.click();
    }
};

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => App.init());