# src/routes/settings.py
import os
from flask import current_app
from werkzeug.utils import secure_filename

from flask import Blueprint, request, jsonify
from src.models.booking import db, SystemSetting, Currency

settings_bp = Blueprint('settings', __name__, url_prefix='/api')

# --- Settings Endpoints ---
@settings_bp.route('/settings', methods=['GET'])
def get_settings():
    settings = SystemSetting.query.all()
    settings_dict = {setting.key: setting.value for setting in settings}
    
    # --- ADD THIS: Construct full URLs for frontend ---
    if settings_dict.get('companyLogo'):
        settings_dict['companyLogoUrl'] = f"/uploads/{settings_dict['companyLogo']}"
    if settings_dict.get('heroImage'):
        settings_dict['heroImageUrl'] = f"/uploads/{settings_dict['heroImage']}"
    # --- END ADDITION ---

    return jsonify(settings_dict)


@settings_bp.route('/settings', methods=['PUT'])
def update_settings():
    # This endpoint now handles multipart/form-data
    
    # 1. Update text-based settings from the form data
    settings_data = request.form.get('settings')
    if settings_data:
        import json
        data = json.loads(settings_data)
        for key, value in data.items():
            setting = SystemSetting.query.filter_by(key=key).first()
            if setting:
                setting.value = str(value)
            else:
                db.session.add(SystemSetting(key=key, value=str(value)))

    # 2. Handle file uploads
    files_to_process = {
        'companyLogo': request.files.get('companyLogo'),
        'heroImage': request.files.get('heroImage')
    }

    for key, file in files_to_process.items():
        if file and file.filename != '':
            filename = secure_filename(file.filename)
            save_path = os.path.join(current_app.config['UPLOAD_FOLDER'], filename)
            file.save(save_path)
            
            # Save the filename to the database
            setting = SystemSetting.query.filter_by(key=key).first()
            if setting:
                setting.value = filename
            else:
                db.session.add(SystemSetting(key=key, value=filename))

    db.session.commit()
    return jsonify({'message': 'تم تحديث الإعدادات بنجاح'})

# --- Currency Endpoints ---
@settings_bp.route('/currencies', methods=['GET'])
def get_currencies():
    currencies = Currency.query.order_by(Currency.is_default.desc(), Currency.id.asc()).all()
    return jsonify([c.to_dict() for c in currencies])

@settings_bp.route('/currencies', methods=['POST'])
def create_currency():
    data = request.get_json()
    new_currency = Currency(
        name=data['name'],
        code=data['code'].upper(),
        symbol=data['symbol'],
        exchange_rate=float(data['exchangeRate']),
        is_active=data.get('isActive', True)
    )
    db.session.add(new_currency)
    db.session.commit()
    return jsonify(new_currency.to_dict()), 201

@settings_bp.route('/currencies/<int:currency_id>', methods=['PUT'])
def update_currency(currency_id):
    currency = Currency.query.get_or_404(currency_id)
    data = request.get_json()
    
    currency.name = data.get('name', currency.name)
    currency.code = data.get('code', currency.code).upper()
    currency.symbol = data.get('symbol', currency.symbol)
    currency.exchange_rate = float(data.get('exchangeRate', currency.exchange_rate))
    currency.is_active = data.get('isActive', currency.is_active)
    
    db.session.commit()
    return jsonify(currency.to_dict())

@settings_bp.route('/currencies/<int:currency_id>', methods=['DELETE'])
def delete_currency(currency_id):
    currency = Currency.query.get_or_404(currency_id)
    if currency.is_default:
        return jsonify({'error': 'لا يمكن حذف العملة الافتراضية'}), 400
        
    db.session.delete(currency)
    db.session.commit()
    return jsonify({'message': 'تم حذف العملة بنجاح'})

@settings_bp.route('/currencies/<int:currency_id>/set-default', methods=['POST'])
def set_default_currency(currency_id):
    # First, set all other currencies to not be default
    Currency.query.update({Currency.is_default: False})
    
    # Then, set the selected one as default
    target_currency = Currency.query.get_or_404(currency_id)
    target_currency.is_default = True
    
    # Also update the main system setting for default currency
    setting = SystemSetting.query.filter_by(key='currency').first()
    if setting:
        setting.value = target_currency.code
    else:
        db.session.add(SystemSetting(key='currency', value=target_currency.code))

    db.session.commit()
    return jsonify({'message': f'تم تعيين {target_currency.name} كالعملة الافتراضية'})