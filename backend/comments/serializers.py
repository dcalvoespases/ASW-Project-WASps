from rest_framework import serializers
from drf_spectacular.utils import extend_schema_field, OpenApiTypes
from .models import Comment
from accounts.serializers import UserSerializer

class CommentSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)
    replies = serializers.SerializerMethodField()
    vote_score = serializers.IntegerField(source='score', read_only=True)
    upvotes_count = serializers.SerializerMethodField()
    downvotes_count = serializers.SerializerMethodField()
    user_vote = serializers.SerializerMethodField()
    is_owner = serializers.SerializerMethodField()
    is_saved = serializers.SerializerMethodField()
    post_title = serializers.CharField(source='post.title', read_only=True)
    community_name = serializers.CharField(source='post.community.name', read_only=True, allow_null=True)
    community_slug = serializers.CharField(source='post.community.slug', read_only=True, allow_null=True)
    community_avatar_url = serializers.ImageField(source='post.community.avatar_url', read_only=True, allow_null=True)

    class Meta:
        model = Comment
        fields = [
            'id', 'post', 'user', 'parent', 'content', 
            'created_at', 'updated_at', 'vote_score', 
            'upvotes_count', 'downvotes_count',
            'replies', 'user_vote', 'is_owner', 'is_saved',
            'post_title', 'community_name', 'community_slug', 'community_avatar_url'
        ]

        read_only_fields = ['created_at', 'updated_at', 'user', 'post', 'parent']

    @extend_schema_field(OpenApiTypes.INT)
    def get_upvotes_count(self, obj):
        return getattr(obj, 'upvotes_count_annotated', obj.upvotes.count())

    @extend_schema_field(OpenApiTypes.INT)
    def get_downvotes_count(self, obj):
        return getattr(obj, 'downvotes_count_annotated', obj.downvotes.count())

    @extend_schema_field(serializers.ListField(child=serializers.DictField())) # Recursive type hint is tricky, using DictField for simplicity or 'CommentSerializer' string if supported
    def get_replies(self, obj):
        if hasattr(obj, 'prefetched_replies'):
            return CommentSerializer(obj.prefetched_replies, many=True, context=self.context).data
        if obj.replies.exists():
            return CommentSerializer(obj.replies.all(), many=True, context=self.context).data
        return []

    @extend_schema_field(OpenApiTypes.INT)
    def get_user_vote(self, obj):
        if hasattr(obj, 'user_vote_val'):
            return obj.user_vote_val
            
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            if request.user in obj.upvotes.all():
                return 1
            if request.user in obj.downvotes.all():
                return -1
        return 0

    @extend_schema_field(OpenApiTypes.BOOL)
    def get_is_owner(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return obj.user == request.user
        return False

    @extend_schema_field(OpenApiTypes.BOOL)
    def get_is_saved(self, obj):
        if hasattr(obj, 'is_saved_bool'):
            return obj.is_saved_bool
            
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return request.user in obj.saved_by.all()
        return False

    def create(self, validated_data):
        request = self.context.get('request')
        validated_data['user'] = request.user
        return super().create(validated_data)

class CommentCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating top-level comments only (no parent)"""
    user = UserSerializer(read_only=True)

    class Meta:
        model = Comment
        fields = ['id', 'post', 'user', 'content', 'created_at', 'updated_at']
        read_only_fields = ['created_at', 'updated_at', 'user', 'post']

    def create(self, validated_data):
        request = self.context.get('request')
        validated_data['user'] = request.user
        # Ensure parent is None for top-level comments
        validated_data['parent'] = None
        return super().create(validated_data)
