import requests
from config import Config

def wp_login(username, password):
    url = f"{Config.WORDPRESS_SITE}/wp-json/jwt-auth/v1/token"
    res = requests.post(url, json={"username": username, "password": password})
    return res.json(), res.status_code

def wp_signup(username, email, password):
    url = f"{Config.WORDPRESS_SITE}/wp-json/custom/v1/signup"  
    res = requests.post(url, json={"username": username, "email": email, "password": password})
    return res.json(), res.status_code

def wp_forgot_password(email):
    url = f"{Config.WORDPRESS_SITE}/wp-json/custom/v1/forgot-password"
    res = requests.post(url, json={"email": email})
    return res.json(), res.status_code
