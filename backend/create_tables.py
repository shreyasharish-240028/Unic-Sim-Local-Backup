from app import app, db  # import your app and db from your app module

with app.app_context():
    db.create_all()
    print("Tables created successfully!")
