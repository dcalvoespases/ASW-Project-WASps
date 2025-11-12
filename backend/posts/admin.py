from django.contrib import admin
from .models import Post, Community

# Register your models here.
# ===== REGISTRE DE POST =====
@admin.register(Post)
class PostAdmin(admin.ModelAdmin):
    list_display = ('title', 'user', 'community', 'created_at', 'total_votes')
    list_filter = ('community', 'user')
    search_fields = ('title', 'body')
    list_editable = ('community',)

# ===== REGISTRE DE COMMUNITY =====
@admin.register(Community)
class CommunityAdmin(admin.ModelAdmin):
    list_display = ('display_name', 'name', 'slug', 'owner', 'count_subscribers', 'count_posts')
    search_fields = ('name', 'display_name')
    prepopulated_fields = {'slug': ('name',)}

