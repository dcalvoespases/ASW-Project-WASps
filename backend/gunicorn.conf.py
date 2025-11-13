import os

worker_class = 'gevent'
workers = 2
worker_connections = 1000
timeout = 120
graceful_timeout = 120

# Desactiva preload para que el monkey-patch se ejecute primero
preload_app = False  # Añade esta línea

port = os.environ.get('PORT', '8000')
bind = f"0.0.0.0:{port}"

accesslog = '-'
errorlog = '-'
loglevel = 'info'  # Cambiar a info, debug es muy verboso
