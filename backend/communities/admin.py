from django.contrib import admin
from .models import Community

# Register your models here.

# ===== REGISTRE DE COMMUNITY =====
@admin.register(Community)
class CommunityAdmin(admin.ModelAdmin):
    list_display = ('display_name', 'name', 'slug', 'owner', 'count_subscribers', 'count_posts')
    search_fields = ('name', 'display_name')
    prepopulated_fields = {'slug': ('name',)}