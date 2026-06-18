from flask import Blueprint, request, jsonify
from src.models.booking import Fleet, db
import json

seat_layout_bp = Blueprint('seat_layout', __name__)

@seat_layout_bp.route('/fleet/<int:fleet_id>/seat_layout', methods=['GET'])
def get_seat_layout(fleet_id):
    try:
        fleet = Fleet.query.get_or_404(fleet_id)
        
        if fleet.seat_layout:
            seat_layout = json.loads(fleet.seat_layout)
            return jsonify(seat_layout)
        else:
            # إرجاع تخطيط افتراضي إذا لم يكن موجود
            default_layout = {
                'rows': 10,
                'cols': 4,
                'seats': []
            }
            
            # إنشاء مقاعد افتراضية بناءً على سعة الحافلة
            capacity = fleet.capacity or 40
            rows = (capacity + 3) // 4  # تقريب لأعلى
            
            for row in range(1, rows + 1):
                for col in range(1, 5):
                    if len(default_layout['seats']) < capacity:
                        default_layout['seats'].append({
                            'id': f'{row}-{col}',
                            'row': row,
                            'col': col,
                            'status': 'available',
                            'price': 100,
                            'type': 'normal'
                        })
            
            default_layout['rows'] = rows
            return jsonify(default_layout)
            
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@seat_layout_bp.route('/fleet/<int:fleet_id>/seat_layout', methods=['PUT'])
def update_seat_layout(fleet_id):
    try:
        fleet = Fleet.query.get_or_404(fleet_id)
        data = request.get_json()
        
        # تحويل البيانات إلى JSON string
        fleet.seat_layout = json.dumps(data)
        
        db.session.commit()
        
        return jsonify({'message': 'تم حفظ تخطيط المقاعد بنجاح', 'seat_layout': data})
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@seat_layout_bp.route('/fleet/<int:fleet_id>/seat_layout/revenue', methods=['GET'])
def get_seat_layout_revenue(fleet_id):
    try:
        fleet = Fleet.query.get_or_404(fleet_id)
        
        if not fleet.seat_layout:
            return jsonify({'total_revenue': 0, 'available_seats': 0, 'total_seats': 0})
        
        seat_layout = json.loads(fleet.seat_layout)
        seats = seat_layout.get('seats', [])
        
        total_revenue = 0
        available_seats = 0
        total_seats = len(seats)
        
        for seat in seats:
            if seat.get('status') == 'available':
                available_seats += 1
                total_revenue += seat.get('price', 0)
        
        return jsonify({
            'total_revenue': total_revenue,
            'available_seats': available_seats,
            'total_seats': total_seats,
            'occupancy_rate': (total_seats - available_seats) / total_seats * 100 if total_seats > 0 else 0
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

