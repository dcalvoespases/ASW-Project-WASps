import os

# Worker class - usar gevent para operaciones I/O asíncronas
worker_class = 'gevent'

# REDUCIR workers - Railway tiene memoria limitada
workers = 2  # o máximo 3 para Railway

# Conexiones concurrentes por worker (gevent maneja muchas simultáneas)
worker_connections = 1000

# Timeout para requests lentos
timeout = 120
graceful_timeout = 120

# Bind
port = os.environ.get('PORT', '8000')
bind = f"0.0.0.0:{port}"

# Logs
accesslog = '-'
errorlog = '-'
loglevel = 'info'  # Cambia a info, debug es muy verboso
