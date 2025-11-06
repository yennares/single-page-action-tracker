"""
Database models for the IT Action Tracker application.
"""

from datetime import datetime
from typing import List, Dict, Any
import json
from flask_sqlalchemy import SQLAlchemy

db = SQLAlchemy()


class ActionItem(db.Model):
    """Model representing an action item in the tracker."""

    __tablename__ = "action_items"

    id = db.Column(db.Integer, primary_key=True)
    section = db.Column(db.String(100), nullable=False)
    title = db.Column(db.String(500), nullable=False)
    description = db.Column(db.Text)
    due_date = db.Column(db.Date)
    responsible = db.Column(db.String(500))  # JSON string of list
    status = db.Column(db.String(50), default="Open")  # Open, In Progress, Completed
    shirt_size = db.Column(db.String(10), default="M")  # S, M, L, XL, XXL
    rag_status = db.Column(db.String(10), default="Green")  # Green, Amber, Red
    created_at = db.Column(db.DateTime, default=datetime.now)
    updated_at = db.Column(db.DateTime, default=datetime.now, onupdate=datetime.now)

    # Relationship to comments
    comments = db.relationship(
        "Comment", backref="action_item", lazy=True, cascade="all, delete-orphan"
    )

    @property
    def responsible_list(self) -> List[str]:
        """
        Convert responsible string to list.

        Returns:
            List of responsible person names
        """
        if not self.responsible:
            return []
        try:
            return json.loads(self.responsible)
        except (json.JSONDecodeError, TypeError):
            # Handle old format (comma-separated)
            return [
                name.strip() for name in self.responsible.split(",") if name.strip()
            ]

    @responsible_list.setter
    def responsible_list(self, value: List[str]) -> None:
        """
        Convert list to JSON string.

        Args:
            value: List of responsible person names
        """
        self.responsible = json.dumps(value) if value else None

    def to_dict(self) -> Dict[str, Any]:
        """
        Convert model to dictionary representation.

        Returns:
            Dictionary with all action item fields
        """
        return {
            "id": self.id,
            "section": self.section,
            "title": self.title,
            "description": self.description,
            "due_date": self.due_date.strftime("%d.%m.%y") if self.due_date else None,
            "responsible": self.responsible_list,
            "status": self.status,
            "shirt_size": self.shirt_size,
            "rag_status": self.rag_status,
            "created_at": self.created_at.isoformat(),
            "updated_at": self.updated_at.isoformat(),
            "comments_count": len(self.comments),
        }


class Comment(db.Model):
    """Model representing a comment on an action item."""

    __tablename__ = "comments"

    id = db.Column(db.Integer, primary_key=True)
    action_item_id = db.Column(
        db.Integer, db.ForeignKey("action_items.id"), nullable=False
    )
    content = db.Column(db.Text, nullable=False)
    author = db.Column(db.String(100), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.now)

    def to_dict(self) -> Dict[str, Any]:
        """
        Convert model to dictionary representation.

        Returns:
            Dictionary with all comment fields
        """
        return {
            "id": self.id,
            "action_item_id": self.action_item_id,
            "content": self.content,
            "author": self.author,
            "created_at": self.created_at.isoformat(),
        }


class DueDateHistory(db.Model):
    """Model representing the history of due date changes for an action item."""

    __tablename__ = "due_date_history"

    id = db.Column(db.Integer, primary_key=True)
    action_item_id = db.Column(
        db.Integer, db.ForeignKey("action_items.id"), nullable=False
    )
    old_due_date = db.Column(db.Date, nullable=True)
    new_due_date = db.Column(db.Date, nullable=True)
    reason = db.Column(db.Text, nullable=False)
    changed_by = db.Column(db.String(100), nullable=False)
    changed_at = db.Column(db.DateTime, default=datetime.now)

    def to_dict(self) -> Dict[str, Any]:
        """
        Convert model to dictionary representation.

        Returns:
            Dictionary with all due date history fields
        """
        return {
            "id": self.id,
            "action_item_id": self.action_item_id,
            "old_due_date": (
                self.old_due_date.strftime("%d.%m.%y") if self.old_due_date else None
            ),
            "new_due_date": (
                self.new_due_date.strftime("%d.%m.%y") if self.new_due_date else None
            ),
            "reason": self.reason,
            "changed_by": self.changed_by,
            "changed_at": self.changed_at.isoformat(),
        }
