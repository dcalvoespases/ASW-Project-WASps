# accounts/management/commands/update_site.py

from django.core.management.base import BaseCommand
from django.contrib.sites.models import Site
from django.conf import settings


class Command(BaseCommand):
    help = 'Actualiza el Site con el dominio correcto para producción'

    def handle(self, *args, **options):
        # Obtener el dominio desde settings
        domain = settings.RAILWAY_URL if settings.RAILWAY_URL != 'localhost' else 'localhost:8000'
        
        try:
            site = Site.objects.get_current()
            
            # Actualizar si es diferente
            if site.domain != domain:
                old_domain = site.domain
                site.domain = domain
                site.name = 'WASps'
                site.save()
                
                self.stdout.write(
                    self.style.SUCCESS(
                        f'✅ Site actualizado: {old_domain} → {domain}'
                    )
                )
            else:
                self.stdout.write(
                    self.style.SUCCESS(
                        f'✅ Site ya está configurado correctamente: {domain}'
                    )
                )
                
        except Site.DoesNotExist:
            # Crear el site si no existe
            site = Site.objects.create(
                id=settings.SITE_ID,
                domain=domain,
                name='WASps'
            )
            self.stdout.write(
                self.style.SUCCESS(
                    f'✅ Site creado: {domain}'
                )
            )
