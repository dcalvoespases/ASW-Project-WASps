import json
from pathlib import Path

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from accounts.models import CustomUser


class Command(BaseCommand):
    help = 'Crea o actualiza usuarios de desarrollo desde un JSON (email, username, api_key, name).'

    def add_arguments(self, parser):
        parser.add_argument(
            '--file', '-f', type=str, default='dev/mock_users.json',
            help='Ruta al archivo JSON con usuarios de mock.'
        )

    def handle(self, *args, **options):
        file_path = Path(options['file'])
        if not file_path.exists():
            raise CommandError(f'File not found: {file_path}')

        try:
            data = json.loads(file_path.read_text(encoding='utf-8'))
        except Exception as e:
            raise CommandError(f'Error reading JSON file: {e}')

        created = 0
        updated = 0

        with transaction.atomic():
            for entry in data:
                email = entry.get('email')
                username = entry.get('username')
                api_key = entry.get('api_key')
                name = entry.get('name', '')

                if not email or not username or not api_key:
                    self.stdout.write(self.style.WARNING(f'Skipping invalid entry: {entry}'))
                    continue

                user, created_flag = CustomUser.objects.get_or_create(
                    email=email,
                    defaults={'username': username, 'name': name}
                )

                changed = False
                if user.username != username:
                    user.username = username
                    changed = True

                if user.api_key != api_key:
                    user.api_key = api_key
                    changed = True

                if name and user.name != name:
                    user.name = name
                    changed = True

                if changed:
                    user.save()

                if created_flag:
                    created += 1
                    self.stdout.write(self.style.SUCCESS(f'Created user: {username} ({email})'))
                else:
                    updated += 1
                    self.stdout.write(self.style.SUCCESS(f'Updated user: {username} ({email})'))

        self.stdout.write(self.style.NOTICE(f'Done. Created: {created}, Updated: {updated}'))
