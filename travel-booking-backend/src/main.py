import os
import sys

# DON'T CHANGE THIS !!!
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

from src.models.booking import db, SystemUser 
from flask import Flask, send_from_directory
from flask_cors import CORS
from flask_migrate import Migrate
from src.models.booking import db 
# استيراد النماذج والمسارات الجديدة
from src.routes.destinations import destinations_bp
from src.routes.seat_layout import seat_layout_bp
from src.models.destination import Destination
from src.routes.api import api_bp
from src.routes.pos_routes import pos_bp
from src.routes.settings import settings_bp

app = Flask(__name__, static_folder=os.path.join(os.path.dirname(__file__), 'static'))
app.config['SECRET_KEY'] = 'asdf#FGSgvasgf$5$WGT'


UPLOAD_FOLDER = os.path.join(app.static_folder, 'uploads')
if not os.path.exists(UPLOAD_FOLDER):
    os.makedirs(UPLOAD_FOLDER)
app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER
# Enable CORS
CORS(app, origins='*')

app.register_blueprint(api_bp)
# تسجيل المسارات الجديدة
app.register_blueprint(destinations_bp, url_prefix='/api')
app.register_blueprint(seat_layout_bp, url_prefix='/api')
app.register_blueprint(pos_bp)
app.register_blueprint(settings_bp, url_prefix='/api') # <-- 2. أضف سطر التسجيل هذا


# Database configuration
# تأكد من أن المسار صحيح. هذا الكود يفترض وجود مجلد 'database' داخل نفس مجلد 'main.py'


# Database configuration for PostgreSQL
DB_USER = "travel_user "
DB_PASSWORD = "123456" # <--- !! أدخل كلمة المرور التي أنشأتها هنا
DB_HOST = "localhost"
DB_PORT = "5432"
DB_NAME = "travel_booking_db"

app.config['SQLALCHEMY_DATABASE_URI'] = f"postgresql://{DB_USER}:{DB_PASSWORD}@{DB_HOST}:{DB_PORT}/{DB_NAME}"
# Initialize database
def create_super_admin_if_not_exists(app_instance):
    with app_instance.app_context():
        # Check if any user with the 'super_admin' role exists
        super_admin_exists = SystemUser.query.filter_by(role='super_admin').first()
        
        if not super_admin_exists:
            print("No super admin found. Creating one...")
            admin_user = SystemUser(
                username='admin',
                password='admin123', # In a real production app, use a hashed password
                name='المدير العام',
                role='super_admin',
                email='admin@example.com',
                status='active'
            )
            db.session.add(admin_user)
            db.session.commit()
            print("Super admin 'admin' with password 'admin123' created.")
        else:
            print("Super admin already exists.")

db.init_app(app)

migrate = Migrate(app, db)

#with app.app_context():
 #   db.create_all()
  #  create_super_admin_if_not_exists(app)


@app.route('/', defaults={'path': ''})
@app.route('/<path:path>')
def serve(path):
    static_folder_path = app.static_folder
    if static_folder_path is None:
            return "Static folder not configured", 404

    if path != "" and os.path.exists(os.path.join(static_folder_path, path)):
        return send_from_directory(static_folder_path, path)
    else:
        index_path = os.path.join(static_folder_path, 'index.html')
        if os.path.exists(index_path):
            return send_from_directory(static_folder_path, 'index.html')
        else:
            return "index.html not found", 404


if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)

# V V V  أضف هذا الكود الجديد هنا  V V V
@app.cli.command("create-admin")
def create_admin():
    """A command to create the initial super admin."""
    create_super_admin_if_not_exists(app)

# V V V  أضف هذا الكود في نهاية ملف main.py  V V V
@app.cli.command("hash-passwords")
def hash_existing_passwords():
    """A command to hash all existing plaintext passwords in the database."""
    with app.app_context():
        users = SystemUser.query.all()
        if not users:
            print("No users found to migrate.")
            return

        hashed_count = 0
        for user in users:
            # تحقق إذا كانت كلمة المرور تبدأ بـ 'pbkdf2:sha256' لتجنب إعادة التجزئة
            if not user.password.startswith('pbkdf2:sha256'):
                print(f"Hashing password for user: {user.username}")
                user.set_password(user.password)
                hashed_count += 1
            else:
                print(f"Password for user {user.username} is already hashed. Skipping.")

        if hashed_count > 0:
            db.session.commit()
            print(f"Successfully hashed {hashed_count} passwords.")
        else:
            print("No new passwords needed hashing.")