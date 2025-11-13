from django.contrib import admin
from .models import Post

# Register your models here.
# ===== REGISTRE DE POST =====
@admin.register(Post)
class PostAdmin(admin.ModelAdmin):
    list_display = ('title', 'user', 'community', 'created_at', 'total_votes')
    list_filter = ('community', 'user')
    search_fields = ('title', 'body')
    list_editable = ('community',)


