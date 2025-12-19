from rest_framework import serializers
from drf_spectacular.utils import extend_schema_field, OpenApiTypes
from .models import Post
from comments.serializers import CommentSerializer
from accounts.serializers import UserSerializer

class PostSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)
    community_name = serializers.CharField(source='community.name', read_only=True)
    community_slug = serializers.CharField(source='community.slug', read_only=True)
    community_avatar_url = serializers.ImageField(source='community.avatar_url', read_only=True, allow_null=True)
    is_owner = serializers.SerializerMethodField()
    vote_score = serializers.SerializerMethodField()
    upvotes_count = serializers.SerializerMethodField()
    user_vote = serializers.SerializerMethodField()
    is_saved = serializers.SerializerMethodField()
    comment_count = serializers.SerializerMethodField()

    class Meta:
        model = Post
        fields = [
            'id', 'user', 'community', 'community_name', 'community_slug', 'community_avatar_url',
            'title', 'body', 'url', 'image', 'created_at', 
            'vote_score', 'upvotes_count', 'comment_count', 'is_owner', 'user_vote', 'is_saved'
        ]
        read_only_fields = ['created_at', 'user']
        extra_kwargs = {
            'community': {'required': True, 'allow_null': False}
        }

    @extend_schema_field(OpenApiTypes.INT)
    def get_vote_score(self, obj):
        if hasattr(obj, 'total_votes_annotated'):
            return obj.total_votes_annotated
        return obj.total_votes()

    @extend_schema_field(OpenApiTypes.INT)
    def get_comment_count(self, obj):
        if hasattr(obj, 'comment_count_annotated'):
            return obj.comment_count_annotated
        return obj.comments.count()

    @extend_schema_field(OpenApiTypes.INT)
    def get_upvotes_count(self, obj):
        if hasattr(obj, 'upvotes_count_annotated'):
            return obj.upvotes_count_annotated
        return obj.upvotes.count()

    @extend_schema_field(OpenApiTypes.BOOL)
    def get_is_owner(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return obj.user == request.user
        return False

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

class PostDetailSerializer(PostSerializer):
    delete_image = serializers.BooleanField(write_only=True, required=False, default=False)
    
    class Meta(PostSerializer.Meta):
        fields = PostSerializer.Meta.fields + ['delete_image']
    
    def update(self, instance, validated_data):
        delete_image = validated_data.pop('delete_image', False)
        
        # Handle image deletion
        if delete_image:
            # If delete_image is true, always delete the image and ignore any new image
            if instance.image:
                instance.image.delete(save=False)
            instance.image = None
            # Remove image from validated_data if it was provided
            validated_data.pop('image', None)
        else:
            # Only update image if a new one is provided
            if 'image' in validated_data and validated_data['image']:
                if instance.image:
                    instance.image.delete(save=False)
                instance.image = validated_data.pop('image')
            elif 'image' in validated_data:
                # Remove image from validated_data if it's empty/None
                validated_data.pop('image')
        
        return super().update(instance, validated_data)
