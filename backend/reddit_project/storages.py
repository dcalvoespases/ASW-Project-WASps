# core/storage_backends.py
from storages.backends.s3boto3 import S3Boto3Storage
from django.conf import settings


class MediaRootS3Boto3Storage(S3Boto3Storage):
    # Con esto, todo lo de MEDIA irá bajo "media/" en el bucket
    # y luego se respetará tu upload_to="communities/avatars/" etc.
    # Resultado final: media/communities/avatars/...
    location = "media"
    file_overwrite = False  # no sobrescribir si existe mismo nombre

class AvatarsStorage(MediaRootS3Boto3Storage):
    location = "media/avatars"

class BannersStorage(MediaRootS3Boto3Storage):
    location = "media/banners"