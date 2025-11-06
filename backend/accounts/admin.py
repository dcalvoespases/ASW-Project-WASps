from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from .models import CustomUser


@admin.register(CustomUser)
class CustomUserAdmin(UserAdmin):
    """
    Configuración del panel de administración para CustomUser.
    """
    model = CustomUser
    
    # Campos que se muestran en la lista de usuarios
    list_display = ('email', 'first_name', 'last_name', 'is_staff', 'is_active', 'google_id', 'date_joined')
    list_filter = ('is_staff', 'is_superuser', 'is_active', 'date_joined')
    
    # Campos de búsqueda
    search_fields = ('email', 'first_name', 'last_name', 'google_id')
    
    # Orden por defecto
    ordering = ('-date_joined',)
    
    # Configuración de los formularios de edición
    fieldsets = (
        (None, {'fields': ('email', 'password')}),
        ('Información Personal', {'fields': ('first_name', 'last_name', 'avatar_url')}),
        ('Información de Google', {'fields': ('google_id',)}),
        ('Permisos', {'fields': ('is_active', 'is_staff', 'is_superuser', 'groups', 'user_permissions')}),
        ('Fechas Importantes', {'fields': ('last_login', 'date_joined')}),
    )
    
    # Configuración del formulario de creación de usuario
    add_fieldsets = (
        (None, {
            'classes': ('wide',),
            'fields': ('email', 'password1', 'password2', 'is_staff', 'is_active')}
        ),
    )

