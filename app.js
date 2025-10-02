// Expense Tracker App - All functionality in one file for simplicity

class ExpenseStore {
  constructor() {
    this.storageKey = 'expense-tracker-data';
    this.expenses = this.loadFromStorage();
  }

  // Generate UUID for new expenses
  generateId() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
      const r = Math.random() * 16 | 0;
      const v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  }

  // Load expenses from localStorage
  loadFromStorage() {
    try {
      const data = localStorage.getItem(this.storageKey);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Error loading expenses from storage:', error);
      return [];
    }
  }

  // Save expenses to localStorage
  saveToStorage() {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(this.expenses));
    } catch (error) {
      console.error('Error saving expenses to storage:', error);
      alert('Error saving data. Storage might be full.');
    }
  }

  // Add new expense
  addExpense(expenseData) {
    const expense = {
      id: this.generateId(),
      date: expenseData.date,
      category: expenseData.category,
      description: expenseData.description || '',
      amount: parseFloat(expenseData.amount),
      method: expenseData.method || '',
      notes: expenseData.notes || '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    this.expenses.push(expense);
    this.saveToStorage();
    return expense;
  }

  // Update existing expense
  updateExpense(id, updates) {
    const index = this.expenses.findIndex(exp => exp.id === id);
    if (index === -1) return false;

    this.expenses[index] = {
      ...this.expenses[index],
      ...updates,
      updatedAt: new Date().toISOString()
    };

    this.saveToStorage();
    return this.expenses[index];
  }

  // Delete expense
  deleteExpense(id) {
    const index = this.expenses.findIndex(exp => exp.id === id);
    if (index === -1) return false;

    this.expenses.splice(index, 1);
    this.saveToStorage();
    return true;
  }

  // Get all expenses
  getAllExpenses() {
    return [...this.expenses];
  }

  // Get filtered expenses
  getFilteredExpenses(filters) {
    let filtered = [...this.expenses];

    // Date range filter
    if (filters.fromDate) {
      filtered = filtered.filter(exp => exp.date >= filters.fromDate);
    }
    if (filters.toDate) {
      filtered = filtered.filter(exp => exp.date <= filters.toDate);
    }

    // Category filter
    if (filters.category) {
      filtered = filtered.filter(exp => exp.category === filters.category);
    }

    // Search filter (description, notes, method)
    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      filtered = filtered.filter(exp => 
        exp.description.toLowerCase().includes(searchLower) ||
        exp.notes.toLowerCase().includes(searchLower) ||
        exp.method.toLowerCase().includes(searchLower)
      );
    }

    // Sort by date (most recent first)
    filtered.sort((a, b) => new Date(b.date) - new Date(a.date));

    return filtered;
  }

  // Clear all expenses
  clearAll() {
    this.expenses = [];
    this.saveToStorage();
  }

  // Import expenses from JSON
  importFromJSON(jsonData) {
    try {
      const importedExpenses = Array.isArray(jsonData) ? jsonData : JSON.parse(jsonData);
      
      if (!Array.isArray(importedExpenses)) {
        throw new Error('Invalid data format');
      }

      let imported = 0;
      let skipped = 0;

      importedExpenses.forEach(expense => {
        // Validate required fields
        if (!expense.date || !expense.category || expense.amount === undefined) {
          skipped++;
          return;
        }

        // Check for duplicates (same date, category, amount, description)
        const isDuplicate = this.expenses.some(existing => 
          existing.date === expense.date &&
          existing.category === expense.category &&
          existing.amount === parseFloat(expense.amount) &&
          existing.description === (expense.description || '')
        );

        if (isDuplicate) {
          skipped++;
          return;
        }

        // Add expense
        this.addExpense({
          date: expense.date,
          category: expense.category,
          description: expense.description || '',
          amount: expense.amount,
          method: expense.method || '',
          notes: expense.notes || ''
        });
        imported++;
      });

      return { imported, skipped };
    } catch (error) {
      throw new Error('Invalid JSON format: ' + error.message);
    }
  }
}

// Application Controller
class ExpenseApp {
  constructor() {
    this.store = new ExpenseStore();
    this.currentFilters = {};
    this.editingId = null;

    this.initializeElements();
    this.attachEventListeners();
    this.setDefaultDate();
    this.render();
  }

  // Initialize DOM elements
  initializeElements() {
    // Form elements
    this.form = document.getElementById('expense-form');
    this.dateInput = document.getElementById('date');
    this.categoryInput = document.getElementById('category');
    this.descriptionInput = document.getElementById('description');
    this.amountInput = document.getElementById('amount');
    this.methodInput = document.getElementById('method');
    this.notesInput = document.getElementById('notes');

    // Filter elements
    this.filterFrom = document.getElementById('filter-from');
    this.filterTo = document.getElementById('filter-to');
    this.filterCategory = document.getElementById('filter-category');
    this.filterSearch = document.getElementById('filter-search');
    this.clearFiltersBtn = document.getElementById('clear-filters');

    // Table elements
    this.expensesTbody = document.getElementById('expenses-tbody');

    // Summary elements
    this.summaryTotal = document.getElementById('summary-total');
    this.summaryCount = document.getElementById('summary-count');
    this.summaryByCategory = document.getElementById('summary-by-category');

    // Action buttons
    this.exportJsonBtn = document.getElementById('export-json');
    this.exportCsvBtn = document.getElementById('export-csv');
    this.importJsonInput = document.getElementById('import-json');
    this.clearAllBtn = document.getElementById('clear-all');
  }

  // Attach event listeners
  attachEventListeners() {
    // Form submission
    this.form.addEventListener('submit', (e) => this.handleFormSubmit(e));
    this.form.addEventListener('reset', () => this.handleFormReset());

    // Filter changes
    this.filterFrom.addEventListener('change', () => this.handleFilterChange());
    this.filterTo.addEventListener('change', () => this.handleFilterChange());
    this.filterCategory.addEventListener('change', () => this.handleFilterChange());
    this.filterSearch.addEventListener('input', () => this.handleFilterChange());
    this.clearFiltersBtn.addEventListener('click', () => this.handleClearFilters());

    // Export/Import
    this.exportJsonBtn.addEventListener('click', () => this.handleExportJson());
    this.exportCsvBtn.addEventListener('click', () => this.handleExportCsv());
    this.importJsonInput.addEventListener('change', (e) => this.handleImportJson(e));
    this.clearAllBtn.addEventListener('click', () => this.handleClearAll());
  }

  // Set default date to today
  setDefaultDate() {
    const today = new Date().toISOString().split('T')[0];
    this.dateInput.value = today;
  }

  // Handle form submission
  handleFormSubmit(e) {
    e.preventDefault();

    // Basic validation
    if (!this.dateInput.value || !this.categoryInput.value || !this.amountInput.value) {
      alert('Please fill in required fields (Date, Category, Amount)');
      return;
    }

    const expenseData = {
      date: this.dateInput.value,
      category: this.categoryInput.value,
      description: this.descriptionInput.value,
      amount: this.amountInput.value,
      method: this.methodInput.value,
      notes: this.notesInput.value
    };

    try {
      this.store.addExpense(expenseData);
      this.form.reset();
      this.setDefaultDate();
      this.render();
      
      // Show success feedback
      this.showFeedback('Expense added successfully!', 'success');
    } catch (error) {
      console.error('Error adding expense:', error);
      alert('Error adding expense. Please try again.');
    }
  }

  // Handle form reset
  handleFormReset() {
    setTimeout(() => this.setDefaultDate(), 0);
  }

  // Handle filter changes
  handleFilterChange() {
    this.currentFilters = {
      fromDate: this.filterFrom.value,
      toDate: this.filterTo.value,
      category: this.filterCategory.value,
      search: this.filterSearch.value.trim()
    };

    this.render();
  }

  // Handle clear filters
  handleClearFilters() {
    this.filterFrom.value = '';
    this.filterTo.value = '';
    this.filterCategory.value = '';
    this.filterSearch.value = '';
    this.currentFilters = {};
    this.render();
  }

  // Handle inline editing
  handleInlineEdit(id, field, currentValue) {
    if (this.editingId) return; // Only one edit at a time

    this.editingId = id;
    const cell = event.target;
    const input = document.createElement('input');
    
    input.className = 'edit-input';
    input.value = currentValue;
    
    if (field === 'amount') {
      input.type = 'number';
      input.step = '0.01';
      input.min = '0.01';
    } else if (field === 'date') {
      input.type = 'date';
    }

    const saveEdit = () => {
      const newValue = input.value.trim();
      
      if (field === 'amount' && (!newValue || parseFloat(newValue) <= 0)) {
        alert('Amount must be greater than 0');
        return;
      }

      if (field === 'date' && !newValue) {
        alert('Date is required');
        return;
      }

      const updates = {};
      updates[field] = field === 'amount' ? parseFloat(newValue) : newValue;

      this.store.updateExpense(id, updates);
      this.editingId = null;
      this.render();
      this.showFeedback('Expense updated!', 'success');
    };

    const cancelEdit = () => {
      this.editingId = null;
      this.render();
    };

    input.addEventListener('blur', saveEdit);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') saveEdit();
      if (e.key === 'Escape') cancelEdit();
    });

    cell.innerHTML = '';
    cell.appendChild(input);
    input.focus();
    input.select();
  }

  // Handle expense deletion
  handleDeleteExpense(id) {
    if (!confirm('Are you sure you want to delete this expense?')) return;

    try {
      this.store.deleteExpense(id);
      this.render();
      this.showFeedback('Expense deleted!', 'success');
    } catch (error) {
      console.error('Error deleting expense:', error);
      alert('Error deleting expense. Please try again.');
    }
  }

  // Handle JSON export
  handleExportJson() {
    const expenses = this.store.getFilteredExpenses(this.currentFilters);
    const dataStr = JSON.stringify(expenses, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `expenses-${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    
    this.showFeedback('JSON exported successfully!', 'success');
  }

  // Handle CSV export
  handleExportCsv() {
    const expenses = this.store.getFilteredExpenses(this.currentFilters);
    
    if (expenses.length === 0) {
      alert('No expenses to export');
      return;
    }

    const headers = ['Date', 'Category', 'Description', 'Amount', 'Method', 'Notes'];
    const csvContent = [
      headers.join(','),
      ...expenses.map(exp => [
        exp.date,
        `"${exp.category}"`,
        `"${exp.description.replace(/"/g, '""')}"`,
        exp.amount,
        `"${exp.method.replace(/"/g, '""')}"`,
        `"${exp.notes.replace(/"/g, '""')}"`
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `expenses-${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    
    this.showFeedback('CSV exported successfully!', 'success');
  }

  // Handle JSON import
  handleImportJson(e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const result = this.store.importFromJSON(event.target.result);
        this.render();
        
        let message = `Import completed! ${result.imported} expenses imported`;
        if (result.skipped > 0) {
          message += `, ${result.skipped} skipped (duplicates or invalid data)`;
        }
        
        this.showFeedback(message, 'success');
      } catch (error) {
        console.error('Import error:', error);
        alert('Error importing file: ' + error.message);
      }
    };

    reader.readAsText(file);
    e.target.value = ''; // Reset file input
  }

  // Handle clear all expenses
  handleClearAll() {
    const count = this.store.getAllExpenses().length;
    if (count === 0) {
      alert('No expenses to clear');
      return;
    }

    if (!confirm(`Are you sure you want to delete all ${count} expenses? This cannot be undone.`)) return;

    this.store.clearAll();
    this.render();
    this.showFeedback('All expenses cleared!', 'success');
  }

  // Render the application
  render() {
    this.renderExpensesList();
    this.renderSummary();
  }

  // Render expenses list
  renderExpensesList() {
    const expenses = this.store.getFilteredExpenses(this.currentFilters);
    
    if (expenses.length === 0) {
      this.expensesTbody.innerHTML = `
        <tr>
          <td colspan="7" class="text-center empty-state">
            <div class="empty-state-icon">📝</div>
            <div>No expenses found</div>
            <small>Add your first expense or adjust your filters</small>
          </td>
        </tr>
      `;
      return;
    }

    this.expensesTbody.innerHTML = expenses.map(expense => `
      <tr>
        <td>
          <span class="editable" onclick="app.handleInlineEdit('${expense.id}', 'date', '${expense.date}')">
            ${this.formatDate(expense.date)}
          </span>
        </td>
        <td>
          <span class="editable" onclick="app.handleInlineEdit('${expense.id}', 'category', '${expense.category}')">
            ${this.escapeHtml(expense.category)}
          </span>
        </td>
        <td>
          <span class="editable" onclick="app.handleInlineEdit('${expense.id}', 'description', '${expense.description}')">
            ${this.escapeHtml(expense.description) || '<em>No description</em>'}
          </span>
        </td>
        <td class="amount">
          <span class="editable" onclick="app.handleInlineEdit('${expense.id}', 'amount', '${expense.amount}')">
            ${this.formatCurrency(expense.amount)}
          </span>
        </td>
        <td>
          <span class="editable" onclick="app.handleInlineEdit('${expense.id}', 'method', '${expense.method}')">
            ${this.escapeHtml(expense.method) || '<em>Not specified</em>'}
          </span>
        </td>
        <td>
          <span class="editable" onclick="app.handleInlineEdit('${expense.id}', 'notes', '${expense.notes}')">
            ${this.escapeHtml(expense.notes) || '<em>No notes</em>'}
          </span>
        </td>
        <td>
          <button class="btn danger" onclick="app.handleDeleteExpense('${expense.id}')" title="Delete expense">
            🗑️
          </button>
        </td>
      </tr>
    `).join('');
  }

  // Render summary
  renderSummary() {
    const expenses = this.store.getFilteredExpenses(this.currentFilters);
    const total = expenses.reduce((sum, exp) => sum + exp.amount, 0);
    const count = expenses.length;

    // Total and count
    this.summaryTotal.textContent = this.formatCurrency(total);
    this.summaryCount.textContent = count.toLocaleString();

    // By category
    const byCategory = expenses.reduce((acc, exp) => {
      acc[exp.category] = (acc[exp.category] || 0) + exp.amount;
      return acc;
    }, {});

    const sortedCategories = Object.entries(byCategory)
      .sort(([,a], [,b]) => b - a);

    this.summaryByCategory.innerHTML = sortedCategories.length === 0 
      ? '<em>No expenses</em>'
      : sortedCategories.map(([category, amount]) => `
          <div class="summary-category">
            <span class="summary-category-name">${this.escapeHtml(category)}</span>
            <span class="summary-category-amount">${this.formatCurrency(amount)}</span>
          </div>
        `).join('');
  }

  // Show feedback message
  showFeedback(message, type = 'info') {
    // Simple feedback - you could enhance this with a toast notification
    console.log(`${type.toUpperCase()}: ${message}`);
    
    // For now, we'll just log to console, but you could add a toast notification here
    if (type === 'success') {
      // Could add a temporary success message to the UI
    }
  }

  // Utility functions
  formatCurrency(amount) {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  }

  formatDate(dateStr) {
    const date = new Date(dateStr + 'T00:00:00'); // Ensure local timezone
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  }

  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }
}

// Initialize the application when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  window.app = new ExpenseApp();
});
