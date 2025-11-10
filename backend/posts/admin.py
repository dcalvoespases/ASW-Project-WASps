from django.contrib import admin
from .models import Post, Community, Comment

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

# ===== REGISTRE DE COMMENT =====
@admin.register(Comment)
class CommentAdmin(admin.ModelAdmin):
    list_display = ['id', 'user', 'post', 'parent', 'content_preview', 'score', 'created_at']
    list_filter = ['created_at']
    search_fields = ['content', 'user__username']
    
    def content_preview(self, obj):
        return obj.content[:50] + '...' if len(obj.content) > 50 else obj.content
    content_preview.short_description = 'Content'