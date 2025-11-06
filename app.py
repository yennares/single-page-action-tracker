"""
Action Tracker Application

A Flask-based web application for managing department action items with comments,
filtering, and full CRUD operations.
"""

from datetime import datetime
from typing import Optional
from flask import Flask, request, jsonify, render_template
from flask_cors import CORS
from backend.models import db, ActionItem, Comment, DueDateHistory

app = Flask(
    __name__, template_folder="frontend/templates", static_folder="frontend/static"
)
CORS(app)

# Configuration
app.config["SQLALCHEMY_DATABASE_URI"] = "sqlite:///todo.db"
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False

# Initialize database
db.init_app(app)

# Constants
VALID_SECTIONS = ["Hiring", "Delivery", "Vendor", "R&D", "Development", "Initiatives", "Others"]
VALID_PEOPLE = ["Emp1", "Emp2", "Emp3", "Emp4", "Emp5"]
VALID_STATUSES = ["Open", "In Progress", "Completed"]
VALID_SHIRT_SIZES = ["S", "M", "L", "XL", "XXL"]
VALID_RAG_STATUSES = ["Green", "Amber", "Red"]


def parse_date(date_str: Optional[str]) -> Optional[datetime]:
    """
    Parse date string in dd.mm.yy format.

    Args:
        date_str: Date string in dd.mm.yy format

    Returns:
        datetime object or None if parsing fails
    """
    if not date_str or date_str.strip() == "":
        return None
    try:
        return datetime.strptime(date_str.strip(), "%d.%m.%y").date()
    except ValueError:
        return None


# Routes
@app.route("/")
def index():
    """Render the main dashboard page."""
    return render_template("index.html")


# API Routes
@app.route("/api/action-items", methods=["GET"])
def get_action_items():
    """
    Get all action items with optional filters.

    Query Parameters:
        section: Filter by section
        responsible: Filter by responsible person
        status: Filter by status
        shirt_size: Filter by shirt size
        rag_status: Filter by RAG status
        search: Search in title and description

    Returns:
        JSON list of action items
    """
    section_filter = request.args.get("section")
    responsible_filter = request.args.get("responsible")
    status_filter = request.args.get("status")
    shirt_size_filter = request.args.get("shirt_size")
    rag_status_filter = request.args.get("rag_status")
    search_filter = request.args.get("search")

    query = ActionItem.query

    if section_filter:
        query = query.filter(ActionItem.section == section_filter)

    if status_filter:
        query = query.filter(ActionItem.status == status_filter)

    if shirt_size_filter:
        query = query.filter(ActionItem.shirt_size == shirt_size_filter)

    if rag_status_filter:
        query = query.filter(ActionItem.rag_status == rag_status_filter)

    # Add search functionality for title and description
    if search_filter:
        search_term = f"%{search_filter}%"
        query = query.filter(
            db.or_(
                ActionItem.title.ilike(search_term),
                ActionItem.description.ilike(search_term),
            )
        )

    items = query.all()

    # Filter by responsible person if specified
    if responsible_filter:
        filtered_items = []
        for item in items:
            if responsible_filter in item.responsible_list:
                filtered_items.append(item)
        items = filtered_items

    return jsonify([item.to_dict() for item in items])


@app.route("/api/action-items/<int:item_id>", methods=["GET"])
def get_action_item(item_id: int):
    """
    Get a specific action item by ID.

    Args:
        item_id: The ID of the action item

    Returns:
        JSON representation of the action item
    """
    item = ActionItem.query.get_or_404(item_id)
    return jsonify(item.to_dict())


@app.route("/api/action-items", methods=["POST"])
def create_action_item():
    """
    Create a new action item.

    Request Body:
        section: Section name (required)
        title: Action item title (required)
        description: Action item description
        due_date: Due date in dd.mm.yy format
        responsible: List of responsible people
        status: Status (default: Open)
        shirt_size: Shirt size (default: M)
        rag_status: RAG status (default: Green)

    Returns:
        JSON representation of the created action item
    """
    data = request.json

    item = ActionItem(
        section=data["section"],
        title=data["title"],
        description=data.get("description", ""),
        due_date=parse_date(data.get("due_date")),
        status=data.get("status", "Open"),
        shirt_size=data.get("shirt_size", "M"),
        rag_status=data.get("rag_status", "Green"),
    )
    item.responsible_list = data.get("responsible", [])

    db.session.add(item)
    db.session.commit()

    return jsonify(item.to_dict()), 201


@app.route("/api/action-items/<int:item_id>", methods=["PUT"])
def update_action_item(item_id: int):
    """
    Update an existing action item.

    Args:
        item_id: The ID of the action item to update

    Request Body:
        All fields optional, only provided fields will be updated
        If due_date changes, must include due_date_change_reason and due_date_changed_by

    Returns:
        JSON representation of the updated action item
    """
    item = ActionItem.query.get_or_404(item_id)
    data = request.json

    # Check if due date is being changed
    new_due_date = parse_date(data.get("due_date")) if data.get("due_date") else None
    old_due_date = item.due_date

    # If due date changed, require a reason and changed_by
    if new_due_date != old_due_date:
        reason = data.get("due_date_change_reason", "").strip()
        changed_by = data.get("due_date_changed_by", "").strip()

        if not reason:
            return jsonify({"error": "Reason for due date change is required"}), 400
        if not changed_by:
            return jsonify({"error": "Person changing due date is required"}), 400

        # Create due date history record
        history = DueDateHistory(
            action_item_id=item_id,
            old_due_date=old_due_date,
            new_due_date=new_due_date,
            reason=reason,
            changed_by=changed_by,
        )
        db.session.add(history)

    item.section = data.get("section", item.section)
    item.title = data.get("title", item.title)
    item.description = data.get("description", item.description)
    item.due_date = new_due_date if new_due_date is not None else item.due_date
    item.status = data.get("status", item.status)
    item.shirt_size = data.get("shirt_size", item.shirt_size)
    item.rag_status = data.get("rag_status", item.rag_status)
    item.responsible_list = data.get("responsible", item.responsible_list)
    item.updated_at = datetime.now()

    db.session.commit()

    return jsonify(item.to_dict())


@app.route("/api/action-items/<int:item_id>", methods=["DELETE"])
def delete_action_item(item_id: int):
    """
    Delete an action item.

    Args:
        item_id: The ID of the action item to delete

    Returns:
        Empty response with 204 status
    """
    item = ActionItem.query.get_or_404(item_id)
    db.session.delete(item)
    db.session.commit()
    return "", 204


@app.route("/api/action-items/<int:item_id>/comments", methods=["GET"])
def get_comments(item_id: int):
    """
    Get all comments for a specific action item.

    Args:
        item_id: The ID of the action item

    Returns:
        JSON list of comments
    """
    comments = (
        Comment.query.filter_by(action_item_id=item_id)
        .order_by(Comment.created_at.desc())
        .all()
    )
    return jsonify([comment.to_dict() for comment in comments])


@app.route("/api/action-items/<int:item_id>/comments", methods=["POST"])
def create_comment(item_id: int):
    """
    Create a new comment for an action item.

    Args:
        item_id: The ID of the action item

    Request Body:
        content: Comment content (required)
        author: Comment author (required)

    Returns:
        JSON representation of the created comment
    """
    # Verify action item exists
    ActionItem.query.get_or_404(item_id)

    data = request.json
    comment = Comment(
        action_item_id=item_id, content=data["content"], author=data["author"]
    )

    db.session.add(comment)
    db.session.commit()
    return jsonify(comment.to_dict()), 201


@app.route("/api/action-items/<int:item_id>/due-date-history", methods=["GET"])
def get_due_date_history(item_id: int):
    """
    Get due date change history for an action item.

    Args:
        item_id: The ID of the action item

    Returns:
        JSON list of due date history records
    """
    # Verify action item exists
    ActionItem.query.get_or_404(item_id)

    history = (
        DueDateHistory.query.filter_by(action_item_id=item_id)
        .order_by(DueDateHistory.changed_at.desc())
        .all()
    )
    return jsonify([h.to_dict() for h in history])


@app.route("/api/sections", methods=["GET"])
def get_sections():
    """Get list of valid sections."""
    return jsonify(VALID_SECTIONS)


@app.route("/api/people", methods=["GET"])
def get_people():
    """Get list of valid people."""
    return jsonify(VALID_PEOPLE)


@app.route("/api/statuses", methods=["GET"])
def get_statuses():
    """Get list of valid statuses."""
    return jsonify(VALID_STATUSES)


@app.route("/api/shirt-sizes", methods=["GET"])
def get_shirt_sizes():
    """Get list of valid shirt sizes."""
    return jsonify(VALID_SHIRT_SIZES)


@app.route("/api/rag-statuses", methods=["GET"])
def get_rag_statuses():
    """Get list of valid RAG statuses."""
    return jsonify(VALID_RAG_STATUSES)


if __name__ == "__main__":
    with app.app_context():
        db.create_all()
    app.run(debug=True, host="0.0.0.0", port=5000)
