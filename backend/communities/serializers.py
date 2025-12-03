# communities/serializers.py
from rest_framework import serializers
from .models import Community

class CommunitySerializer(serializers.ModelSerializer):
    subscribers_count = serializers.IntegerField(source='count_subscribers', read_only=True)
    posts_count = serializers.IntegerField(source='count_posts', read_only=True)
    is_subscribed = serializers.SerializerMethodField()
    owner_username = serializers.CharField(source='owner.username', read_only=True)

    class Meta:
        model = Community
        fields = [
            'name', 'display_name', 'slug', 
            'avatar_url', 'banner_url', 
            'created_at', 'owner_username',
            'subscribers_count', 'posts_count', 'is_subscribed'
        ]
        read_only_fields = ['slug', 'created_at']

    def get_is_subscribed(self, obj):
        user = self.context['request'].user
        if user.is_authenticated:
            return obj.subscribers.filter(id=user.id).exists()
        return False