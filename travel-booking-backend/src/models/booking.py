from datetime import datetime
from flask_sqlalchemy import SQLAlchemy
import json
from werkzeug.security import generate_password_hash, check_password_hash

db = SQLAlchemy()

class Trip(db.Model):
    __tablename__ = 'trips'
    
    id = db.Column(db.Integer, primary_key=True)
    trip_number = db.Column(db.String(50), unique=True, nullable=False)
    route = db.Column(db.String(100), nullable=False)
    from_city = db.Column(db.String(50), nullable=False)
    to_city = db.Column(db.String(50), nullable=False)
    departure_time = db.Column(db.String(10), nullable=False)
    arrival_time = db.Column(db.String(10), nullable=False)
    date = db.Column(db.String(20), nullable=False)
    bus_id = db.Column(db.Integer, db.ForeignKey('fleet.id'), nullable=False) # <-- ADD THIS
    bus_name = db.Column(db.String(100), nullable=False) # RENAME 'bus' to 'bus_name'
    driver = db.Column(db.String(100), nullable=False)
    capacity = db.Column(db.Integer, nullable=False, default=45)
    booked_seats = db.Column(db.Integer, nullable=False, default=0)
    price = db.Column(db.Float, nullable=False)
    status = db.Column(db.String(20), nullable=False, default='مجدولة')
    stops = db.Column(db.Text)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    bus = db.relationship('Fleet', backref='trips') # <-- ADD THIS

    
    # العلاقة مع الحجوزات
    bookings = db.relationship('Booking', backref='trip', lazy=True)
    
    def to_dict(self):
        stops_list = json.loads(self.stops) if self.stops else []
        return {
            'id': self.id,
            'tripNumber': self.trip_number,
            'route': self.route,
            'from': self.from_city,
            'to': self.to_city,
            'departureTime': self.departure_time,
            'arrivalTime': self.arrival_time,
            'date': self.date,
            'bus': self.bus_name,
            'busId': self.bus_id,
            'driver': self.driver,
            'capacity': self.capacity,
            'bookedSeats': self.booked_seats,
            'price': self.price,
            'status': self.status,
            'stops': stops_list
        }

class Booking(db.Model):
    __tablename__ = 'bookings'
    
    id = db.Column(db.Integer, primary_key=True)
    ticket_number = db.Column(db.String(50), unique=True, nullable=False)
    passenger_name = db.Column(db.String(100), nullable=False)
    phone = db.Column(db.String(20), nullable=False)
    email = db.Column(db.String(100))
    national_id = db.Column(db.String(20), nullable=False)
    trip_id = db.Column(db.Integer, db.ForeignKey('trips.id'), nullable=False)
    seat_number = db.Column(db.String(10), nullable=False)
    price = db.Column(db.Float, nullable=False)
    discount = db.Column(db.Float, nullable=True, default=0.0)
    paid_amount = db.Column(db.Float, nullable=True, default=0.0)
    payment_method = db.Column(db.String(50), nullable=False)
    payment_status = db.Column(db.String(20), nullable=False, default='مدفوع')
    booking_status = db.Column(db.String(20), nullable=False, default='مؤكد')
    cancellation_fee = db.Column(db.Float, nullable=True, default=0.0)
    refunded_amount = db.Column(db.Float, nullable=True, default=0.0)
    booking_date = db.Column(db.String(20), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    created_by_user_id = db.Column(db.Integer, db.ForeignKey('system_users.id'), nullable=True) 
    created_by_user = db.relationship('SystemUser', backref='bookings')

    

    def to_dict(self):
        # Safely get trip details using the relationship, will be None if trip doesn't exist
        trip_details = self.trip.to_dict() if self.trip else None
        user_info = self.created_by_user.to_dict() if self.created_by_user else None
         
        paid = self.paid_amount or 0.0
        price = self.price or 0.0
        
        return {
            'id': self.id,
            'ticketNumber': self.ticket_number,
            'passengerName': self.passenger_name,
            'phone': self.phone,
            'email': self.email,
            'nationalId': self.national_id,
            'tripId': self.trip_id,
            'seatNumber': self.seat_number,
            'price': self.price,
            'discount': self.discount,
            'paidAmount': self.paid_amount, # إرسال المبلغ المدفوع
            'remainingAmount': price - paid, # نستخدم المتغيرات الآمنة هنا
            'paymentMethod': self.payment_method,
            'paymentStatus': self.payment_status,
            'bookingStatus': self.booking_status,
            'cancellationFee': self.cancellation_fee,
            'refundedAmount': self.refunded_amount,
            'bookingDate': self.booking_date,
            'trip': trip_details , # <-- This is the crucial addition
            'createdBy': user_info
        }
class SystemUser(db.Model):
    __tablename__ = 'system_users'
    
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(50), unique=True, nullable=False)
    # --- تعديل: زد طول العمود ليناسب التجزئة ---
    password = db.Column(db.String(256), nullable=False)
    name = db.Column(db.String(100), nullable=False)
    role = db.Column(db.String(20), nullable=False)
    email = db.Column(db.String(100), nullable=False)
    status = db.Column(db.String(20), nullable=False, default='active')
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    pos_id = db.Column(db.Integer, db.ForeignKey('points_of_sale.id'), nullable=True)

    # --- إضافة: دوال جديدة للتعامل مع كلمة المرور ---
    def set_password(self, password):
        """تأخذ كلمة مرور نصية وتقوم بتجزئتها وتخزينها."""
        self.password = generate_password_hash(password)

    def check_password(self, password):
        """تتحقق مما إذا كانت كلمة المرور النصية تطابق التجزئة المخزنة."""
        return check_password_hash(self.password, password)
    # --- نهاية الإضافة ---
    
    def to_dict(self):
        return {
            'id': self.id,
            'username': self.username,
            'name': self.name,
            'role': self.role,
            'email': self.email,
            'status': self.status,
            'pos_id': self.pos_id
        }
    
    
class Fleet(db.Model):
    __tablename__ = 'fleet'
    
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    vehicle_type = db.Column(db.String(50), nullable=False)  # NEW FIELD: نوع وسيلة النقل
    bus_type = db.Column(db.String(50), nullable=False)      # نوع الحافلة (VIP, عادية, اقتصادية)
    capacity = db.Column(db.Integer, nullable=False)
    status = db.Column(db.String(20), nullable=False, default='active')
    driver_name = db.Column(db.String(100))
    license_plate = db.Column(db.String(20))
    last_maintenance = db.Column(db.String(20))  # NEW FIELD: تاريخ آخر صيانة
    seat_layout = db.Column(db.Text)  # JSON string for seat layout
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    def to_dict(self):
        import json
        seat_layout_data = None
        if self.seat_layout:
            try:
                seat_layout_data = json.loads(self.seat_layout)
            except:
                seat_layout_data = None
                
        return {
            'id': self.id,
            'name': self.name,
            'vehicleType': self.vehicle_type,  # NEW FIELD
            'type': self.bus_type,
            'capacity': self.capacity,
            'status': self.status,
            'driver': self.driver_name,
            'licensePlate': self.license_plate,
            'lastMaintenance': self.last_maintenance,  # NEW FIELD
            'seatLayout': seat_layout_data
        }


class Route(db.Model):
    __tablename__ = 'routes'
    
    id = db.Column(db.Integer, primary_key=True)
    from_city = db.Column(db.String(50), nullable=False)
    to_city = db.Column(db.String(50), nullable=False)
    distance = db.Column(db.String(20), nullable=False)
    duration = db.Column(db.String(20), nullable=False)
    price = db.Column(db.Float, nullable=False)
    status = db.Column(db.String(20), nullable=False, default='active')
    stops = db.Column(db.Text)  # <--  الحقل الجديد لتخزين نقاط التوقف كـ JSON
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    def to_dict(self):
        import json
        stops_list = []
        if self.stops:
            try:
                # تحويل النص من قاعدة البيانات إلى قائمة
                stops_list = json.loads(self.stops)
            except (json.JSONDecodeError, TypeError):
                stops_list = [] # في حالة وجود بيانات غير صالحة

        return {
            'id': self.id,
            'from': self.from_city,
            'to': self.to_city,
            'distance': self.distance,
            'duration': self.duration,
            'price': self.price,
            'status': self.status,
            'stops': stops_list # <--  إضافة نقاط التوقف إلى القاموس المُرجع
        }
    
class BusType(db.Model):
    __tablename__ = 'bus_types'
    
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(50), unique=True, nullable=False)

    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name
        }
    

class VehicleType(db.Model):
    __tablename__ = 'vehicle_types'
    
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(50), unique=True, nullable=False)
    
    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name
        }
    


class SystemSetting(db.Model):
    __tablename__ = 'system_settings'
    
    id = db.Column(db.Integer, primary_key=True)
    key = db.Column(db.String(50), unique=True, nullable=False)
    value = db.Column(db.Text, nullable=True)
    
    def to_dict(self):
        return {
            'key': self.key,
            'value': self.value
        }

class Currency(db.Model):
    __tablename__ = 'currencies'
    
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(50), nullable=False)
    code = db.Column(db.String(3), unique=True, nullable=False)
    symbol = db.Column(db.String(5), nullable=False)
    exchange_rate = db.Column(db.Float, nullable=False)
    is_default = db.Column(db.Boolean, default=False, nullable=False)
    is_active = db.Column(db.Boolean, default=True, nullable=False)
    
    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'code': self.code,
            'symbol': self.symbol,
            'exchangeRate': self.exchange_rate,
            'isDefault': self.is_default,
            'isActive': self.is_active
        }
