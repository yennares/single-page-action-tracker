# Action Tracker Application

A beautiful, modern web application for managing department action items with comments, filtering, and full CRUD operations.

## Screenshot

![Application Screenshot](frontend/static/images/application_screenshot.png)

## Features

- **Action Items Management**: Create, view, edit, and delete action items directly from the dashboard
- **Advanced Filtering**: Filter by Section, Responsible person, Status, Shirt Size, RAG Status, Due Date ranges, and search by keywords
- **Comments System**: Add comments to action items with author attribution and local timezone support
- **Dashboard Summary**: Visual summary cards showing section breakdown, RAG status counts, and shirt size distribution
- **Due Date Change Tracking**: Complete audit trail of all due date modifications with reasons and accountability
- **Due Date History Tooltip**: Hover over any due date to see complete change history with visual indicators
- **Inline Editing**: Edit action items using modal dialogs without page navigation
- **Responsive Design**: Beautiful, mobile-friendly interface with custom logo support
- **Multi-user Support**: Support for multiple team members
- **Task Prioritization**: Automatic prioritization by RAG → Shirt Size → Due Date with visual indicators
- **Overdue Detection**: Visual warnings for overdue items and items due this week

## Setup Instructions

### Prerequisites
- Python 3.7+
- pip (Python package manager)

### Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/yennares/single-page-action-tracker.git
   cd single-page-action-tracker
   ```

2. **Install required packages:**
   ```bash
   pip install -r requirements.txt
   ```

3. **Start the application:**
   ```bash
   python app.py
   ```

4. **Open your browser and navigate to:**
   ```
   http://localhost:5000
   ```

## Application Structure

```
single-page-action-tracker/
├── app.py                 # Main Flask application with RESTful API
├── requirements.txt       # Python dependencies
├── backend/
│   └── models.py         # SQLAlchemy models (ActionItem, Comment, DueDateHistory)
├── frontend/
│   ├── templates/
│   │   └── index.html    # Main dashboard with modals and tooltips
│   └── static/
│       ├── css/
│       │   └── style.css # Application styles with tooltip styling
│       ├── js/
│       │   └── app.js    # Dashboard JavaScript with all features
│       └── images/
│           └── logo.png  # Custom logo (user-provided)
└── instance/
    └── todo.db           # SQLite database (created automatically)
```

## Database Schema

### ActionItem Table
- `id`: Primary key
- `section`: Project section/category
- `title`: Action item title
- `description`: Optional description
- `due_date`: Due date (DD.MM.YY format)
- `responsible`: JSON array of responsible people
- `status`: Open, In Progress, or Completed
- `shirt_size`: Task size estimation (S, M, L, XL, XXL)
- `rag_status`: Risk indicator (Green, Amber, Red)
- `created_at`: Creation timestamp (local timezone)
- `updated_at`: Last update timestamp (local timezone)

### Comment Table
- `id`: Primary key
- `action_item_id`: Foreign key to ActionItem
- `content`: Comment content
- `author`: Comment author
- `created_at`: Creation timestamp (local timezone)

### DueDateHistory Table
- `id`: Primary key
- `action_item_id`: Foreign key to ActionItem
- `old_due_date`: Previous due date
- `new_due_date`: New due date
- `reason`: Explanation for the change (required)
- `changed_by`: Person who made the change (required)
- `changed_at`: Timestamp of the change (local timezone)

## Usage

### Main Features

1. **Dashboard Overview**: View summary cards showing section breakdown, RAG status counts, and shirt size distribution
2. **Action Items List**: All action items displayed in a prioritized, compact layout
3. **Filter & Search**: Use multiple filters (Section, Responsible, Status, Shirt Size, RAG Status, Due Date) and text search
4. **Add New Item**: Click "Add New Action Item" button to open the creation modal
5. **Select & View**: Click on any action item to view full details and comments in the right panel
6. **Edit Items**: Click "Edit" button to modify the item
   - When changing due dates, you must provide:
     - Who is making the change (from dropdown)
     - Reason for the change (required text)
7. **Due Date History**: Hover over any due date (marked with 📅) to see:
   - All previous due date changes
   - Who changed it and when
   - Reason for each change
8. **Delete Items**: Click "Delete" button in the selected item panel (with confirmation)
9. **Add Comments**: Add comments directly in the selected item panel with author attribution

### Data Format

- **Due Dates**: Use DD.MM.YY format (e.g., 26.09.25 for September 26, 2025)
- **Responsible People**: Select multiple people from the predefined list
- **Status**: Choose from Open, In Progress, or Completed
- **Shirt Size**: Choose from S, M, L, XL, XXL (for task size estimation)
- **RAG Status**: Choose from Green (on track), Amber (at risk), Red (critical)

## API Endpoints

The application exposes RESTful API endpoints:

### Action Items
- `GET /api/action-items` - List all action items (supports filters: section, responsible, status, shirt_size, rag_status, search)
- `POST /api/action-items` - Create new action item
- `GET /api/action-items/{id}` - Get specific action item
- `PUT /api/action-items/{id}` - Update action item
  - If changing due_date, must include: `due_date_changed_by` and `due_date_change_reason`
- `DELETE /api/action-items/{id}` - Delete action item

### Comments
- `GET /api/action-items/{id}/comments` - Get comments for an item
- `POST /api/action-items/{id}/comments` - Add new comment

### Due Date History
- `GET /api/action-items/{id}/due-date-history` - Get complete due date change history for an item

### Reference Data
- `GET /api/sections` - Get all sections
- `GET /api/people` - Get all people
- `GET /api/statuses` - Get all statuses
- `GET /api/shirt-sizes` - Get all shirt sizes
- `GET /api/rag-statuses` - Get all RAG statuses

## Customization

### Adding New People
Edit the `VALID_PEOPLE` list in `app.py`:
```python
VALID_PEOPLE = ['Emp1', 'Emp2', 'Emp3', 'Emp4', 'Emp5', 'Emp6']
```

### Modifying Sections
Sections are dynamic and created when new action items are added.

### Custom Logo
Place your logo image in `frontend/static/images/logo.png` to display it in the header.

### Styling Changes
Modify `frontend/static/css/style.css` to customize the appearance.

## Technology Stack

- **Backend**: Flask, SQLAlchemy
- **Frontend**: HTML5, CSS3, JavaScript (Vanilla)
- **Database**: SQLite

## Troubleshooting

### Common Issues

1. **Port Already in Use**: If port 5000 is busy, modify the port in `app.py` (default is 5000)
2. **Database Issues**: Delete `instance/todo.db` and restart the application to recreate the database automatically
3. **Missing Dependencies**: Run `pip install -r requirements.txt`
4. **Browser Cache**: If changes don't appear, do a hard refresh (Ctrl+F5 or Cmd+Shift+R)
5. **Timezone Issues**: All timestamps are now stored in local timezone (changed from UTC)
6. **Due Date Change Validation**: If you cannot save an edited item, ensure you've filled in both "Changed By" and "Reason" fields when modifying due dates

### Browser Compatibility
- Modern browsers (Chrome 60+, Firefox 55+, Safari 12+, Edge 79+)
- JavaScript must be enabled
- Tooltip functionality requires modern CSS support

## Contributing

We welcome contributions from the community! This project is open source and available on GitHub.

**Repository:** [https://github.com/yennares/single-page-action-tracker](https://github.com/yennares/single-page-action-tracker)

### How to Contribute

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Reporting Issues

If you find a bug or have a feature request, please open an issue on GitHub:
[https://github.com/yennares/single-page-action-tracker/issues](https://github.com/yennares/single-page-action-tracker/issues)

## Support

For issues or questions, check the console logs in your browser's developer tools or the terminal where the application is running.