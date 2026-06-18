from flask import Blueprint, request, jsonify
from datetime import datetime, timedelta ,date
from sqlalchemy import func, desc, and_, or_, case, distinct

from src.models.booking import db, Trip, Booking, SystemUser, Fleet, Route, BusType, VehicleType, SystemSetting
from src.models.PointOfSale import PointOfSale

import json

api_bp = Blueprint('api', __name__, url_prefix='/api')
# ==================================
# ||   Types Management           ||
# ==================================

@api_bp.route('/bus-types', methods=['GET'])
def get_bus_types():
    try:
        bus_types = BusType.query.all()
        return jsonify([bt.to_dict() for bt in bus_types])
    except Exception as e:
        print(f"Error fetching bus types: {e}")
        return jsonify({"error": "An error occurred fetching bus types"}), 500
    
@api_bp.route('/bus-types', methods=['POST'])
def create_bus_type():
    data = request.get_json()
    if not data or 'name' not in data:
        return jsonify({'error': 'Name is required'}), 400
    
    # التحقق من عدم وجود النوع مسبقًا
    if BusType.query.filter_by(name=data['name']).first():
        return jsonify({'error': 'Bus type already exists'}), 409 # 409 Conflict

    new_bus_type = BusType(name=data['name'])
    db.session.add(new_bus_type)
    db.session.commit()
    
    return jsonify(new_bus_type.to_dict()), 201

@api_bp.route('/vehicle-types', methods=['POST'])
def create_vehicle_type():
    data = request.get_json()
    if not data or 'name' not in data:
        return jsonify({'error': 'Name is required'}), 400

    # التحقق من عدم وجود النوع مسبقًا
    if VehicleType.query.filter_by(name=data['name']).first():
        return jsonify({'error': 'Vehicle type already exists'}), 409

    new_vehicle_type = VehicleType(name=data['name'])
    db.session.add(new_vehicle_type)
    db.session.commit()
    
    return jsonify(new_vehicle_type.to_dict()), 201

@api_bp.route('/vehicle-types', methods=['GET'])
def get_vehicle_types():
    try:
        vehicle_types = VehicleType.query.all()
        return jsonify([vt.to_dict() for vt in vehicle_types])
    except Exception as e:
        print(f"Error fetching vehicle types: {e}")
        return jsonify({"error": "An error occurred fetching vehicle types"}), 500
# Authentication
@api_bp.route('/login', methods=['POST'])
def login():
    data = request.get_json()
    username = data.get('username')
    password = data.get('password')
    

    user = SystemUser.query.filter_by(username=username).first()
    
    if user and user.check_password(password):
        return jsonify({
            'success': True,
            'user': user.to_dict()
        })
    else:
        return jsonify({'success': False, 'message': 'بيانات الدخول غير صحيحة'}), 401
    
# Trips
@api_bp.route('/trips', methods=['GET'])
def get_trips():
    """
    Fetches trips. Can be filtered by query parameters.
    e.g., /api/trips?from=الرياض&to=جدة&date=2024-01-15
    """
    query = Trip.query

    # Get query parameters
    from_city = request.args.get('from')
    to_city = request.args.get('to')
    date = request.args.get('date')

    # Apply filters if they exist
    if from_city:
        query = query.filter(Trip.from_city.ilike(f"%{from_city}%"))
    if to_city:
        query = query.filter(Trip.to_city.ilike(f"%{to_city}%"))
    if date:
        query = query.filter_by(date=date)

    trips = query.all()
    return jsonify([trip.to_dict() for trip in trips])

@api_bp.route('/trips', methods=['POST'])
def create_trip():
    data = request.get_json()
    
    # --- BEGIN MODIFICATION ---
    bus_name = data.get('bus')
    if not bus_name:
        return jsonify({'error': 'Bus name is required'}), 400

    # Find the bus in the Fleet table to get its ID and capacity
    bus_object = Fleet.query.filter_by(name=bus_name).first()
    if not bus_object:
        return jsonify({'error': f"Bus '{bus_name}' not found in the fleet"}), 404

    new_trip = Trip(
        trip_number=data.get('tripNumber'),
        route=f"{data.get('from')} - {data.get('to')}",
        from_city=data.get('from'),
        to_city=data.get('to'),
        departure_time=data.get('departureTime'),
        arrival_time=data.get('arrivalTime'),
        date=data.get('date'),
        bus_name=bus_object.name,      # Store the bus name
        bus_id=bus_object.id,          # Store the bus ID
        driver=data.get('driver'),
        capacity=bus_object.capacity,  # Use capacity from the bus object for accuracy
        price=data.get('price'),
        stops=json.dumps(data.get('stops', []))
    )
    # --- END MODIFICATION ---
    
    db.session.add(new_trip)
    db.session.commit()
    
    return jsonify(new_trip.to_dict()), 201

@api_bp.route('/trips/<int:trip_id>', methods=['PUT'])
def update_trip(trip_id):
    trip = Trip.query.get_or_404(trip_id)
    data = request.get_json()
    
    trip.trip_number = data.get('tripNumber', trip.trip_number)
    trip.route = data.get('route', trip.route)
    trip.from_city = data.get('from', trip.from_city)
    trip.to_city = data.get('to', trip.to_city)
    trip.departure_time = data.get('departureTime', trip.departure_time)
    trip.arrival_time = data.get('arrivalTime', trip.arrival_time)
    trip.date = data.get('date', trip.date)
    trip.driver = data.get('driver', trip.driver)
    trip.price = data.get('price', trip.price)
    trip.status = data.get('status', trip.status)
    
    # --- BEGIN MODIFICATION ---
    # If the bus is being changed, look it up by name to update ID and capacity
    if 'bus' in data and data['bus'] != trip.bus_name:
        bus_name = data.get('bus')
        bus_object = Fleet.query.filter_by(name=bus_name).first()
        if not bus_object:
            return jsonify({'error': f"Bus '{bus_name}' not found"}), 404
        
        trip.bus_name = bus_object.name
        trip.bus_id = bus_object.id
        trip.capacity = bus_object.capacity
    # --- END MODIFICATION ---

    if 'stops' in data:
        trip.stops = json.dumps(data.get('stops', []))

    db.session.commit()
    return jsonify(trip.to_dict())


@api_bp.route('/trips/<int:trip_id>', methods=['DELETE'])
def delete_trip(trip_id):
    trip = Trip.query.get_or_404(trip_id)
    
    # --- BEGIN MODIFICATION (Improvement) ---
    # Check if there are any bookings associated with this trip
    if trip.bookings:
        return jsonify({
            'error': 'Cannot delete trip because it has existing bookings. Please cancel the bookings first.'
        }), 409 # 409 Conflict is a suitable status code here
    # --- END MODIFICATION ---

    db.session.delete(trip)
    db.session.commit()
    return jsonify({'message': 'تم حذف الرحلة بنجاح'})

# In api.py, add this new function inside the # Trips section

@api_bp.route('/trips/<int:trip_id>', methods=['GET'])
def get_trip_details(trip_id):
    try:
        trip = Trip.query.get(trip_id)
        if not trip:
            return jsonify({"error": "Trip not found"}), 404

        # --- MODIFICATION START ---
        # ابحث عن الحجوزات التي حالتها "مؤكد" أو "معلق"
        booked_seats_query = Booking.query.filter(
            Booking.trip_id == trip_id,
            or_(Booking.booking_status == 'مؤكد', Booking.booking_status == 'معلق')
        ).all()
        # --- MODIFICATION END ---
        
        booked_seat_numbers = []
        for booking in booked_seats_query:
            try:
                booked_seat_numbers.append(int(booking.seat_number))
            except (ValueError, TypeError):
                booked_seat_numbers.append(booking.seat_number)

        bus = Fleet.query.filter_by(id=trip.bus_id).first()
        if not bus:
            # من الأفضل عدم إرجاع خطأ هنا، بل إكمال البيانات بدون معلومات الحافلة
            bus_data = {"error": f"Bus '{trip.bus_name}' not found"}
        else:
            bus_data = bus.to_dict()
            if bus_data.get('seatLayout') and isinstance(bus_data.get('seatLayout'), str):
                bus_data['seatLayout'] = json.loads(bus_data['seatLayout'])

        trip_data = trip.to_dict()
        trip_data['bus'] = bus_data
        trip_data['bookedSeats'] = booked_seat_numbers

        return jsonify(trip_data)

    except Exception as e:
        print(f"Error fetching trip details for ID {trip_id}: {e}")
        return jsonify({"error": "An internal server error occurred"}), 500
    
@api_bp.route('/bookings', methods=['GET'])
def get_bookings():
    """
    Fetches bookings based on the user's role and POS assignment.
    - super_admin/supervisor/accountant can see all bookings.
    - pos_agent can only see bookings from their assigned POS.
    Requires a 'userId' query parameter.
    """
    user_id = request.args.get('userId')

    if not user_id:
        return jsonify({'error': 'User ID is required to fetch bookings'}), 401

    try:
        user = SystemUser.query.get(user_id)
        if not user:
            return jsonify({'error': 'User not found'}), 404
    except Exception as e:
        print(f"Error fetching user: {e}")
        return jsonify({'error': 'An error occurred while verifying the user'}), 500

    # ابدأ بالاستعلام الأساسي
    query = Booking.query

    # --- منطق الفلترة الذكي ---
    # إذا كان المستخدم مديرًا أو مشرفًا أو محاسبًا، فإنه يرى كل الحجوزات
    if user.role in ['super_admin', 'supervisor', 'accountant']:
        pass  # لا تقم بفلترة إضافية

    # إذا كان المستخدم وكيل نقطة بيع، قم بالفلترة بناءً على نقطة البيع
    elif user.role in ['pos', 'pos_agent']:
        if not user.pos_id:
            # إذا لم يكن للموظف نقطة بيع مرتبطة به، أرجع قائمة فارغة
            return jsonify([])
        
        # ابحث فقط عن الحجوزات التي تم إنشاؤها بواسطة مستخدمين
        # ينتمون إلى نفس نقطة البيع الخاصة بالموظف الحالي
        query = query.join(SystemUser, Booking.created_by_user_id == SystemUser.id)\
                     .filter(SystemUser.pos_id == user.pos_id)
    else:
        # لأي دور آخر غير معروف، لا تعرض أي حجوزات كإجراء أمني
        return jsonify([])

    # قم بترتيب النتائج من الأحدث إلى الأقدم
    bookings = query.order_by(Booking.created_at.desc()).all()
    
    return jsonify([booking.to_dict() for booking in bookings])

# ... (استيرادات)

@api_bp.route('/bookings', methods=['POST'])
def create_booking():
    data = request.get_json()
    required_fields = ['passengerName', 'phone', 'nationalId', 'tripId', 'seatNumber', 'price', 'paymentMethod', 'userId', 'paidAmount']
    if not all(field in data for field in required_fields):
        return jsonify({'error': 'Missing required booking data'}), 400

    total_price = float(data.get('price'))
    paid_amount = float(data.get('paidAmount'))
    min_payment = total_price / 2.0

    booking_status = 'مؤكد'
    payment_status = ''

    # --- NEW PARTIAL PAYMENT LOGIC ---
    if paid_amount == 0:
        booking_status = 'معلق'
        payment_status = 'معلق'
    elif paid_amount < min_payment:
        return jsonify({'error': f'المبلغ المدفوع غير كاف. يجب دفع 50% على الأقل ({min_payment})'}), 400
    elif paid_amount >= total_price:
        payment_status = 'مدفوع'
    else: # paid_amount is between 50% and 100%
        payment_status = 'مدفوع جزئياً'
    # --- END LOGIC ---

    ticket_number = f"TK-{datetime.now().year}-{str(Booking.query.count() + 1).zfill(6)}"

    new_booking = Booking(
        ticket_number=ticket_number,
        passenger_name=data.get('passengerName'),
        phone=data.get('phone'),
        email=data.get('email'),
        national_id=data.get('nationalId'),
        trip_id=data.get('tripId'),
        seat_number=data.get('seatNumber'),
        price=total_price,
        discount=data.get('discount', 0.0),
        paid_amount=paid_amount, # حفظ المبلغ المدفوع
        payment_method=data.get('paymentMethod'),
        booking_status=booking_status,
        payment_status=payment_status,
        booking_date=datetime.now().strftime('%Y-%m-%d'),
        created_by_user_id=data.get('userId')
    )

    db.session.add(new_booking)

    trip = Trip.query.get(data.get('tripId'))
    if trip:
        # المقعد يعتبر محجوزاً سواء كان الدفع كاملاً، جزئياً، أو معلقاً
        trip.booked_seats += 1

    db.session.commit()
    return jsonify(new_booking.to_dict()), 201

@api_bp.route('/bookings/<int:booking_id>', methods=['PUT'])
def update_booking(booking_id):
    booking = Booking.query.get_or_404(booking_id)
    data = request.get_json()
    
    for key, value in data.items():
        if hasattr(booking, key):
            setattr(booking, key, value)
    
    db.session.commit()
    return jsonify(booking.to_dict())

@api_bp.route('/bookings/<int:booking_id>', methods=['DELETE'])
def cancel_booking(booking_id):
    booking = Booking.query.get_or_404(booking_id)
    
    if booking.booking_status == 'ملغي':
        return jsonify(booking.to_dict())

    if booking.booking_status == 'مؤكد' and booking.payment_status == 'مدفوع':
        # --- MODIFICATION START: Fetch cancellation fee dynamically ---
        
        # 1. ابحث عن إعداد رسوم الإلغاء في قاعدة البيانات
        fee_setting = SystemSetting.query.filter_by(key='cancellationFee').first()
        
        # 2. استخدم القيمة من الإعدادات، أو استخدم قيمة افتراضية (10%) إذا لم تكن موجودة
        cancellation_percentage = float(fee_setting.value) if fee_setting and fee_setting.value else 10.0
        
        # 3. قم بحساب الرسوم بناءً على النسبة التي تم جلبها
        cancellation_fee = (booking.price * cancellation_percentage) / 100.0
        refunded_amount = booking.price - cancellation_fee
        
        booking.cancellation_fee = cancellation_fee
        booking.refunded_amount = refunded_amount
        booking.payment_status = 'مسترد جزئياً'
        # --- MODIFICATION END ---
    else:
        booking.payment_status = 'مسترد'

    booking.booking_status = 'ملغي'
    
    trip = Trip.query.get(booking.trip_id)
    if trip and trip.booked_seats > 0:
        trip.booked_seats -= 1
    
    db.session.commit()
    return jsonify(booking.to_dict())

# ... (بعد دالة cancel_booking)

@api_bp.route('/bookings/<int:booking_id>/add_payment', methods=['POST'])
def add_payment(booking_id):
    booking = Booking.query.get_or_404(booking_id)
    data = request.get_json()

    if 'payment_amount' not in data or not isinstance(data['payment_amount'], (int, float)):
        return jsonify({'error': 'مبلغ الدفعة مطلوب'}), 400

    payment_amount = float(data['payment_amount'])
    if payment_amount <= 0:
        return jsonify({'error': 'مبلغ الدفعة يجب أن يكون أكبر من صفر'}), 400

    booking.paid_amount += payment_amount

    # التحقق إذا كان المبلغ قد اكتمل
    if booking.paid_amount >= booking.price:
        booking.payment_status = 'مدفوع'
        # يمكنك إضافة منطق إضافي هنا مثل إرسال إيصال جديد
    else:
        booking.payment_status = 'مدفوع جزئياً'

    db.session.commit()
    return jsonify(booking.to_dict())
# Users Management
@api_bp.route('/users', methods=['GET'])
def get_users():
    users = SystemUser.query.all()
    return jsonify([user.to_dict() for user in users])

@api_bp.route('/users', methods=['POST'])
def create_user():
    data = request.get_json()
    
    # --- التعديل ---
    new_user = SystemUser(
        username=data.get('username'),
        name=data.get('name'),
        role=data.get('role'),
        email=data.get('email'),
        pos_id=data.get('pos_id') if data.get('role') == 'pos_agent' else None
    )
    # لا تقم بحفظ كلمة المرور مباشرة، بل استخدم الدالة الجديدة
    new_user.set_password(data.get('password'))
    
    db.session.add(new_user)
    db.session.commit()
    
    return jsonify(new_user.to_dict()), 201


@api_bp.route('/users/<int:user_id>', methods=['PUT'])
def update_user(user_id):
    user = SystemUser.query.get_or_404(user_id)
    data = request.get_json()
    
    user.username = data.get('username', user.username)
    user.name = data.get('name', user.name)
    user.role = data.get('role', user.role)
    user.email = data.get('email', user.email)
    user.status = data.get('status', user.status)

    # --- التعديل: طريقة آمنة لتحديث كلمة المرور ---
    # قم بتحديث كلمة المرور فقط إذا تم توفيرها في الطلب
    if data.get('password'):
        user.set_password(data.get('password'))
    
    # ... (بقية الكود الخاص بـ pos_id)
    if data.get('role') == 'pos_agent':
        user.pos_id = data.get('pos_id')
    else:
        user.pos_id = None
    
    db.session.commit()
    return jsonify(user.to_dict())


@api_bp.route('/users/<int:user_id>', methods=['DELETE'])
def delete_user(user_id):
    user = SystemUser.query.get_or_404(user_id)
    db.session.delete(user)
    db.session.commit()
    return jsonify({'message': 'تم حذف المستخدم بنجاح'})

# Fleet Management
@api_bp.route('/fleet', methods=['GET'])
def get_fleet():
    fleet = Fleet.query.all()
    return jsonify([bus.to_dict() for bus in fleet])

# ابحث عن هذه الدالة في قسم Fleet Management
@api_bp.route('/fleet', methods=['POST'])
def create_bus():
    data = request.get_json()
    
    # التحقق من وجود البيانات الأساسية
    if not all(k in data for k in ['name', 'vehicleType', 'type', 'capacity']):
        return jsonify({"error": "Missing required fleet data"}), 400

    new_bus = Fleet(
        name=data.get('name'),
        # --- الإضافات والتعديلات ---
        vehicle_type=data.get('vehicleType'),  #  <-- الحقل الإلزامي الذي كان مفقودًا
        bus_type=data.get('type'),
        capacity=data.get('capacity'),
        driver_name=data.get('driver'),
        license_plate=data.get('licensePlate'),
        last_maintenance=data.get('lastMaintenance'), # <-- إضافة حقل آخر صيانة
        status=data.get('status', 'active')        # <-- إضافة الحالة مع قيمة افتراضية
    )
    
    db.session.add(new_bus)
    db.session.commit()
    
    return jsonify(new_bus.to_dict()), 201
@api_bp.route('/fleet/<int:bus_id>', methods=['PUT'])
def update_bus(bus_id):
    bus = Fleet.query.get_or_404(bus_id)
    data = request.get_json()
    
    # تحديث الحقول بشكل صريح لتجنب الأخطاء
    bus.name = data.get('name', bus.name)
    bus.vehicle_type = data.get('vehicleType', bus.vehicle_type)
    bus.bus_type = data.get('type', bus.bus_type)
    bus.capacity = data.get('capacity', bus.capacity)
    bus.driver_name = data.get('driver', bus.driver_name)
    bus.license_plate = data.get('licensePlate', bus.license_plate)
    bus.last_maintenance = data.get('lastMaintenance', bus.last_maintenance)
    bus.status = data.get('status', bus.status)
    
    db.session.commit()
    return jsonify(bus.to_dict())
@api_bp.route('/fleet/<int:bus_id>', methods=['DELETE'])
def delete_bus(bus_id):
    bus = Fleet.query.get_or_404(bus_id)
    db.session.delete(bus)
    db.session.commit()
    return jsonify({'message': 'تم حذف الحافلة بنجاح'})

@api_bp.route('/drivers', methods=['GET'])
def get_drivers():
    try:
        # استعلام لجلب أسماء السائقين الفريدة من جدول الأسطول
        drivers = db.session.query(Fleet.driver_name).distinct().all()
        # تحويل النتيجة إلى قائمة من السلاسل النصية
        driver_list = [driver[0] for driver in drivers if driver[0]]
        return jsonify(driver_list)
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# Routes Management
@api_bp.route('/routes', methods=['GET'])
def get_routes():
    routes = Route.query.all()
    return jsonify([route.to_dict() for route in routes])

@api_bp.route('/routes', methods=['POST'])
def create_route():
    data = request.get_json()
    
    # تحويل قائمة نقاط التوقف إلى نص JSON لتخزينها
    stops_json = json.dumps(data.get('stops', []))

    new_route = Route(
        from_city=data.get('from'),
        to_city=data.get('to'),
        distance=data.get('distance'),
        duration=data.get('duration'),
        price=data.get('price'),
        stops=stops_json  # <-- حفظ نقاط التوقف
    )
    
    db.session.add(new_route)
    db.session.commit()
    
    return jsonify(new_route.to_dict()), 201

@api_bp.route('/routes/<int:route_id>', methods=['PUT'])
def update_route(route_id):
    route = Route.query.get_or_404(route_id)
    data = request.get_json()
    
    # تحديث الحقول الأساسية
    route.from_city=data.get('from', route.from_city)
    route.to_city=data.get('to', route.to_city)
    route.distance=data.get('distance', route.distance)
    route.duration=data.get('duration', route.duration)
    route.price=data.get('price', route.price)
    route.status=data.get('status', route.status)

    # تحديث نقاط التوقف
    if 'stops' in data:
        route.stops = json.dumps(data.get('stops', []))
    
    db.session.commit()
    return jsonify(route.to_dict())

@api_bp.route('/routes/<int:route_id>', methods=['DELETE'])
def delete_route(route_id):
    route = Route.query.get_or_404(route_id)
    db.session.delete(route)
    db.session.commit()
    return jsonify({'message': 'تم حذف المسار بنجاح'})

# Search
@api_bp.route('/search/bookings', methods=['GET'])
def search_bookings():
    query_param = request.args.get('q', '').lower()
    # --- الإضافة المطلوبة: احصل على هوية المستخدم من الطلب ---
    user_id = request.args.get('userId')

    if not user_id:
        return jsonify({'error': 'User ID is required for searching bookings'}), 401

    try:
        user = SystemUser.query.get(user_id)
        if not user:
            return jsonify({'error': 'User not found'}), 404
    except Exception as e:
        return jsonify({'error': str(e)}), 500

    # استعلام أساسي
    base_query = Booking.query
    
    # --- منطق الفلترة ---
    # إذا كان المستخدم مديرًا أو مشرفًا، فإنه يرى كل شيء
    if user.role in ['super_admin', 'supervisor', 'accountant']:
        pass # لا تقم بأي فلترة إضافية
    # إذا كان المستخدم وكيل نقطة بيع، قم بالفلترة
    elif user.role in ['pos', 'pos_agent']:
        if not user.pos_id:
            return jsonify([]) # إذا لم يكن لدى الموظف نقطة بيع، لا تعرض له أي شيء
        
        # هذا هو الاستعلام السحري:
        # ابحث فقط عن الحجوزات التي أنشأها مستخدمون ينتمون إلى نفس نقطة البيع
        base_query = base_query.join(SystemUser, Booking.created_by_user_id == SystemUser.id)\
                               .filter(SystemUser.pos_id == user.pos_id)

    if not query_param:
        bookings = base_query.all()
    else:
        bookings = base_query.filter(
            (Booking.ticket_number.contains(query_param)) |
            (Booking.passenger_name.contains(query_param)) |
            (Booking.phone.contains(query_param))
        ).all()
    
    return jsonify([booking.to_dict() for booking in bookings])


@api_bp.route('/stats/dashboard', methods=['GET'])
def get_dashboard_stats():
    try:
        # --- استبدال البيانات الوهمية ببيانات حقيقية ---
        total_users = SystemUser.query.count()
        active_fleet = Fleet.query.filter_by(status='active').count()
        total_fleet = Fleet.query.count()
        total_bookings = Booking.query.count()
        
        # --- [تعديل] حساب الإيرادات الإجمالية بشكل دقيق ---
        
        # 1. حساب الإيرادات من الحجوزات المؤكدة
        confirmed_revenue = db.session.query(db.func.sum(Booking.price))\
            .filter(Booking.booking_status == 'مؤكد').scalar() or 0
            
        # 2. حساب الإيرادات القادمة من رسوم الإلغاء
        cancellation_revenue = db.session.query(db.func.sum(Booking.cancellation_fee))\
            .filter(
                Booking.booking_status == 'ملغي', 
                Booking.cancellation_fee.isnot(None) # التأكد من أن القيمة ليست فارغة
            ).scalar() or 0
            
        # 3. جمع الإيرادات من المصدرين
        total_revenue = confirmed_revenue + cancellation_revenue
        # --- نهاية التعديل ---
        
        return jsonify({
            'totalUsers': total_users,
            'activeFleet': active_fleet,
            'totalFleet': total_fleet,
            'totalBookings': total_bookings,
            'totalRevenue': float(total_revenue) # تحويل إلى float لضمان التوافق مع JSON
        })
    except Exception as e:
        # تسجيل الخطأ للمساعدة في التصحيح
        print(f"Error in get_dashboard_stats: {e}")
        return jsonify({"error": "An error occurred while fetching dashboard statistics."}), 500
@api_bp.route('/stats/sales', methods=['GET'])
def get_sales_stats():
    # بيانات وهمية للمبيعات الشهرية
    sales_data = [
        {'month': 'يناير', 'sales': 45000, 'bookings': 320},
        {'month': 'فبراير', 'sales': 52000, 'bookings': 380},
        {'month': 'مارس', 'sales': 48000, 'bookings': 350},
        {'month': 'أبريل', 'sales': 61000, 'bookings': 420},
        {'month': 'مايو', 'sales': 55000, 'bookings': 390},
        {'month': 'يونيو', 'sales': 67000, 'bookings': 480}
    ]
    return jsonify(sales_data)


@api_bp.route('/stats/activity', methods=['GET'])
def get_activity_stats():
    try:
       
        recent_bookings = Booking.query.order_by(Booking.created_at.desc()).limit(3).all()
        # آخر 2 مستخدمين جدد
        recent_users = SystemUser.query.order_by(SystemUser.created_at.desc()).limit(2).all()

        activity_feed = []
        for booking in recent_bookings:
            activity_feed.append({
                "type": "booking",
                "description": f"حجز جديد للمسافر {booking.passenger_name} برقم تذكرة {booking.ticket_number}",
                "timestamp": booking.created_at.isoformat()
            })
        
        for user in recent_users:
            activity_feed.append({
                "type": "user",
                "description": f"تم تسجيل مستخدم جديد: {user.name}",
                "timestamp": user.created_at.isoformat()
            })

        # ترتيب كل الأنشطة حسب التاريخ للحصول على الأحدث فعلاً
        activity_feed.sort(key=lambda x: x['timestamp'], reverse=True)
        
        # --- 2. حساب الإحصائيات السريعة ---
        today_str = date.today().strftime('%Y-%m-%d')
        
        # عدد الرحلات المجدولة لليوم
        trips_today = Trip.query.filter_by(date=today_str).count()
        
        # عدد الحجوزات التي تمت اليوم
        bookings_today = Booking.query.filter(Booking.booking_date == today_str).count()
        
        # المسار الأكثر شيوعًا بناءً على عدد الحجوزات
        most_popular_route_query = db.session.query(
            Trip.route, 
            func.count(Booking.id).label('total_bookings')
        ).join(Booking, Trip.id == Booking.trip_id).group_by(Trip.route).order_by(desc('total_bookings')).first()
        
        most_popular_route = most_popular_route_query[0] if most_popular_route_query else "لا توجد بيانات"

        # معدل الإشغال الكلي
        total_booked_seats = db.session.query(func.sum(Trip.booked_seats)).scalar() or 0
        total_capacity = db.session.query(func.sum(Trip.capacity)).scalar() or 1 # تجنب القسمة على صفر
        occupancy_rate = round((total_booked_seats / total_capacity) * 100) if total_capacity > 0 else 0

        quick_stats = {
            "tripsToday": trips_today,
            "bookingsToday": bookings_today,
            "mostPopularRoute": most_popular_route,
            "occupancyRate": occupancy_rate
        }

        return jsonify({
            'recentActivity': activity_feed[:5], # إرجاع أحدث 5 أنشطة
            'quickStats': quick_stats
        })

    except Exception as e:
        print(f"Error in get_activity_stats: {e}")
        return jsonify({"error": "An error occurred while fetching activity stats."}), 500
    

# Seat Map
@api_bp.route('/trips/<int:trip_id>/seats', methods=['GET'])
def get_seat_map(trip_id):
    # الحصول على المقاعد المحجوزة لهذه الرحلة
    booked_seats = [booking.seat_number for booking in Booking.query.filter_by(trip_id=trip_id, booking_status='مؤكد').all()]
    
    # محاكاة خريطة المقاعد
    seats = []
    for row in range(1, 12):  # 11 صف
        for seat in ['A', 'B', 'C', 'D']:
            seat_number = f"{seat}{row:02d}"
            is_booked = seat_number in booked_seats
            seats.append({
                'number': seat_number,
                'status': 'booked' if is_booked else 'available',
                'type': 'vip' if row <= 3 else 'regular'
            })
    
    return jsonify(seats)

@api_bp.route('/trips/<int:trip_id>/seats/<seat_number>', methods=['POST'])
def book_seat(trip_id, seat_number):
    # التحقق من أن المقعد غير محجوز
    existing_booking = Booking.query.filter_by(trip_id=trip_id, seat_number=seat_number, booking_status='مؤكد').first()
    
    if existing_booking:
        return jsonify({'success': False, 'message': 'المقعد محجوز بالفعل'}), 400
    
    return jsonify({
        'success': True,
        'message': f'تم حجز المقعد {seat_number} بنجاح'
    })

# Initialize sample data

@api_bp.route('/fleet/<int:bus_id>/seat_layout', methods=['PUT'])
def update_seat_layout(bus_id):
    bus = Fleet.query.get_or_404(bus_id)
    data = request.get_json()

    if not data:
        return jsonify({"error": "No data provided"}), 400

    # نقوم بتخزين هيكل المقاعد كنص JSON
    bus.seat_layout = json.dumps(data)
    db.session.commit()
    
    # نرجع بيانات الحافلة المحدثة كاملة
    return jsonify(bus.to_dict())

@api_bp.route('/init-data', methods=['POST'])
def init_sample_data():
    if SystemUser.query.count() == 0:
        # --- التعديل: إنشاء المستخدمين بكلمات مرور مجزأة ---
        admin = SystemUser(username='admin', name='المدير العام', role='super_admin', email='admin@transport.com')
        admin.set_password('admin123')

        supervisor = SystemUser(username='supervisor', name='مشرف العمليات', role='supervisor', email='supervisor@transport.com')
        supervisor.set_password('super123')

        pos_user = SystemUser(username='pos', name='موظف نقطة البيع', role='pos', email='pos@transport.com')
        pos_user.set_password('pos123')
        
        accountant = SystemUser(username='accountant', name='المحاسب', role='accountant', email='accountant@transport.com')
        accountant.set_password('acc123')

        users_to_add = [admin, supervisor, pos_user, accountant]
        for user in users_to_add:
            db.session.add(user)

    # ... (بقية كود تهيئة البيانات)
    

    
    # إضافة أسطول نموذجي
    if Fleet.query.count() == 0:
        fleet = [
            Fleet(name='حافلة الرياض 001', bus_type='VIP', capacity=45, driver_name='أحمد محمد', license_plate='ر ا ب 1234'),
            Fleet(name='حافلة جدة 002', bus_type='عادية', capacity=50, driver_name='محمد علي', license_plate='ج د ة 5678'),
            Fleet(name='حافلة الدمام 003', bus_type='VIP', capacity=40, driver_name='علي أحمد', license_plate='د م م 9012')
        ]
        for bus in fleet:
            db.session.add(bus)
    
    # إضافة مسارات نموذجية
    if Route.query.count() == 0:
        routes = [
            Route(from_city='الرياض', to_city='جدة', distance='950 كم', duration='10 ساعات', price=180),
            Route(from_city='الرياض', to_city='الدمام', distance='400 كم', duration='4 ساعات', price=120),
            Route(from_city='جدة', to_city='مكة', distance='80 كم', duration='1.5 ساعة', price=60)
        ]
        for route in routes:
            db.session.add(route)
    
    # إضافة رحلات نموذجية
    if Trip.query.count() == 0:
        trips = [
            Trip(trip_number='TR001', route='الرياض - جدة', from_city='الرياض', to_city='جدة', 
                 departure_time='06:00', arrival_time='16:00', date='2024-01-15', 
                 bus='حافلة الرياض 001', driver='أحمد محمد', capacity=45, booked_seats=32, price=180),
            Trip(trip_number='TR002', route='الرياض - الدمام', from_city='الرياض', to_city='الدمام', 
                 departure_time='08:00', arrival_time='12:00', date='2024-01-15', 
                 bus='حافلة الرياض 002', driver='محمد علي', capacity=45, booked_seats=28, price=120)
        ]
        for trip in trips:
            db.session.add(trip)
    
    db.session.commit()
    return jsonify({'message': 'تم تهيئة البيانات النموذجية بنجاح'})


# في ملف api.py، أضف هذه الدالة الجديدة

@api_bp.route('/pos/<int:pos_id>/dashboard-stats', methods=['GET'])
def get_pos_dashboard_stats(pos_id):
    """
    إحصائيات الواجهة الرئيسية لنقطة بيع معينة.
    """
    try:
        today_str = date.today().strftime('%Y-%m-%d')
        yesterday_str = (date.today() - timedelta(days=1)).strftime('%Y-%m-%d')

        # 1. مبيعات اليوم والتذاكر المباعة لهذه النقطة
        today_sales_query = db.session.query(
            func.sum(Booking.price), 
            func.count(Booking.id)
        ).join(SystemUser, Booking.created_by_user_id == SystemUser.id).filter(
            SystemUser.pos_id == pos_id,
            Booking.booking_date == today_str,
            Booking.booking_status == 'مؤكد'
        )
        today_sales, tickets_sold = today_sales_query.first()
        today_sales = float(today_sales or 0)
        tickets_sold = tickets_sold or 0

        # 2. مبيعات الأمس لحساب النسبة المئوية
        yesterday_sales = db.session.query(func.sum(Booking.price))\
            .join(SystemUser, Booking.created_by_user_id == SystemUser.id).filter(
                SystemUser.pos_id == pos_id,
                Booking.booking_date == yesterday_str,
                Booking.booking_status == 'مؤكد'
            ).scalar() or 0
        
        sales_percentage_change = ((today_sales - yesterday_sales) / yesterday_sales * 100) if yesterday_sales > 0 else 100 if today_sales > 0 else 0

        # 3. الرحلات النشطة لليوم (على مستوى النظام)
        active_trips = Trip.query.filter(
            Trip.date == today_str,
            Trip.status.in_(['مجدولة', 'نشطة'])
        ).count()

        # 4. معدل الإشغال لرحلات اليوم (على مستوى النظام)
        trips_today = Trip.query.filter(Trip.date == today_str).all()
        total_booked_seats = sum(t.booked_seats for t in trips_today)
        total_capacity = sum(t.capacity for t in trips_today)
        occupancy_rate = (total_booked_seats / total_capacity * 100) if total_capacity > 0 else 0
        
        return jsonify({
            'todaySales': today_sales,
            'salesPercentageChange': round(sales_percentage_change),
            'ticketsSold': tickets_sold,
            'activeTrips': active_trips,
            'occupancyRate': round(occupancy_rate)
        })

    except Exception as e:
        print(f"Error in get_pos_dashboard_stats for POS ID {pos_id}: {e}")
        return jsonify({"error": "An error occurred fetching dashboard stats"}), 500
# ==================================
# ||   Financial Reports API      ||
# ==================================


@api_bp.route('/financial-reports/weekly-revenue', methods=['GET'])
def get_weekly_revenue():
    """
    [مُعدّل] إيرادات آخر 7 أيام للرسم البياني مع حساب دقيق للإيرادات
    """
    try:
        today = date.today()
        weekly_data = []
        
        for i in range(7):
            current_day = today - timedelta(days=i)
            day_str = current_day.strftime('%Y-%m-%d')
            
            # حساب إيرادات الحجوزات المؤكدة
            confirmed_revenue = db.session.query(func.sum(Booking.price)).filter(
                Booking.booking_date == day_str, Booking.booking_status == 'مؤكد'
            ).scalar() or 0
            
            # حساب إيرادات رسوم الإلغاء
            cancellation_revenue = db.session.query(func.sum(Booking.cancellation_fee)).filter(
                Booking.booking_date == day_str, Booking.booking_status == 'ملغي'
            ).scalar() or 0
            
            day_revenue = confirmed_revenue + cancellation_revenue
            
            day_names = ["الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت", "الأحد"]
            day_name = day_names[current_day.weekday()]
            
            weekly_data.append({ 'day': day_name, 'revenue': float(day_revenue) })
            
        return jsonify(list(reversed(weekly_data)))
        
    except Exception as e:
        print(f"Error in get_weekly_revenue: {e}")
        return jsonify({"error": "حدث خطأ في جلب الإيرادات الأسبوعية"}), 500
    
@api_bp.route('/financial-reports/dashboard-stats', methods=['GET'])
def get_financial_dashboard_stats():
    """
    [مُعدّل] إحصائيات لوحة التحكم المالية مع حساب دقيق للإيرادات
    """
    try:
        # --- FIX START: Convert date objects to strings immediately ---
        today_str = date.today().strftime('%Y-%m-%d')
        yesterday_str = (date.today() - timedelta(days=1)).strftime('%Y-%m-%d')
        
        today_obj = date.today() # Keep object for month calculations
        first_day_of_current_month = today_obj.replace(day=1)
        last_day_of_previous_month = first_day_of_current_month - timedelta(days=1)
        first_day_of_previous_month = last_day_of_previous_month.replace(day=1)
        # --- FIX END ---

        # دالة مساعدة لتجنب تكرار الكود
        def get_revenue_for_period(start_date, end_date):
            # Ensure dates are strings for the query
            start_str = start_date.strftime('%Y-%m-%d') if isinstance(start_date, date) else start_date
            end_str = end_date.strftime('%Y-%m-%d') if isinstance(end_date, date) else end_date

            confirmed = db.session.query(func.sum(Booking.price)).filter(
                Booking.booking_date.between(start_str, end_str), Booking.booking_status == 'مؤكد'
            ).scalar() or 0
            cancelled = db.session.query(func.sum(Booking.cancellation_fee)).filter(
                Booking.booking_date.between(start_str, end_str), Booking.booking_status == 'ملغي'
            ).scalar() or 0
            return confirmed + cancelled

        # <<< FIX: Use the new string variables for today and yesterday
        today_revenue = get_revenue_for_period(today_str, today_str)
        yesterday_revenue = get_revenue_for_period(yesterday_str, yesterday_str)
        
        # Month revenue calculation is fine as it uses date objects consistently
        month_revenue = get_revenue_for_period(first_day_of_current_month, today_obj)
        previous_month_revenue = get_revenue_for_period(first_day_of_previous_month, last_day_of_previous_month)

        daily_change = ((today_revenue - yesterday_revenue) / yesterday_revenue * 100) if yesterday_revenue > 0 else 100 if today_revenue > 0 else 0
        monthly_change = ((month_revenue - previous_month_revenue) / previous_month_revenue * 100) if previous_month_revenue > 0 else 100 if month_revenue > 0 else 0

        today_tickets = Booking.query.filter(Booking.booking_date == today_str).count()
        avg_ticket_price = db.session.query(func.avg(Booking.price)).filter(Booking.booking_date == today_str).scalar() or 0
        
        return jsonify({
            'todayRevenue': float(today_revenue), 'monthRevenue': float(month_revenue),
            'todayTickets': today_tickets, 'avgTicketPrice': round(float(avg_ticket_price), 2),
            'dailyChange': round(daily_change, 1), 'monthlyChange': round(monthly_change, 1)
        })
        
    except Exception as e:
        print(f"Error in get_financial_dashboard_stats: {e}")
        return jsonify({"error": "حدث خطأ في جلب الإحصائيات المالية"}), 500
@api_bp.route('/financial-reports/revenue-report', methods=['GET'])
def get_revenue_report():
    """
    [مُعدّل] تقرير الإيرادات المفصل مع حساب دقيق للإيرادات وتطبيق الفلاتر
    """
    try:
        date_from = request.args.get('dateFrom', date.today().strftime('%Y-%m-%d'))
        date_to = request.args.get('dateTo', date.today().strftime('%Y-%m-%d'))
        pos_id = request.args.get('posPoint', 'all')
        
        # استعلام يجمع الإيرادات من الحجوزات المؤكدة ورسوم الإلغاء
        revenue_case = case((Booking.booking_status == 'مؤكد', Booking.price), (Booking.booking_status == 'ملغي', Booking.cancellation_fee), else_=0)
        
        base_query = db.session.query(
            Trip.route,
            func.count(distinct(Trip.id)).label('trip_count'),
            func.count(Booking.id).label('tickets_sold'),
            func.sum(revenue_case).label('revenue')
        ).join(Booking, Trip.id == Booking.trip_id).filter(
            Booking.booking_date.between(date_from, date_to),
            Booking.booking_status.in_(['مؤكد', 'ملغي'])
        )
        
        if pos_id != 'all':
            base_query = base_query.join(SystemUser, Booking.created_by_user_id == SystemUser.id)\
                                   .filter(SystemUser.pos_id == pos_id)
        
        results = base_query.group_by(Trip.route).all()
        
        report_data, total_tickets, total_revenue, total_trips = [], 0, 0, 0
        
        for r in results:
            revenue = float(r.revenue or 0)
            tickets_sold = int(r.tickets_sold or 0)
            report_data.append({
                'route': r.route, 'tripCount': r.trip_count, 'ticketsSold': tickets_sold,
                'revenue': revenue, 'avgPrice': round(revenue / tickets_sold, 2) if tickets_sold > 0 else 0
            })
            total_tickets += tickets_sold
            total_revenue += revenue
            total_trips += r.trip_count
        
        total_row = {
            'route': 'المجموع', 'tripCount': total_trips, 'ticketsSold': total_tickets,
            'revenue': total_revenue, 'avgPrice': round(total_revenue / total_tickets, 2) if total_tickets > 0 else 0
        }
        
        return jsonify({ 'reportData': report_data, 'totalRow': total_row, 'dateFrom': date_from, 'dateTo': date_to })
        
    except Exception as e:
        print(f"Error in get_revenue_report: {e}")
        return jsonify({"error": "حدث خطأ في إنشاء تقرير الإيرادات"}), 500


@api_bp.route('/financial-reports/pos-performance', methods=['GET'])
def get_pos_performance():
    """
    [مُعدّل] تقرير أداء نقاط البيع مع حساب دقيق للإيرادات
    """
    try:
        date_from = request.args.get('dateFrom', date.today().strftime('%Y-%m-%d'))
        date_to = request.args.get('dateTo', date.today().strftime('%Y-%m-%d'))
        
        revenue_case = case((Booking.booking_status == 'مؤكد', Booking.price), (Booking.booking_status == 'ملغي', Booking.cancellation_fee), else_=0)
        
        query = db.session.query(
            PointOfSale.name,
            func.count(Booking.id).label('tickets_sold'),
            func.sum(revenue_case).label('revenue')
        ).select_from(Booking).join(SystemUser, Booking.created_by_user_id == SystemUser.id)\
         .join(PointOfSale, SystemUser.pos_id == PointOfSale.id)\
         .filter(Booking.booking_date.between(date_from, date_to), Booking.booking_status.in_(['مؤكد', 'ملغي']))\
         .group_by(PointOfSale.name).order_by(desc('revenue'))
        
        results = query.all()
        total_revenue = sum(float(r.revenue or 0) for r in results)
        
        pos_data = []
        for r in results:
            revenue = float(r.revenue or 0)
            tickets_sold = r.tickets_sold
            percentage = (revenue / total_revenue * 100) if total_revenue > 0 else 0
            pos_data.append({
                'posName': r.name, 'ticketsSold': tickets_sold, 'revenue': revenue,
                'avgTicket': round(revenue / tickets_sold, 2) if tickets_sold > 0 else 0,
                'percentage': round(percentage, 1)
            })

        return jsonify({ 'posData': pos_data, 'totalRevenue': total_revenue, 'dateFrom': date_from, 'dateTo': date_to })
        
    except Exception as e:
        print(f"Error in get_pos_performance: {e}")
        return jsonify({"error": "حدث خطأ في جلب تقرير أداء نقاط البيع"}), 500

# ==================================

@api_bp.route('/comprehensive-reports/financial-data', methods=['GET'])
def get_comprehensive_financial_data():
    """
    [مُعدّل] البيانات المالية للتقارير الشاملة مع دعم الفلاتر
    """
    try:
        # --- [تعديل] قراءة الفلاتر من الطلب ---
        date_from_str = request.args.get('dateFrom', date.today().replace(day=1).strftime('%Y-%m-%d'))
        date_to_str = request.args.get('dateTo', date.today().strftime('%Y-%m-%d'))
        pos_id = request.args.get('posId', 'all')
        
        # --- [تعديل] إنشاء استعلام أساسي قابل للفلترة ---
        base_query = Booking.query.filter(Booking.booking_date.between(date_from_str, date_to_str))
        if pos_id != 'all':
            base_query = base_query.join(SystemUser, Booking.created_by_user_id == SystemUser.id)\
                                   .filter(SystemUser.pos_id == pos_id)

        # --- [تعديل] حساب الإيرادات بناءً على الاستعلام المفلتر ---
        confirmed_revenue = base_query.filter(Booking.booking_status == 'مؤكد')\
                                      .with_entities(func.sum(Booking.price)).scalar() or 0
        cancellation_revenue = base_query.filter(Booking.booking_status == 'ملغي', Booking.cancellation_fee.isnot(None))\
                                         .with_entities(func.sum(Booking.cancellation_fee)).scalar() or 0
        total_revenue = confirmed_revenue + cancellation_revenue
        
        # حساب متوسط الإيرادات اليومية
        num_days = (datetime.strptime(date_to_str, '%Y-%m-%d') - datetime.strptime(date_from_str, '%Y-%m-%d')).days + 1
        daily_average = total_revenue / num_days if num_days > 0 else 0
        
        # --- [تعديل] أفضل المسارات بناءً على الاستعلام المفلتر ---
        top_routes_query = db.session.query(
            Trip.route,
            (func.sum(case((Booking.booking_status == 'مؤكد', Booking.price), (Booking.booking_status == 'ملغي', Booking.cancellation_fee), else_=0))).label('revenue')
        ).join(Booking, Trip.id == Booking.trip_id)\
         .filter(Booking.booking_date.between(date_from_str, date_to_str))\
         .group_by(Trip.route).order_by(desc('revenue')).limit(4)

        if pos_id != 'all':
             top_routes_query = top_routes_query.join(SystemUser, Booking.created_by_user_id == SystemUser.id)\
                                                .filter(SystemUser.pos_id == pos_id)
        
        top_routes = top_routes_query.all()
        
        top_routes_data = [
            {'route': r.route, 'revenue': float(r.revenue), 'percentage': round((float(r.revenue) / total_revenue * 100), 1) if total_revenue > 0 else 0}
            for r in top_routes
        ]
        
        return jsonify({
            'totalRevenue': float(total_revenue),
            'monthlyGrowth': 12.5,  #  محاكاة مؤقتة
            'dailyAverage': round(daily_average, 2),
            'topRoutes': top_routes_data
        })
        
    except Exception as e:
        print(f"Error in get_comprehensive_financial_data: {e}")
        return jsonify({"error": "حدث خطأ في جلب البيانات المالية الشاملة"}), 500



@api_bp.route('/comprehensive-reports/operational-data', methods=['GET'])
def get_comprehensive_operational_data():
    """
    [مُعدّل] البيانات التشغيلية للتقارير الشاملة مع دعم الفلاتر
    """
    try:
        # --- [تعديل] قراءة الفلاتر ---
        date_from = request.args.get('dateFrom', date.today().replace(day=1).strftime('%Y-%m-%d'))
        date_to = request.args.get('dateTo', date.today().strftime('%Y-%m-%d'))

        # --- [تعديل] فلترة الاستعلامات ---
        trips_in_period = Trip.query.filter(Trip.date.between(date_from, date_to))
        
        total_trips = trips_in_period.count()
        completed_trips = trips_in_period.filter(Trip.status == 'مكتملة').count()
        cancelled_trips = trips_in_period.filter(Trip.status == 'ملغية').count()
        
        completion_rate = (completed_trips / total_trips * 100) if total_trips > 0 else 0
        
        # معدل الإشغال للفترة المحددة
        total_booked_seats = trips_in_period.with_entities(func.sum(Trip.booked_seats)).scalar() or 0
        total_capacity = trips_in_period.with_entities(func.sum(Trip.capacity)).scalar() or 1
        average_occupancy = (total_booked_seats / total_capacity * 100) if total_capacity > 0 else 0
        
        # استغلال الأسطول يبقى إحصائية عامة لا تتأثر بالتاريخ
        active_buses = Fleet.query.filter_by(status='active').count()
        total_buses = Fleet.query.count()
        bus_utilization = (active_buses / total_buses * 100) if total_buses > 0 else 0
        
        return jsonify({
            'totalTrips': total_trips,
            'completedTrips': completed_trips,
            'cancelledTrips': cancelled_trips,
            'completionRate': round(completion_rate, 1),
            'busUtilization': round(bus_utilization, 1),
            'averageOccupancy': round(average_occupancy, 1)
        })
        
    except Exception as e:
        print(f"Error in get_comprehensive_operational_data: {e}")
        return jsonify({"error": "حدث خطأ في جلب البيانات التشغيلية"}), 500
    
@api_bp.route('/comprehensive-reports/customer-data', methods=['GET'])
def get_comprehensive_customer_data():
    """
    [مُعدّل] بيانات العملاء للتقارير الشاملة مع دعم الفلاتر
    """
    try:
        # --- [تعديل] قراءة الفلاتر ---
        date_from = request.args.get('dateFrom', date.today().replace(day=1).strftime('%Y-%m-%d'))
        date_to = request.args.get('dateTo', date.today().strftime('%Y-%m-%d'))
        
        # --- [تعديل] فلترة الاستعلامات ---
        bookings_in_period = Booking.query.filter(Booking.booking_date.between(date_from, date_to))
        
        total_customers = bookings_in_period.with_entities(func.count(func.distinct(Booking.national_id))).scalar() or 0
        
        # العملاء الجدد هم العملاء الذين ظهروا في هذه الفترة
        new_customers = total_customers
        
        # متوسط قيمة الحجز في الفترة
        avg_booking_value = bookings_in_period.filter(Booking.booking_status == 'مؤكد')\
                                              .with_entities(func.avg(Booking.price)).scalar() or 0
        
        return jsonify({
            'totalCustomers': total_customers,
            'newCustomers': new_customers,
            'returningCustomers': 0, # تقدير هذا يتطلب منطقًا معقدًا
            'customerSatisfaction': 4.6, # قيمة وهمية
            'averageBookingValue': round(float(avg_booking_value), 2)
        })
        
    except Exception as e:
        print(f"Error in get_comprehensive_customer_data: {e}")
        return jsonify({"error": "حدث خطأ في جلب بيانات العملاء"}), 500

@api_bp.route('/comprehensive-reports/fleet-performance', methods=['GET'])
def get_fleet_performance():
    """
    [مُعدّل] تقرير أداء الأسطول مع دعم الفلاتر
    """
    try:
        # --- [تعديل] قراءة الفلاتر ---
        date_from = request.args.get('dateFrom')
        date_to = request.args.get('dateTo')
        pos_id = request.args.get('posId', 'all')
        
        fleet_data = []
        buses = Fleet.query.all()
        
        for bus in buses:
            # --- [تعديل] فلترة استعلامات الرحلات والإيرادات لكل حافلة ---
            trips_query = Trip.query.filter_by(bus_id=bus.id)
            if date_from and date_to:
                trips_query = trips_query.filter(Trip.date.between(date_from, date_to))
            
            bus_trips = trips_query.all()
            trip_count = len(bus_trips)
            
            total_booked = sum(trip.booked_seats for trip in bus_trips)
            total_capacity = sum(trip.capacity for trip in bus_trips)
            occupancy_rate = (total_booked / total_capacity * 100) if total_capacity > 0 else 0
            
            revenue_query = db.session.query(func.sum(Booking.price)).join(
                Trip, Booking.trip_id == Trip.id
            ).filter(
                Trip.bus_id == bus.id,
                Booking.booking_status == 'مؤكد'
            )
            
            if date_from and date_to:
                revenue_query = revenue_query.filter(Booking.booking_date.between(date_from, date_to))
                
            if pos_id != 'all':
                revenue_query = revenue_query.join(SystemUser, Booking.created_by_user_id == SystemUser.id)\
                                             .filter(SystemUser.pos_id == pos_id)

            revenue = revenue_query.scalar() or 0
            
            fleet_data.append({
                'busName': bus.name,
                'tripCount': trip_count,
                'occupancyRate': round(occupancy_rate, 0),
                'revenue': float(revenue),
                'status': bus.status
            })
        
        return jsonify({'fleetData': fleet_data})
        
    except Exception as e:
        print(f"Error in get_fleet_performance: {e}")
        return jsonify({"error": "حدث خطأ في جلب تقرير أداء الأسطول"}), 500

@api_bp.route('/comprehensive-reports/monthly-revenue', methods=['GET'])
def get_monthly_revenue():
    """
    [مُعدّل] الإيرادات الشهرية مع دعم فلتر نقطة البيع
    """
    try:
        # --- [تعديل] قراءة فلتر نقطة البيع (فلتر التاريخ غير مناسب لهذا الرسم البياني) ---
        pos_id = request.args.get('posId', 'all')
        
        monthly_data = []
        current_year = date.today().year
        
        for month in range(1, 13):
            month_str = f"{current_year}-{month:02d}"
            
            # --- [تعديل] إنشاء استعلام أساسي قابل للفلترة ---
            query = db.session.query(func.sum(Booking.price)).filter(
                func.substr(Booking.booking_date, 1, 7) == month_str,
                Booking.booking_status == 'مؤكد'
            )
            
            if pos_id != 'all':
                query = query.join(SystemUser, Booking.created_by_user_id == SystemUser.id)\
                             .filter(SystemUser.pos_id == pos_id)
            
            month_revenue = query.scalar() or 0
            
            month_names = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر']
            
            monthly_data.append({
                'month': month_names[month - 1],
                'revenue': float(month_revenue),
                'value': round(float(month_revenue) / 1000, 1)  # بالألف
            })
        
        return jsonify({'monthlyData': monthly_data})
        
    except Exception as e:
        print(f"Error in get_monthly_revenue: {e}")
        return jsonify({"error": "حدث خطأ في جلب الإيرادات الشهرية"}), 500

@api_bp.route('/comprehensive-reports/customer-behavior', methods=['GET'])
def get_customer_behavior():
    """
    [مُعدّل] تحليل سلوك العملاء مع دعم الفلاتر
    """
    try:
        # --- [تعديل] قراءة الفلاتر ---
        date_from = request.args.get('dateFrom')
        date_to = request.args.get('dateTo')
        pos_id = request.args.get('posId', 'all')

        # --- [تعديل] إنشاء استعلام أساسي قابل للفلترة ---
        base_query = Booking.query.filter(Booking.booking_status == 'مؤكد')
        if date_from and date_to:
            base_query = base_query.filter(Booking.booking_date.between(date_from, date_to))
        if pos_id != 'all':
            base_query = base_query.join(SystemUser, Booking.created_by_user_id == SystemUser.id)\
                                   .filter(SystemUser.pos_id == pos_id)

        # حساب أوقات الحجز المفضلة بناءً على الاستعلام المفلتر
        morning_bookings = base_query.join(Trip).filter(Trip.departure_time.between('06:00', '11:59')).count()
        afternoon_bookings = base_query.join(Trip).filter(Trip.departure_time.between('12:00', '17:59')).count()
        evening_bookings = base_query.join(Trip).filter(Trip.departure_time >= '18:00').count()
        
        total_bookings = morning_bookings + afternoon_bookings + evening_bookings
        
        # حساب المسارات المفضلة بناءً على الاستعلام المفلتر
        popular_routes_query = base_query.join(Trip).with_entities(Trip.route, func.count(Booking.id).label('bookings'))\
                                          .group_by(Trip.route).order_by(desc('bookings')).limit(4)
        
        popular_routes = popular_routes_query.all()
        
        total_route_bookings = sum(route.bookings for route in popular_routes)
        routes_data = [
            {'route': route.route, 'percentage': round((route.bookings / total_route_bookings) * 100) if total_route_bookings > 0 else 0}
            for route in popular_routes
        ]
        
        return jsonify({
            'timePreferences': {
                'morning': round((morning_bookings / total_bookings) * 100) if total_bookings > 0 else 0,
                'afternoon': round((afternoon_bookings / total_bookings) * 100) if total_bookings > 0 else 0,
                'evening': round((evening_bookings / total_bookings) * 100) if total_bookings > 0 else 0
            },
            'popularRoutes': routes_data
        })
        
    except Exception as e:
        print(f"Error in get_customer_behavior: {e}")
        return jsonify({"error": "حدث خطأ في جلب تحليل سلوك العملاء"}), 500
    
@api_bp.route('/pos', methods=['GET'])
def get_points_of_sale():
    """
    Fetches a list of all active points of sale.
    """
    try:
        pos_list = PointOfSale.query.all()

        return jsonify([pos.to_dict() for pos in pos_list])
    except Exception as e:
        print(f"Error fetching points of sale: {e}")
        return jsonify({"error": "An error occurred fetching points of sale"}), 500
    



@api_bp.route('/pos/<int:pos_id>/details', methods=['GET'])
def get_pos_details(pos_id):
    try:
        pos_point = PointOfSale.query.get_or_404(pos_id)
        
        # جلب الحجوزات المرتبطة بهذه النقطة
        # من خلال المستخدمين المرتبطين بها
        bookings = Booking.query.join(SystemUser)\
                        .filter(SystemUser.pos_id == pos_id)\
                        .order_by(Booking.created_at.desc()).all()
        
        # حساب بعض الإحصائيات
        total_revenue = sum(b.price for b in bookings if b.booking_status == 'مؤكد')
        
        pos_details = pos_point.to_dict()
        pos_details['bookingsCount'] = len(bookings)
        pos_details['totalRevenue'] = total_revenue
        pos_details['bookings'] = [b.to_dict() for b in bookings] # إرسال قائمة الحجوزات

        return jsonify(pos_details)
        
    except Exception as e:
        print(f"Error fetching POS details: {e}")
        return jsonify({"error": "An error occurred fetching POS details"}), 500