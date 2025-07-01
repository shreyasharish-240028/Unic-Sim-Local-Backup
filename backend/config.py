import os

class Config:
    WORDPRESS_SITE = os.getenv("WORDPRESS_SITE", "https://unicgate.org")
    JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY", "default_dev_key")
    JWT_ALGORITHM = os.getenv("JWT_ALGORITHM", "HS256")
    SQLALCHEMY_DATABASE_URI = os.getenv("DATABASE_URL", "postgresql://postgres:DarshanAniket123@157.173.204.144:5432/simulationdb")
    SQLALCHEMY_TRACK_MODIFICATIONS = False
