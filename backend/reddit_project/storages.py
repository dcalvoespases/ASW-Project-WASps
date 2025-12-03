# reddit_project/storages.py
from storages.backends.s3boto3 import S3Boto3Storage
from django.conf import settings
import os


class MediaRootS3Boto3Storage(S3Boto3Storage):
    location = "media"
    file_overwrite = True
    
    @property
    def url(self, name):
        """Usar CloudFront si está configurado, sino S3 directo"""
        cloudfront_domain = os.environ.get('AWS_CLOUDFRONT_DOMAIN')
        if cloudfront_domain:
            return f"https://{cloudfront_domain}/{self.location}/{name}"
        else:
            return super().url(name)

class AvatarsStorage(MediaRootS3Boto3Storage):
    location = "media/avatars"

class BannersStorage(MediaRootS3Boto3Storage):
    location = "media/banners"

class PostsImageStorage(MediaRootS3Boto3Storage):
    location = "media/images"