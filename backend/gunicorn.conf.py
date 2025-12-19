import os

# Usar gthread es más robusto para Django estándar con base de datos SQL
worker_class = 'gthread'
workers = 2
threads = 4
timeout = 120
graceful_timeout = 120

preload_app = True

port = os.environ.get('PORT', '8000')
bind = f"0.0.0.0:{port}"

accesslog = '-'
errorlog = '-'
loglevel = 'info'  # Cambiar a info, debug es muy verboso
