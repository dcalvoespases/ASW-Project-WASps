import multiprocessing

# Worker class - usar gevent para operaciones I/O asíncronas
worker_class = 'gevent'

# Número de workers (ajustable según tus necesidades)
workers = multiprocessing.cpu_count() * 2 + 1

# Conexiones concurrentes por worker
worker_connections = 1000

# Timeout para requests lentos (en segundos)
timeout = 120
graceful_timeout = 120

# Bind (Railway usa la variable de entorno PORT)
import os
port = os.environ.get('PORT', '8000')
bind = f"0.0.0.0:{port}"

# Logs
accesslog = '-'
errorlog = '-'
loglevel = 'info'
