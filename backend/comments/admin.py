from django.contrib import admin
from .models import Comment

# Register your models here.
# ===== REGISTRE DE COMMENT =====
@admin.register(Comment)
class CommentAdmin(admin.ModelAdmin):
    list_display = ['id', 'user', 'post', 'parent', 'content_preview', 'score', 'created_at']
    list_filter = ['created_at']
    search_fields = ['content', 'user__username']
    
    def content_preview(self, obj):
        return obj.content[:50] + '...' if len(obj.content) > 50 else obj.content
    content_preview.short_description = 'Content'