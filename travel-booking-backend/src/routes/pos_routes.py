from flask import Blueprint, request, jsonify
from src.models.PointOfSale import PointOfSale
from src.models.booking import db

pos_bp = Blueprint('pos', __name__, url_prefix='/api/pos')

@pos_bp.route('/', methods=['GET'])
def get_all_pos():
    try:
        pos_points = PointOfSale.query.all()
        return jsonify([pos.to_dict() for pos in pos_points])
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@pos_bp.route('/', methods=['POST'])
def create_pos():
    data = request.get_json()
    if not data or not data.get('name') or not data.get('code'):
        return jsonify({'error': 'Name and code are required'}), 400
    
    new_pos = PointOfSale(
        name=data.get('name'),
        code=data.get('code'),
        address=data.get('address'),
        phone=data.get('phone'),
        manager=data.get('manager'),
        employees=data.get('employees'),
        status=data.get('status', 'نشط'),
        region=data.get('region'),
        opening_hours=data.get('openingHours')
    )
    db.session.add(new_pos)
    db.session.commit()
    return jsonify(new_pos.to_dict()), 201

@pos_bp.route('/<int:pos_id>', methods=['PUT'])
def update_pos(pos_id):
    pos = PointOfSale.query.get_or_404(pos_id)
    data = request.get_json()
    
    pos.name = data.get('name', pos.name)
    pos.code = data.get('code', pos.code)
    pos.address = data.get('address', pos.address)
    pos.phone = data.get('phone', pos.phone)
    pos.manager = data.get('manager', pos.manager)
    pos.employees = data.get('employees', pos.employees)
    pos.status = data.get('status', pos.status)
    pos.region = data.get('region', pos.region)
    pos.opening_hours = data.get('openingHours', pos.opening_hours)
    
    db.session.commit()
    return jsonify(pos.to_dict())

@pos_bp.route('/<int:pos_id>', methods=['DELETE'])
def delete_pos(pos_id):
    pos = PointOfSale.query.get_or_404(pos_id)
    db.session.delete(pos)
    db.session.commit()
    return jsonify({'message': 'Point of sale deleted successfully'})