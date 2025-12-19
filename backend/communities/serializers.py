from rest_framework import serializers
from drf_spectacular.utils import extend_schema_field, OpenApiTypes
from .models import Community

class CommunitySerializer(serializers.ModelSerializer):
    owner_username = serializers.CharField(source='owner.username', read_only=True)
    subscribers_count = serializers.IntegerField(read_only=True)
    posts_count = serializers.IntegerField(read_only=True)
    comments_count = serializers.IntegerField(read_only=True)
    
    is_subscribed = serializers.SerializerMethodField()
    is_owner = serializers.SerializerMethodField()

    class Meta:
        model = Community
        fields = [
            'id', 
            'name', 
            'display_name', 
            'slug', 
            'avatar_url', 
            'banner_url', 
            'created_at', 
            'owner_username',
            'subscribers_count', 
            'posts_count',
            'comments_count',
            'is_subscribed',
            'is_owner'
        ]
        read_only_fields = ['slug', 'created_at', 'owner_username']

    @extend_schema_field(OpenApiTypes.BOOL)
    def get_is_subscribed(self, obj):
        # Use annotated value if available to avoid N+1 queries
        if hasattr(obj, 'is_subscribed_bool'):
            return obj.is_subscribed_bool
            
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return obj.subscribers.filter(id=request.user.id).exists()
        return False

    @extend_schema_field(OpenApiTypes.BOOL)
    def get_is_owner(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            # Use owner_id if available to avoid fetching the owner object if not needed
            # But since we select_related('owner'), accessing obj.owner is cheap
            return obj.owner_id == request.user.id
        return False