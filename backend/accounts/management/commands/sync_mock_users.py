import json
import os
from pathlib import Path

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from accounts.models import CustomUser


class Command(BaseCommand):
    help = 'Sincroniza usuarios mock desde mock_users.json en la raíz del proyecto'

    def add_arguments(self, parser):
        parser.add_argument(
            '--file', '-f', type=str, default=None,
            help='Ruta al archivo JSON con usuarios de mock (si no se proporciona, busca en raíz).'
        )

    def handle(self, *args, **options):
        from django.conf import settings

        # Determinar ruta del JSON
        if options['file']:
            json_path = options['file']
        else:
            # Intentar primero en backend/fixtures (para producción/Railway)
            fixtures_path = os.path.join(settings.BASE_DIR, 'fixtures', 'mock_users.json')
            # Intentar luego en dev/ (para desarrollo local)
            dev_path = os.path.join(settings.BASE_DIR.parent, 'dev', 'mock_users.json')
            
            if os.path.exists(fixtures_path):
                json_path = fixtures_path
            else:
                json_path = dev_path

        self.stdout.write(f"📂 Buscando JSON en: {json_path}")

        if not os.path.exists(json_path):
            raise CommandError(f'❌ No se encontró el archivo: {json_path}')

        try:
            with open(json_path, 'r', encoding='utf-8') as f:
                users_data = json.load(f)
        except Exception as e:
            raise CommandError(f'❌ Error leyendo JSON: {e}')

        count_created = 0
        count_updated = 0

        with transaction.atomic():
            for u_data in users_data:
                username = u_data.get('username')
                email = u_data.get('email')
                api_key = u_data.get('api_key')
                name = u_data.get('name', '')

                if not username or not email or not api_key:
                    self.stdout.write(self.style.WARNING(f'⚠️  Entrada incompleta (saltada): {u_data}'))
                    continue

                # Buscamos por email (más robusto que username)
                user, created = CustomUser.objects.get_or_create(
                    email=email,
                    defaults={
                        'username': username,
                        'name': name,
                        'api_key': api_key,
                    }
                )

                # Verificar si necesitamos actualizar username, name o api_key
                changed = False
                if user.username != username:
                    user.username = username
                    changed = True
                if user.name != name:
                    user.name = name
                    changed = True
                if user.api_key != api_key:
                    user.api_key = api_key
                    changed = True

                if changed:
                    user.save()
                    if not created:
                        count_updated += 1
                        self.stdout.write(f"   ✏️  Token/datos actualizados para: {username}")

                if created:
                    user.set_unusable_password()  # No password login
                    user.save()
                    count_created += 1
                    self.stdout.write(self.style.SUCCESS(f"   ✨ Usuario creado: {username}"))

        self.stdout.write(
            self.style.SUCCESS(
                f'✅ Sincronización completa. Creados: {count_created}, Actualizados: {count_updated}'
            )
        )
