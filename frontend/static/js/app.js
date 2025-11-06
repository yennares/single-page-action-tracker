class DashboardApp {
    constructor() {
        this.actionItems = [];
        this.selectedItem = null;
        this.people = [];
        this.sections = [];
        this.statuses = [];
        this.shirtSizes = [];
        this.ragStatuses = [];
        this.init();
    }

    async init() {
        try {
            await this.loadInitialData();
            this.setupEventListeners();
            await this.loadAllItemsForSummary();
            this.populateSectionCards();
            await this.loadActionItems();
            this.autoSelectFirstRed();
        } catch (error) {
            console.error('Error initializing dashboard:', error);
        }
    }

    async loadInitialData() {
        const [peopleResponse, sectionsResponse, statusesResponse, shirtSizesResponse, ragStatusesResponse] = await Promise.all([
            fetch('/api/people'),
            fetch('/api/sections'),
            fetch('/api/statuses'),
            fetch('/api/shirt-sizes'),
            fetch('/api/rag-statuses')
        ]);

        this.people = await peopleResponse.json();
        this.sections = await sectionsResponse.json();
        this.statuses = await statusesResponse.json();
        this.shirtSizes = await shirtSizesResponse.json();
        this.ragStatuses = await ragStatusesResponse.json();

        this.populateFilters();
        this.populateNewItemForm();
        this.populateCommentAuthorSelector();
    }

    populateFilters() {
        const sectionFilter = document.getElementById('sectionFilter');
        const responsibleFilter = document.getElementById('responsibleFilter');

        // Populate sections in filters
        this.sections.forEach(section => {
            const option = document.createElement('option');
            option.value = section;
            option.textContent = section;
            sectionFilter.appendChild(option);
        });

        // Populate people
        this.people.forEach(person => {
            const option = document.createElement('option');
            option.value = person;
            option.textContent = person;
            responsibleFilter.appendChild(option);
        });
    }

    populateSectionCards() {
        const sectionCardsContainer = document.getElementById('sectionSummaryCards');
        if (!sectionCardsContainer) return;

        sectionCardsContainer.innerHTML = '';

        // Add "All" option first
        const allCard = document.createElement('div');
        allCard.className = 'summary-card section-card section-all selected';
        allCard.setAttribute('data-section', '');
        allCard.setAttribute('onclick', 'selectSectionFilter("")');
        allCard.innerHTML = `
            <div class="summary-content">
                <div class="summary-number" id="sectionAllCount">0</div>
                <div class="summary-label">All</div>
            </div>
        `;
        sectionCardsContainer.appendChild(allCard);

        // Add individual section cards
        this.sections.forEach(section => {
            const card = document.createElement('div');
            card.className = 'summary-card section-card';
            card.setAttribute('data-section', section);
            card.setAttribute('onclick', `selectSectionFilter('${section}')`);
            card.innerHTML = `
                <div class="summary-content">
                    <div class="summary-number" id="section${this.escapeForId(section)}Count">0</div>
                    <div class="summary-label">${this.escapeHtml(section)}</div>
                </div>
            `;
            sectionCardsContainer.appendChild(card);
        });
    }

    escapeForId(text) {
        return text.replace(/[^a-zA-Z0-9]/g, '');
    }

    populateNewItemForm() {
        // Populate sections dropdown
        const sectionSelect = document.getElementById('newSection');
        sectionSelect.innerHTML = '<option value="">Select Section</option>';
        this.sections.forEach(section => {
            const option = document.createElement('option');
            option.value = section;
            option.textContent = section;
            sectionSelect.appendChild(option);
        });

        // Populate responsible checkboxes
        const responsibleContainer = document.getElementById('newResponsible');
        responsibleContainer.innerHTML = '';

        this.people.forEach(person => {
            const div = document.createElement('div');
            div.className = 'checkbox-item';
            div.innerHTML = `
                <input type="checkbox" id="person_${person}" value="${person}">
                <label for="person_${person}">${person}</label>
            `;
            responsibleContainer.appendChild(div);
        });
    }

    populateCommentAuthorSelector() {
        const authorSelector = document.getElementById('commentAuthorSelector');
        authorSelector.innerHTML = '';

        this.people.forEach(person => {
            const card = document.createElement('div');
            card.className = 'author-card';
            card.textContent = person;
            card.setAttribute('data-author', person);
            card.addEventListener('click', () => this.selectCommentAuthor(card, person));
            authorSelector.appendChild(card);
        });
    }

    selectCommentAuthor(cardElement, author) {
        // Remove selection from all cards
        document.querySelectorAll('.author-card').forEach(card => {
            card.classList.remove('selected');
        });

        // Select clicked card
        cardElement.classList.add('selected');
        document.getElementById('selectedCommentAuthor').value = author;
    }

    setupEventListeners() {
        const newItemForm = document.getElementById('newItemForm');
        newItemForm.addEventListener('submit', (e) => this.handleNewItemSubmit(e));

        const editItemForm = document.getElementById('editItemForm');
        editItemForm.addEventListener('submit', (e) => this.handleEditItemSubmit(e));

        // Due date filter change handler
        const dueDateFilter = document.getElementById('dueDateFilter');
        dueDateFilter.addEventListener('change', () => {
            const customDateRange = document.getElementById('customDateRange');
            if (dueDateFilter.value === 'custom') {
                customDateRange.classList.remove('hidden');
            } else {
                customDateRange.classList.add('hidden');
            }
        });

        // Summary card click handlers
        this.setupSummaryCardHandlers();
    }

    setupSummaryCardHandlers() {
        // No click handlers needed - summary cards are now just for display
    }

    async loadAllItemsForSummary() {
        try {
            const response = await fetch('/api/action-items');
            this.allItems = await response.json();
            this.updateSummaryCounters();
        } catch (error) {
            console.error('Error loading all items for summary:', error);
        }
    }

    async loadActionItems() {
        try {
            const params = this.buildFilterParams();
            const response = await fetch(`/api/action-items?${params}`);
            this.actionItems = await response.json();
            this.prioritizeAndRenderItems();
            // Update summary counters with filtered items
            this.updateSummaryCounters();
        } catch (error) {
            console.error('Error loading action items:', error);
        }
    }

    buildFilterParams() {
        const params = new URLSearchParams();

        const searchFilter = document.getElementById('searchInput').value;
        const sectionFilter = document.getElementById('sectionFilter').value;
        const responsibleFilter = document.getElementById('responsibleFilter').value;
        const statusFilter = document.getElementById('statusFilter').value;
        const ragFilter = document.getElementById('ragFilter').value;
        const shirtSizeFilter = document.getElementById('shirtSizeFilter').value;
        const dueDateFilter = document.getElementById('dueDateFilter').value;

        if (searchFilter) params.append('search', searchFilter);
        if (sectionFilter) params.append('section', sectionFilter);
        if (responsibleFilter) params.append('responsible', responsibleFilter);
        if (statusFilter) params.append('status', statusFilter);
        if (ragFilter) params.append('rag_status', ragFilter);
        if (shirtSizeFilter) params.append('shirt_size', shirtSizeFilter);

        return params;
    }

    prioritizeAndRenderItems() {
        // Apply client-side due date filtering
        let filteredItems = this.filterByDueDate(this.actionItems);

        // Sort by priority: RAG (Red → Amber → Green) → Size (XXL → XL → L → M → S) → Due Date (earliest first)
        filteredItems.sort((a, b) => {
            // RAG priority
            const ragOrder = { 'Red': 0, 'Amber': 1, 'Green': 2 };
            const ragDiff = ragOrder[a.rag_status] - ragOrder[b.rag_status];
            if (ragDiff !== 0) return ragDiff;

            // Shirt size priority
            const sizeOrder = { 'XXL': 0, 'XL': 1, 'L': 2, 'M': 3, 'S': 4 };
            const sizeDiff = sizeOrder[a.shirt_size] - sizeOrder[b.shirt_size];
            if (sizeDiff !== 0) return sizeDiff;

            // Due date priority (earliest first, nulls last)
            if (a.due_date && b.due_date) {
                return this.parseDueDate(a.due_date) - this.parseDueDate(b.due_date);
            } else if (a.due_date) {
                return -1;
            } else if (b.due_date) {
                return 1;
            }
            return 0;
        });

        this.renderActionItemsList(filteredItems);
    }

    filterByDueDate(items) {
        const dueDateFilter = document.getElementById('dueDateFilter').value;
        if (!dueDateFilter) return items;

        const today = new Date();
        const startOfWeek = new Date(today);
        startOfWeek.setDate(today.getDate() - today.getDay());
        const endOfWeek = new Date(startOfWeek);
        endOfWeek.setDate(startOfWeek.getDate() + 6);
        const nextWeekStart = new Date(endOfWeek);
        nextWeekStart.setDate(endOfWeek.getDate() + 1);
        const nextWeekEnd = new Date(nextWeekStart);
        nextWeekEnd.setDate(nextWeekStart.getDate() + 6);

        return items.filter(item => {
            if (!item.due_date) return dueDateFilter === 'custom'; // Only show in custom if no date

            const itemDate = this.parseDueDate(item.due_date);

            switch (dueDateFilter) {
                case 'overdue':
                    return itemDate < today;
                case 'this_week':
                    return itemDate >= startOfWeek && itemDate <= endOfWeek;
                case 'next_week':
                    return itemDate >= nextWeekStart && itemDate <= nextWeekEnd;
                case 'custom':
                    const startDate = document.getElementById('startDate').value;
                    const endDate = document.getElementById('endDate').value;
                    if (startDate && endDate) {
                        const start = new Date(startDate);
                        const end = new Date(endDate);
                        return itemDate >= start && itemDate <= end;
                    }
                    return true;
                default:
                    return true;
            }
        });
    }

    parseDueDate(dateStr) {
        if (!dateStr) return null;
        const parts = dateStr.split('.');
        if (parts.length === 3) {
            const day = parseInt(parts[0]);
            const month = parseInt(parts[1]) - 1; // JavaScript months are 0-indexed
            const year = 2000 + parseInt(parts[2]);
            return new Date(year, month, day);
        }
        return null;
    }

    renderActionItemsList(items) {
        const container = document.getElementById('actionItemsList');

        if (items.length === 0) {
            container.innerHTML = '<div class="no-items" style="padding: 2rem; text-align: center; color: #6b7280;">No action items found.</div>';
            return;
        }

        container.innerHTML = items.map(item => {
            const dueDate = this.parseDueDate(item.due_date);
            const isOverdue = dueDate && dueDate < new Date();
            const isThisWeek = dueDate && this.isDateInCurrentWeek(dueDate);

            return `
                <div class="action-item-row ${isOverdue ? 'overdue' : ''}" data-item-id="${item.id}" onclick="window.dashboard.selectItem(${item.id})">
                    <div class="item-row-header">
                        <div class="item-row-title">${this.escapeHtml(item.title)}</div>
                        <div class="item-row-badges">
                            <span class="status-badge status-${this.getStatusClass(item.status)}">${item.status}</span>
                            <span class="size-badge size-${item.shirt_size.toLowerCase()}">${item.shirt_size}</span>
                            <span class="rag-badge rag-${item.rag_status.toLowerCase()}">${item.rag_status}</span>
                        </div>
                    </div>
                    <div class="item-row-meta">
                        <span class="item-row-section">${this.escapeHtml(item.section)}</span>
                        <span class="item-row-due-date ${isOverdue ? 'overdue' : isThisWeek ? 'this-week' : ''}"
                              onmouseover="window.dashboard.showDueDateHistory(event, ${item.id})"
                              onmouseout="window.dashboard.hideDueDateHistory()">
                            ${item.due_date ? (isOverdue ? '⚠️ ' : '') + item.due_date + '<span class="due-date-indicator">📅</span>' : 'No due date'}
                        </span>
                    </div>
                </div>
            `;
        }).join('');
    }

    isDateInCurrentWeek(date) {
        const today = new Date();
        const startOfWeek = new Date(today);
        startOfWeek.setDate(today.getDate() - today.getDay());
        const endOfWeek = new Date(startOfWeek);
        endOfWeek.setDate(startOfWeek.getDate() + 6);

        return date >= startOfWeek && date <= endOfWeek;
    }

    async selectItem(itemId) {
        // Remove previous selection
        document.querySelectorAll('.action-item-row').forEach(row => {
            row.classList.remove('selected');
        });

        // Add selection to clicked item
        const selectedRow = document.querySelector(`[data-item-id="${itemId}"]`);
        if (selectedRow) {
            selectedRow.classList.add('selected');
        }

        // Find the item
        this.selectedItem = this.actionItems.find(item => item.id === itemId);
        if (!this.selectedItem) return;

        // Update right pane
        this.displaySelectedItemDetails();
        await this.loadComments(itemId);
        this.showAddCommentForm();
    }

    displaySelectedItemDetails() {
        const titleElement = document.getElementById('selectedItemTitle');
        const detailsElement = document.getElementById('selectedItemDetails');
        const actionsElement = document.getElementById('itemActions');

        titleElement.textContent = this.selectedItem.title;
        actionsElement.style.display = 'flex';

        detailsElement.innerHTML = `
            <div class="detail-meta">
                <div class="detail-meta-item">
                    <div class="detail-meta-label">Section</div>
                    <div class="detail-meta-value">${this.escapeHtml(this.selectedItem.section)}</div>
                </div>
                <div class="detail-meta-item">
                    <div class="detail-meta-label">Status</div>
                    <div class="detail-meta-value">
                        <span class="status-badge status-${this.getStatusClass(this.selectedItem.status)}">${this.selectedItem.status}</span>
                    </div>
                </div>
                <div class="detail-meta-item">
                    <div class="detail-meta-label">Weightage</div>
                    <div class="detail-meta-value">
                        <span class="size-badge size-${this.selectedItem.shirt_size.toLowerCase()}">${this.selectedItem.shirt_size}</span>
                    </div>
                </div>
                <div class="detail-meta-item">
                    <div class="detail-meta-label">RAG Status</div>
                    <div class="detail-meta-value">
                        <span class="rag-badge rag-${this.selectedItem.rag_status.toLowerCase()}">${this.selectedItem.rag_status}</span>
                    </div>
                </div>
                <div class="detail-meta-item">
                    <div class="detail-meta-label">Due Date</div>
                    <div class="detail-meta-value">${this.selectedItem.due_date || 'No due date'}</div>
                </div>
                <div class="detail-meta-item">
                    <div class="detail-meta-label">Responsible</div>
                    <div class="detail-meta-value">
                        <div class="responsible-list">
                            ${this.selectedItem.responsible.map(person => `<span class="responsible-tag">${person}</span>`).join('')}
                        </div>
                    </div>
                </div>
            </div>
            ${this.selectedItem.description ? `
                <div class="detail-description">
                    <h4>Description</h4>
                    <p>${this.escapeHtml(this.selectedItem.description)}</p>
                </div>
            ` : ''}
        `;

        detailsElement.style.display = 'block';
    }

    async loadComments(itemId) {
        try {
            const response = await fetch(`/api/action-items/${itemId}/comments`);
            const comments = await response.json();
            this.renderComments(comments);
        } catch (error) {
            console.error('Error loading comments:', error);
        }
    }

    renderComments(comments) {
        const container = document.getElementById('commentsContainer');

        if (comments.length === 0) {
            container.innerHTML = `
                <div class="no-selection">
                    <div class="no-selection-icon">💬</div>
                    <p>No comments yet. Be the first to add a comment!</p>
                </div>
            `;
            return;
        }

        container.innerHTML = `
            <div class="comments-list">
                ${comments.map(comment => `
                    <div class="comment-item">
                        <div class="comment-header">
                            <span class="comment-author">${this.escapeHtml(comment.author)}</span>
                            <span class="comment-date">${this.formatDate(comment.created_at)}</span>
                        </div>
                        <div class="comment-content">${this.escapeHtml(comment.content)}</div>
                    </div>
                `).join('')}
            </div>
        `;
    }

    showAddCommentForm() {
        document.getElementById('addCommentForm').style.display = 'block';
    }

    async addComment() {
        if (!this.selectedItem) return;

        const author = document.getElementById('selectedCommentAuthor').value;
        const content = document.getElementById('newCommentContent').value.trim();

        if (!author || !content) {
            alert('Please select your name and enter a comment');
            return;
        }

        try {
            const response = await fetch(`/api/action-items/${this.selectedItem.id}/comments`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ author, content })
            });

            if (response.ok) {
                // Clear the form
                document.getElementById('newCommentContent').value = '';
                document.getElementById('selectedCommentAuthor').value = '';
                document.querySelectorAll('.author-card').forEach(card => {
                    card.classList.remove('selected');
                });

                // Reload comments
                await this.loadComments(this.selectedItem.id);
            } else {
                alert('Error adding comment');
            }
        } catch (error) {
            console.error('Error adding comment:', error);
            alert('Error adding comment');
        }
    }

    updateSummaryCounters() {
        // Use currently filtered action items for summary counts
        const itemsToCount = this.actionItems || [];

        // Use ALL items for section counts and "All" count
        const allItemsToCount = this.allItems || [];

        // Count by sections using ALL items (not filtered)
        const sectionCounts = {};
        this.sections.forEach(section => {
            sectionCounts[section] = 0;
        });

        // Count by RAG status using filtered items
        const ragCounts = { Red: 0, Amber: 0, Green: 0 };

        // Count by shirt size using filtered items
        const shirtSizeCounts = { S: 0, M: 0, L: 0, XL: 0, XXL: 0 };

        // Process ALL items for section counts
        allItemsToCount.forEach(item => {
            if (sectionCounts.hasOwnProperty(item.section)) {
                sectionCounts[item.section]++;
            }
        });

        // Process filtered items for RAG and shirt size counts
        itemsToCount.forEach(item => {
            // Count RAG status
            ragCounts[item.rag_status]++;

            // Count shirt sizes
            shirtSizeCounts[item.shirt_size]++;
        });

        // Update "All" counter with total count from ALL items
        const allCountElement = document.getElementById('sectionAllCount');
        if (allCountElement) {
            allCountElement.textContent = allItemsToCount.length;
        }

        // Update section counters with counts from ALL items
        this.sections.forEach(section => {
            const countElement = document.getElementById(`section${this.escapeForId(section)}Count`);
            if (countElement) {
                countElement.textContent = sectionCounts[section];
            }
        });

        // Update RAG status counters with filtered counts
        document.getElementById('redCount').textContent = ragCounts.Red;
        document.getElementById('amberCount').textContent = ragCounts.Amber;
        document.getElementById('greenCount').textContent = ragCounts.Green;

        // Update shirt size counters with filtered counts
        document.getElementById('redSCount').textContent = shirtSizeCounts.S;
        document.getElementById('redMCount').textContent = shirtSizeCounts.M;
        document.getElementById('redLCount').textContent = shirtSizeCounts.L;
        document.getElementById('redXLCount').textContent = shirtSizeCounts.XL;
        document.getElementById('redXXLCount').textContent = shirtSizeCounts.XXL;
    }


    autoSelectFirstRed() {
        // Auto-select first Red item if any
        const redItems = this.actionItems.filter(item => item.rag_status === 'Red');
        if (redItems.length > 0) {
            this.selectItem(redItems[0].id);
        }
    }

    async handleNewItemSubmit(e) {
        e.preventDefault();

        const dueDateValue = document.getElementById('newDueDate').value;
        let formattedDueDate = '';
        if (dueDateValue) {
            // Convert from YYYY-MM-DD to DD.MM.YY format
            const date = new Date(dueDateValue);
            const day = String(date.getDate()).padStart(2, '0');
            const month = String(date.getMonth() + 1).padStart(2, '0');
            const year = String(date.getFullYear()).slice(-2);
            formattedDueDate = `${day}.${month}.${year}`;
        }

        const formData = {
            section: document.getElementById('newSection').value.trim(),
            title: document.getElementById('newTitle').value.trim(),
            description: document.getElementById('newDescription').value.trim(),
            due_date: formattedDueDate,
            status: document.getElementById('newStatus').value,
            shirt_size: document.getElementById('newShirtSize').value,
            rag_status: document.getElementById('newRagStatus').value,
            responsible: Array.from(document.querySelectorAll('#newResponsible input:checked')).map(cb => cb.value)
        };

        try {
            const response = await fetch('/api/action-items', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(formData)
            });

            if (response.ok) {
                this.closeNewItemModal();
                await this.loadActionItems();
                this.resetNewItemForm();
            } else {
                alert('Error creating action item');
            }
        } catch (error) {
            console.error('Error creating action item:', error);
            alert('Error creating action item');
        }
    }

    async handleEditItemSubmit(e) {
        e.preventDefault();

        if (!this.selectedItem) return;

        const dueDateValue = document.getElementById('editDueDate').value;
        const originalDueDateValue = document.getElementById('originalDueDate').value;

        // Check if due date changed
        const dueDateChanged = dueDateValue !== originalDueDateValue;

        // If due date changed, validate the change reason fields
        if (dueDateChanged) {
            const changedBy = document.getElementById('dueDateChangedBy').value;
            const reason = document.getElementById('dueDateChangeReason').value.trim();

            if (!changedBy) {
                alert('Please select who is changing the due date');
                return;
            }
            if (!reason) {
                alert('Please provide a reason for the due date change');
                return;
            }
        }

        let formattedDueDate = '';
        if (dueDateValue) {
            // Convert from YYYY-MM-DD to DD.MM.YY format
            const date = new Date(dueDateValue);
            const day = String(date.getDate()).padStart(2, '0');
            const month = String(date.getMonth() + 1).padStart(2, '0');
            const year = String(date.getFullYear()).slice(-2);
            formattedDueDate = `${day}.${month}.${year}`;
        }

        const formData = {
            section: document.getElementById('editSection').value.trim(),
            title: document.getElementById('editTitle').value.trim(),
            description: document.getElementById('editDescription').value.trim(),
            due_date: formattedDueDate,
            status: document.getElementById('editStatus').value,
            shirt_size: document.getElementById('editShirtSize').value,
            rag_status: document.getElementById('editRagStatus').value,
            responsible: Array.from(document.querySelectorAll('#editResponsible input:checked')).map(cb => cb.value)
        };

        // Add due date change info if date was changed
        if (dueDateChanged) {
            formData.due_date_changed_by = document.getElementById('dueDateChangedBy').value;
            formData.due_date_change_reason = document.getElementById('dueDateChangeReason').value.trim();
        }

        try {
            const response = await fetch(`/api/action-items/${this.selectedItem.id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(formData)
            });

            if (response.ok) {
                const itemId = this.selectedItem.id;
                this.closeEditItemModal();
                await this.loadActionItems();
                // Refresh the selected item details
                if (this.items && this.items.length > 0) {
                    const updatedItem = this.items.find(item => item.id === itemId);
                    if (updatedItem) {
                        this.selectItem(updatedItem.id);
                    }
                }
            } else {
                const errorText = await response.text();
                console.error('Server error response:', errorText);
                alert(`Error updating action item: ${response.status} - ${errorText}`);
            }
        } catch (error) {
            console.error('Error updating action item:', error);
            alert(`Error updating action item: ${error.message}`);
        }
    }

    resetNewItemForm() {
        document.getElementById('newItemForm').reset();
        document.querySelectorAll('#newResponsible input').forEach(cb => cb.checked = false);
    }

    closeNewItemModal() {
        document.getElementById('newItemModal').classList.add('hidden');
    }

    async showEditItemModal() {
        if (!this.selectedItem) return;

        // Populate sections dropdown
        await this.populateEditSections();

        // Populate people checkboxes
        this.populateEditPeople();

        // Populate "Changed By" dropdown
        this.populateDueDateChangedBy();

        // Fill form with current item data
        this.populateEditForm();

        // Setup due date change listener
        this.setupDueDateChangeListener();

        // Show modal
        document.getElementById('editItemModal').classList.remove('hidden');
    }

    closeEditItemModal() {
        document.getElementById('editItemModal').classList.add('hidden');
    }

    async populateEditSections() {
        const response = await fetch('/api/sections');
        const sections = await response.json();

        const sectionSelect = document.getElementById('editSection');
        sectionSelect.innerHTML = '<option value="">Select Section</option>';

        sections.forEach(section => {
            const option = document.createElement('option');
            option.value = section;
            option.textContent = section;
            sectionSelect.appendChild(option);
        });
    }

    populateEditPeople() {
        const peopleContainer = document.getElementById('editResponsible');
        peopleContainer.innerHTML = '';

        this.people.forEach(person => {
            const checkboxDiv = document.createElement('div');
            checkboxDiv.className = 'checkbox-item';
            checkboxDiv.innerHTML = `
                <input type="checkbox" id="editPerson${person}" value="${person}">
                <label for="editPerson${person}">${person}</label>
            `;
            peopleContainer.appendChild(checkboxDiv);
        });
    }

    populateDueDateChangedBy() {
        const changedBySelect = document.getElementById('dueDateChangedBy');
        changedBySelect.innerHTML = '<option value="">Select Person</option>';

        this.people.forEach(person => {
            const option = document.createElement('option');
            option.value = person;
            option.textContent = person;
            changedBySelect.appendChild(option);
        });
    }

    setupDueDateChangeListener() {
        const dueDateInput = document.getElementById('editDueDate');
        const originalDueDateInput = document.getElementById('originalDueDate');
        const changeSection = document.getElementById('dueDateChangeSection');

        dueDateInput.addEventListener('change', () => {
            const originalValue = originalDueDateInput.value;
            const newValue = dueDateInput.value;

            if (originalValue !== newValue) {
                changeSection.classList.remove('hidden');
            } else {
                changeSection.classList.add('hidden');
            }
        });
    }

    populateEditForm() {
        const item = this.selectedItem;

        // Fill form fields
        document.getElementById('editSection').value = item.section;
        document.getElementById('editTitle').value = item.title;
        document.getElementById('editDescription').value = item.description || '';
        document.getElementById('editStatus').value = item.status;
        document.getElementById('editShirtSize').value = item.shirt_size;
        document.getElementById('editRagStatus').value = item.rag_status;

        // Handle due date
        let dueDateValue = '';
        if (item.due_date) {
            // Convert from dd.mm.yy to yyyy-mm-dd format
            const parts = item.due_date.split('.');
            if (parts.length === 3) {
                const day = parts[0].padStart(2, '0');
                const month = parts[1].padStart(2, '0');
                const year = '20' + parts[2]; // Assuming 20xx
                dueDateValue = `${year}-${month}-${day}`;
                document.getElementById('editDueDate').value = dueDateValue;
            }
        }

        // Store original due date
        document.getElementById('originalDueDate').value = dueDateValue;

        // Reset due date change fields
        document.getElementById('dueDateChangeSection').classList.add('hidden');
        document.getElementById('dueDateChangedBy').value = '';
        document.getElementById('dueDateChangeReason').value = '';

        // Check responsible people
        document.querySelectorAll('#editResponsible input').forEach(cb => {
            cb.checked = item.responsible.includes(cb.value);
        });
    }

    // Due Date History Tooltip Methods
    async showDueDateHistory(event, itemId) {
        event.stopPropagation();

        try {
            const response = await fetch(`/api/action-items/${itemId}/due-date-history`);
            const history = await response.json();

            const tooltip = document.getElementById('dueDateTooltip');
            const tooltipContent = document.getElementById('dueDateTooltipContent');

            if (history.length === 0) {
                tooltipContent.innerHTML = '<div class="no-history">No due date changes recorded</div>';
            } else {
                tooltipContent.innerHTML = history.map(h => `
                    <div class="history-item">
                        <div class="history-meta">
                            Changed by ${this.escapeHtml(h.changed_by)} on ${this.formatDate(h.changed_at)}
                        </div>
                        <div class="history-change">
                            <span class="history-date">${h.old_due_date || 'No date'}</span>
                            <span class="history-arrow">→</span>
                            <span class="history-date new">${h.new_due_date || 'No date'}</span>
                        </div>
                        <div class="history-reason">${this.escapeHtml(h.reason)}</div>
                    </div>
                `).join('');
            }

            // Position tooltip near the cursor
            tooltip.style.left = `${event.pageX + 10}px`;
            tooltip.style.top = `${event.pageY + 10}px`;
            tooltip.classList.remove('hidden');
        } catch (error) {
            console.error('Error loading due date history:', error);
        }
    }

    hideDueDateHistory() {
        const tooltip = document.getElementById('dueDateTooltip');
        tooltip.classList.add('hidden');
    }

    // Utility methods
    getStatusClass(status) {
        return status.toLowerCase().replace(/\s+/g, '-');
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    formatDate(dateStr) {
        return new Date(dateStr).toLocaleString();
    }

    applyFilters() {
        this.loadActionItems();
    }
}

// Global functions
function showNewItemModal() {
    document.getElementById('newItemModal').classList.remove('hidden');
}

function closeNewItemModal() {
    window.dashboard.closeNewItemModal();
}

function closeEditItemModal() {
    window.dashboard.closeEditItemModal();
}

function selectSectionFilter(section) {
    // Update the section filter dropdown to match selection
    document.getElementById('sectionFilter').value = section;

    // Update visual selection on section cards
    document.querySelectorAll('.section-card').forEach(card => {
        card.classList.remove('selected');
    });

    const selectedCard = document.querySelector(`[data-section="${section}"]`);
    if (selectedCard) {
        selectedCard.classList.add('selected');
    }

    // Apply the filters
    window.dashboard.applyFilters();
}

function applyFilters() {
    window.dashboard.applyFilters();
}


function addComment() {
    window.dashboard.addComment();
}

function editSelectedItem() {
    if (window.dashboard.selectedItem) {
        window.dashboard.showEditItemModal();
    }
}

function deleteSelectedItem() {
    if (!window.dashboard.selectedItem) return;

    if (!confirm('Are you sure you want to delete this action item?')) {
        return;
    }

    fetch(`/api/action-items/${window.dashboard.selectedItem.id}`, {
        method: 'DELETE'
    }).then(response => {
        if (response.ok) {
            window.dashboard.selectedItem = null;
            window.dashboard.loadActionItems();
            document.getElementById('selectedItemDetails').style.display = 'none';
            document.getElementById('itemActions').style.display = 'none';
            document.getElementById('addCommentForm').style.display = 'none';
            document.getElementById('selectedItemTitle').textContent = 'Select an item to view comments';
            document.getElementById('commentsContainer').innerHTML = `
                <div class="no-selection">
                    <div class="no-selection-icon">💬</div>
                    <p>Select an action item from the left to view and manage comments</p>
                </div>
            `;
        } else {
            alert('Error deleting action item');
        }
    }).catch(error => {
        console.error('Error deleting action item:', error);
        alert('Error deleting action item');
    });
}

// Initialize dashboard when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.dashboard = new DashboardApp();
});

// Close modal when clicking outside
window.onclick = function (event) {
    const modal = document.getElementById('newItemModal');
    if (event.target == modal) {
        modal.classList.add('hidden');
    }
}