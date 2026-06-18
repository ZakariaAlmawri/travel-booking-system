from .booking import db
from datetime import datetime

class PointOfSale(db.Model):
    __tablename__ = 'points_of_sale'
    
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(150), nullable=False)
    code = db.Column(db.String(20), unique=True, nullable=False)
    address = db.Column(db.String(255))
    phone = db.Column(db.String(30))
    manager = db.Column(db.String(100))
    employees = db.Column(db.Integer, default=0)
    status = db.Column(db.String(20), nullable=False, default='نشط')
    region = db.Column(db.String(100))
    opening_hours = db.Column(db.String(100))
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'code': self.code,
            'address': self.address,
            'phone': self.phone,
            'manager': self.manager,
            'employees': self.employees,
            'status': self.status,
            'region': self.region,
            'openingHours': self.opening_hours
            # ملاحظة: المبيعات اليومية والشهرية يتم حسابها عادةً من جدول الحجوزات وليس تخزينها هنا
        }