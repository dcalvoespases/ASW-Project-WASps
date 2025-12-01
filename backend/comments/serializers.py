from rest_framework import serializers
from drf_spectacular.utils import extend_schema_field, OpenApiTypes
from .models import Comment
from accounts.serializers import UserSerializer

class CommentSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)
    replies = serializers.SerializerMethodField()
    vote_score = serializers.IntegerField(source='score', read_only=True)
    user_vote = serializers.SerializerMethodField()
    is_owner = serializers.SerializerMethodField()

    class Meta:
        model = Comment
        fields = [
            'id', 'post', 'user', 'parent', 'content', 
            'created_at', 'updated_at', 'vote_score', 
            'replies', 'user_vote', 'is_owner'
        ]
        read_only_fields = ['created_at', 'updated_at', 'user', 'post']

    @extend_schema_field(serializers.ListField(child=serializers.DictField())) # Recursive type hint is tricky, using DictField for simplicity or 'CommentSerializer' string if supported
    def get_replies(self, obj):
        if obj.replies.exists():
            return CommentSerializer(obj.replies.all(), many=True, context=self.context).data
        return []

    @extend_schema_field(OpenApiTypes.INT)
    def get_user_vote(self, obj):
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

    def create(self, validated_data):
        request = self.context.get('request')
        validated_data['user'] = request.user
        return super().create(validated_data)
