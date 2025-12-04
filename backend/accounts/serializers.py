from rest_framework import serializers
from .models import CustomUser
from django.core.files.storage import default_storage

class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = CustomUser
        fields = ['id', 'username', 'avatar_url']




class PublicUserSerializer(serializers.ModelSerializer):
    """
    Serializer para mostrar la información pública de un usuario.
    Es de solo lectura y expone campos seguros.
    """
    post_count = serializers.IntegerField(read_only=True)
    comment_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = CustomUser
        fields = [
            'id', 
            'username', 
            'name', 
            'bio', 
            'avatar_url', 
            'banner_url', 
            'date_joined',
            'post_count',
            'comment_count'
        ]
        read_only_fields = fields


class UserProfileUpdateSerializer(serializers.ModelSerializer):
    """
    Serializer para actualizar el perfil de un usuario.
    Permite modificar 'name', 'bio', y subir nuevas imágenes para 'avatar' y 'banner'.
    """
    avatar = serializers.ImageField(
        write_only=True, 
        required=False, 
        help_text="Sube una nueva imagen de avatar."
    )
    banner = serializers.ImageField(
        write_only=True, 
        required=False, 
        help_text="Sube una nueva imagen de banner."
    )
    clear_avatar = serializers.BooleanField(
        write_only=True, 
        required=False, 
        help_text="Marca para eliminar el avatar actual."
    )
    clear_banner = serializers.BooleanField(
        write_only=True, 
        required=False, 
        help_text="Marca para eliminar el banner actual."
    )

    class Meta:
        model = CustomUser
        # Los campos 'avatar' y 'banner' son para la subida (write_only).
        # Los campos 'avatar_url' y 'banner_url' son para la lectura (se ven en el GET).
        fields = ['name', 'bio', 'avatar', 'banner', 'clear_avatar', 'clear_banner']

    def update(self, instance, validated_data):
        # Actualizar campos de texto
        instance.name = validated_data.get('name', instance.name)
        instance.bio = validated_data.get('bio', instance.bio)

        # --- Lógica para el Avatar ---
        avatar_file = validated_data.get('avatar')
        clear_avatar = validated_data.get('clear_avatar', False)

        if clear_avatar:
            instance.avatar_url = ''
        elif avatar_file:
            file_name = f"users/avatars/{instance.username}_{avatar_file.name}"
            file_path = default_storage.save(file_name, avatar_file)
            instance.avatar_url = default_storage.url(file_path)

        # --- Lógica para el Banner ---
        banner_file = validated_data.get('banner')
        clear_banner = validated_data.get('clear_banner', False)

        if clear_banner:
            instance.banner_url = ''
        elif banner_file:
            file_name = f"users/banners/{instance.username}_{banner_file.name}"
            file_path = default_storage.save(file_name, banner_file)
            instance.banner_url = default_storage.url(file_path)
        
        instance.save()
        return instance

