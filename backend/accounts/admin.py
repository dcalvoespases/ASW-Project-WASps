from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from .models import CustomUser


@admin.register(CustomUser)
class CustomUserAdmin(UserAdmin):
    """
    Configuración del panel de administración para CustomUser.
    """
    model = CustomUser
    readonly_fields = ('api_key',)
    
    # Campos que se muestran en la lista de usuarios
    list_display = ('username', 'email', 'api_key', 'name', 'google_id', 'is_staff', 'is_active', 'date_joined', 'get_post_count')
    list_filter = ('is_staff', 'is_superuser', 'is_active', 'date_joined')
    
    # Campos de búsqueda
    search_fields = ('email', 'username', 'name', 'google_id', 'api_key')
    
    # Orden por defecto
    ordering = ('-date_joined',)
    
    # Configuración de los formularios de edición
    fieldsets = (
        (None, {'fields': ('email', 'password', 'api_key')}),
        ('Perfil Público', {'fields': ('username', 'name', 'bio', 'avatar_url', 'banner_url')}),
        ('Información de Google', {'fields': ('google_id',)}),
        ('Permisos', {'fields': ('is_active', 'is_staff', 'is_superuser', 'groups', 'user_permissions')}),
        ('Fechas Importantes', {'fields': ('last_login', 'date_joined')}),
    )
    
    # Configuración del formulario de creación de usuario
    add_fieldsets = (
        (None, {
            'classes': ('wide',),
            'fields': ('email', 'username', 'password1', 'password2', 'is_staff', 'is_active')}
        ),
    )
    
    # Método personalizado para mostrar número de posts
    def get_post_count(self, obj):
        """Muestra el número de posts del usuario"""
        return obj.post_count
    get_post_count.short_description = 'Posts'

