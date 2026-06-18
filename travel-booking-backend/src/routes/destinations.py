from flask import Blueprint, request, jsonify
from src.models.destination import Destination
from src.models.booking import db

destinations_bp = Blueprint('destinations', __name__)

@destinations_bp.route('/destinations', methods=['GET'])
def get_destinations():
    try:
        destinations = Destination.query.all()
        return jsonify([destination.to_dict() for destination in destinations])
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@destinations_bp.route('/destinations', methods=['POST'])
def create_destination():
    try:
        data = request.get_json()
        
        # التحقق من وجود الرمز مسبقاً
        existing = Destination.query.filter_by(code=data['code']).first()
        if existing:
            return jsonify({'error': 'رمز الوجهة موجود مسبقاً'}), 400
        
        destination = Destination(
            name=data['name'],
            code=data['code'].upper(),
            description=data.get('description', '')
        )
        
        db.session.add(destination)
        db.session.commit()
        
        return jsonify(destination.to_dict()), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@destinations_bp.route('/destinations/<int:destination_id>', methods=['PUT'])
def update_destination(destination_id):
    try:
        destination = Destination.query.get_or_404(destination_id)
        data = request.get_json()
        
        # التحقق من عدم تكرار الرمز
        if data.get('code') and data['code'] != destination.code:
            existing = Destination.query.filter_by(code=data['code']).first()
            if existing:
                return jsonify({'error': 'رمز الوجهة موجود مسبقاً'}), 400
        
        destination.name = data.get('name', destination.name)
        destination.code = data.get('code', destination.code).upper()
        destination.description = data.get('description', destination.description)
        
        db.session.commit()
        
        return jsonify(destination.to_dict())
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@destinations_bp.route('/destinations/<int:destination_id>', methods=['DELETE'])
def delete_destination(destination_id):
    try:
        destination = Destination.query.get_or_404(destination_id)
        
        db.session.delete(destination)
        db.session.commit()
        
        return jsonify({'message': 'تم حذف الوجهة بنجاح'})
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

